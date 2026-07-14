/* eslint-disable @typescript-eslint/no-explicit-any */
import { and, desc, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { db } from "@/lib/db";
import {
  analyses,
  auditLogs,
  datasetSamples,
  datasets,
  evidenceItems,
  feedback,
  passwordResetTokens,
  profiles,
  sessions,
  userRoles,
  users,
} from "@/lib/db/schema";
import {
  clearSession,
  createLocalUser,
  createSession,
  getCurrentUser,
  requireUser,
  verifyPassword,
} from "@/lib/server/auth";

export type TableName =
  | "profiles"
  | "user_roles"
  | "analyses"
  | "evidence_items"
  | "feedback"
  | "audit_logs"
  | "datasets"
  | "dataset_samples";

export type DbInput = {
  table: TableName;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  values?: Record<string, unknown> | Record<string, unknown>[];
  filters?: Array<{ column: string; value: unknown }>;
  order?: { column: string; ascending: boolean };
  limit?: number;
  single?: "single" | "maybeSingle";
};

const tableMap = {
  profiles,
  user_roles: userRoles,
  analyses,
  evidence_items: evidenceItems,
  feedback,
  audit_logs: auditLogs,
  datasets,
  dataset_samples: datasetSamples,
} as const;

function now() {
  return new Date().toISOString();
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function clean<T extends Record<string, unknown>>(row: T): T {
  return Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined)) as T;
}

function column(table: keyof typeof tableMap, name: string) {
  const selected = tableMap[table] as unknown as Record<string, unknown>;
  const col = selected[name];
  if (!col) throw new Error(`Unknown column ${name}`);
  return col as never;
}

function filterClauses(table: TableName, filters: DbInput["filters"] = []) {
  return filters.map((f) => eq(column(table, f.column), f.value as never));
}

function applyFilters(
  query: any,
  table: TableName,
  filters: DbInput["filters"] = [],
  extra: unknown[] = [],
) {
  const clauses = [...filterClauses(table, filters), ...extra];
  return clauses.length ? query.where(and(...clauses)) : query;
}

async function assertAccess(
  table: TableName,
  action: DbInput["action"],
  rows: Record<string, unknown> | Record<string, unknown>[] | undefined,
) {
  const user =
    table === "feedback" && action === "insert" ? await getCurrentUser() : await requireUser();
  const isAdmin = user?.role === "admin";
  if (["datasets", "dataset_samples"].includes(table) && !isAdmin)
    throw new Error("Admin access required");
  if (table === "audit_logs" && action === "select" && !isAdmin)
    throw new Error("Admin access required");
  if (table === "user_roles" && !["select"].includes(action) && !isAdmin)
    throw new Error("Admin access required");
  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  for (const row of list) {
    if (
      ["analyses", "profiles"].includes(table) &&
      row.user_id &&
      row.user_id !== user?.id &&
      !isAdmin
    )
      throw new Error("Unauthorized");
    if (table === "profiles" && row.id && row.id !== user?.id && !isAdmin)
      throw new Error("Unauthorized");
    if (table === "feedback" && row.user_id && row.user_id !== user?.id && !isAdmin)
      throw new Error("Unauthorized");
  }
  return user;
}

export async function signInImpl(data: { email: string; password: string }) {
  const row = await verifyPassword(data.email, data.password);
  if (!row) throw new Error("Invalid email or password");
  await createSession(row.id);
  return {
    user: { ...row, password_hash: undefined },
    session: { user: { id: row.id, email: row.email } },
  };
}

export async function signUpImpl(data: { email: string; password: string; fullName?: string }) {
  if (data.password.length < 8) throw new Error("Password must be at least 8 characters");
  const existing = db
    .select()
    .from(users)
    .where(eq(users.email, data.email.trim().toLowerCase()))
    .get();
  if (existing) throw new Error("An account already exists for this email");
  const row = await createLocalUser(data.email, data.password, data.fullName);
  await createSession(row.id);
  return {
    user: { ...row, password_hash: undefined },
    session: { user: { id: row.id, email: row.email } },
  };
}

export async function signOutImpl() {
  await clearSession();
  return { ok: true };
}

export async function getSessionImpl() {
  const user = await getCurrentUser();
  return { session: user ? { user, access_token: "http-only-cookie" } : null };
}

export async function getUserImpl() {
  return { user: await getCurrentUser() };
}

