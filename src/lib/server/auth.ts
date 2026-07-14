import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createMiddleware, createServerOnlyFn } from "@tanstack/react-start";
import { db } from "@/lib/db";
import { profiles, sessions, userRoles, users } from "@/lib/db/schema";
import type { AppUser } from "@/lib/auth-types";

const COOKIE_NAME = "verify_session";
const SESSION_DAYS = 14;

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

const readCookie = createServerOnlyFn(async (name: string) => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  const cookie = request?.headers.get("cookie") ?? "";
  return cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);
});

const writeCookie = createServerOnlyFn(async (token: string, expires: Date) => {
  const { setCookie } = await import("@tanstack/react-start/server");
  setCookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
});

const removeCookie = createServerOnlyFn(async () => {
  const { deleteCookie } = await import("@tanstack/react-start/server");
  deleteCookie(COOKIE_NAME, { path: "/" });
});

function secureCompare(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function publicUser(row: typeof users.$inferSelect): AppUser {
  return {
    id: row.id,
    email: row.email,
    role: row.role as "user" | "admin",
    user_metadata: {},
  };
}

export async function createLocalUser(
  email: string,
  password: string,
  fullName?: string,
  role: "user" | "admin" = "user",
) {
  const normalizedEmail = email.trim().toLowerCase();
  const password_hash = await bcrypt.hash(password, 12);
  const id = randomUUID();
  db.insert(users).values({ id, email: normalizedEmail, password_hash, role }).run();
  db.insert(profiles)
    .values({ id, full_name: fullName || normalizedEmail.split("@")[0] })
    .run();
  db.insert(userRoles).values({ id: randomUUID(), user_id: id, role }).run();
  return db.select().from(users).where(eq(users.id, id)).get()!;
}

export async function verifyPassword(email: string, password: string) {
  const row = db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).get();
  if (!row) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  return ok ? row : null;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.insert(sessions)
    .values({
      id: randomUUID(),
      user_id: userId,
      token_hash: sha256(token),
      expires_at: expires.toISOString(),
    })
    .run();
  await writeCookie(token, expires);
}

export async function clearSession() {
  const token = await readCookie(COOKIE_NAME);
  if (token)
    db.delete(sessions)
      .where(eq(sessions.token_hash, sha256(token)))
      .run();
  await removeCookie();
}

export async function getCurrentUser() {
  const token = await readCookie(COOKIE_NAME);
  if (!token) return null;
  const rows = db
    .select({
      session: sessions,
      user: users,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.user_id, users.id))
    .all();
  const now = new Date();
  const match = rows.find((row) => secureCompare(row.session.token_hash, sha256(token)));
  if (!match) return null;
  if (new Date(match.session.expires_at) <= now) {
    db.delete(sessions).where(eq(sessions.id, match.session.id)).run();
    return null;
  }
  return publicUser(match.user);
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("Admin access required");
  return user;
}

export const requireLocalAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const user = await requireUser();
  return next({ context: { user, userId: user.id } });
});