export async function updatePasswordImpl(data: { password: string; token?: string }) {
  if (data.password.length < 8) throw new Error("Password must be at least 8 characters");
  let user = await getCurrentUser();
  if (!user && data.token) {
    const row = db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token_hash, hashToken(data.token)))
      .get();
    if (!row || row.used_at || new Date(row.expires_at) < new Date())
      throw new Error("This reset link is invalid or has expired");
    user = { id: row.user_id, email: "", role: "user" };
    db.update(passwordResetTokens)
      .set({ used_at: now() })
      .where(eq(passwordResetTokens.id, row.id))
      .run();
  }
  if (!user) throw new Error("Unauthorized");
  db.update(users)
    .set({ password_hash: await bcrypt.hash(data.password, 12), updated_at: now() })
    .where(eq(users.id, user.id))
    .run();
  db.delete(sessions).where(eq(sessions.user_id, user.id)).run();
  await clearSession();
  return { ok: true };
}

export async function requestPasswordResetImpl(data: { email: string; redirectTo?: string }) {
  const row = db.select().from(users).where(eq(users.email, data.email.trim().toLowerCase())).get();
  if (row) {
    const token = randomBytes(32).toString("base64url");
    db.insert(passwordResetTokens)
      .values({
        id: randomUUID(),
        user_id: row.id,
        token_hash: hashToken(token),
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      })
      .run();
    console.info(`Password reset link: ${data.redirectTo ?? "/reset-password"}?token=${token}`);
  }
  return { ok: true };
}

export async function executeDbImpl(data: DbInput) {
  const user = await assertAccess(data.table, data.action, data.values);
  const table = tableMap[data.table] as any;
  if (data.action === "select") {
    let query: any = db.select().from(table);
    const owner =
      data.table === "analyses" && user?.role !== "admin"
        ? [eq(analyses.user_id, user!.id)]
        : data.table === "profiles" && user?.role !== "admin"
          ? [eq(profiles.id, user!.id)]
          : data.table === "feedback" && user?.role !== "admin"
            ? [eq(feedback.user_id, user!.id)]
            : [];
    query = applyFilters(query, data.table, data.filters, owner);
    if (data.order)
      query = query.orderBy(
        data.order.ascending
          ? column(data.table, data.order.column)
          : desc(column(data.table, data.order.column)),
      );
    if (data.limit) query = query.limit(data.limit);
    const rows = query.all();
    return data.single
      ? data.single === "single" && !rows[0]
        ? { data: null, error: "No rows" }
        : { data: rows[0] ?? null }
      : { data: rows };
  }
  if (data.action === "insert") {
    const rows = (Array.isArray(data.values) ? data.values : [data.values ?? {}]).map((row) =>
      clean({ id: randomUUID(), ...row }),
    );
    if (data.table === "analyses")
      rows.forEach((row) => {
        row.user_id = user!.id;
      });
    if (data.table === "datasets")
      rows.forEach((row) => {
        row.created_by = user!.id;
      });
    db.insert(table)
      .values(rows as never)
      .run();
    return { data: data.single ? rows[0] : rows };
  }
  if (data.action === "update") {
    let query: any = db
      .update(table)
      .set(clean({ ...(data.values as Record<string, unknown>), updated_at: now() }));
    const owner =
      data.table === "profiles" && user?.role !== "admin"
        ? [eq(profiles.id, user!.id)]
        : data.table === "feedback" && user?.role !== "admin"
          ? [eq(feedback.user_id, user!.id)]
          : [];
    query = applyFilters(query, data.table, data.filters, owner);
    query.run();
    return { data: null };
  }
  if (data.action === "upsert") {
    const row = clean(data.values as Record<string, unknown>);
    if (data.table === "profiles" && row.id !== user!.id && user?.role !== "admin")
      throw new Error("Unauthorized");
    db.insert(table)
      .values(row as never)
      .onConflictDoUpdate({ target: table.id, set: row })
      .run();
    return { data: row };
  }
  if (data.action === "delete") {
    let query: any = db.delete(table);
    const owner =
      data.table === "analyses" && user?.role !== "admin"
        ? [eq(analyses.user_id, user!.id)]
        : data.table === "profiles" && user?.role !== "admin"
          ? [eq(profiles.id, user!.id)]
          : data.table === "feedback" && user?.role !== "admin"
            ? [eq(feedback.user_id, user!.id)]
            : [];
    query = applyFilters(query, data.table, data.filters, owner);
    query.run();
    return { data: null };
  }
  throw new Error("Unsupported operation");
}
