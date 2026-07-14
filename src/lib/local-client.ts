/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  executeDb,
  getSession,
  getUser,
  requestPasswordReset,
  signIn,
  signOut,
  signUp,
  updatePassword,
} from "./local.functions";

type Filter = { column: string; value: unknown };
const AUTH_CHANGE_EVENT = "verify-auth-change";

function notifyAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

class QueryBuilder {
  private action: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private values: unknown;
  private filters: Filter[] = [];
  private orderBy?: { column: string; ascending: boolean };
  private rowLimit?: number;

  constructor(private table: string) {}

  select(_columns = "*") {
    this.action = "select";
    return this;
  }
  insert(values: unknown) {
    this.action = "insert";
    this.values = values;
    return this;
  }
  update(values: unknown) {
    this.action = "update";
    this.values = values;
    return this;
  }
  upsert(values: unknown) {
    this.action = "upsert";
    this.values = values;
    return this;
  }
  delete() {
    this.action = "delete";
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push({ column, value });
    return this;
  }
  order(column: string, opts: { ascending?: boolean } = {}) {
    this.orderBy = { column, ascending: opts.ascending ?? true };
    return this;
  }
  limit(n: number) {
    this.rowLimit = n;
    return this;
  }

  async then(
    resolve: (value: { data: any; error: null | { message: string } }) => void,
    reject?: (reason: unknown) => void,
  ) {
    try {
      resolve(await this.run());
    } catch (error) {
      reject?.(error);
    }
  }

  async single() {
    return this.run("single");
  }
  async maybeSingle() {
    return this.run("maybeSingle");
  }

  private async run(single?: "single" | "maybeSingle") {
    try {
      const result = await executeDb({
        data: {
          table: this.table as never,
          action: this.action,
          values: this.values as never,
          filters: this.filters,
          order: this.orderBy,
          limit: this.rowLimit,
          single,
        },
      });
      return { data: result.data ?? null, error: result.error ? { message: result.error } : null };
    } catch (error) {
      return { data: null, error: { message: (error as Error).message } };
    }
  }
}

export const appApi = {
  auth: {
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      try {
        const data = await signIn({ data: { email, password } });
        notifyAuthChanged();
        return { data, error: null };
      } catch (error) {
        return { data: null, error: { message: (error as Error).message } };
      }
    },
    async signUp({
      email,
      password,
      options,
    }: {
      email: string;
      password: string;
      options?: { data?: { full_name?: string } };
    }) {
      try {
        const data = await signUp({
          data: { email, password, fullName: options?.data?.full_name },
        });
        notifyAuthChanged();
        return { data, error: null };
      } catch (error) {
        return { data: null, error: { message: (error as Error).message } };
      }
    },
    async signOut() {
      const data = await signOut();
      notifyAuthChanged();
      return { data, error: null };
    },
    async getSession() {
      return { data: await getSession(), error: null };
    },
    async getUser() {
      return { data: await getUser(), error: null };
    },
    onAuthStateChange(callback: (event: string, session: unknown) => void) {
      if (typeof window === "undefined") {
        return { data: { subscription: { unsubscribe() {} } } };
      }
      const listener = async () => {
        const { data } = await appApi.auth.getSession();
        callback(data.session ? "SIGNED_IN" : "SIGNED_OUT", data.session);
      };
      window.addEventListener(AUTH_CHANGE_EVENT, listener);
      return {
        data: {
          subscription: {
            unsubscribe() {
              window.removeEventListener(AUTH_CHANGE_EVENT, listener);
            },
          },
        },
      };
    },
    async updateUser({ password }: { password: string }) {
      try {
        const token =
          typeof window !== "undefined"
            ? (new URLSearchParams(window.location.search).get("token") ?? undefined)
            : undefined;
        return { data: await updatePassword({ data: { password, token } }), error: null };
      } catch (error) {
        return { data: null, error: { message: (error as Error).message } };
      }
    },
    async resetPasswordForEmail(email: string, opts?: { redirectTo?: string }) {
      try {
        return {
          data: await requestPasswordReset({ data: { email, redirectTo: opts?.redirectTo } }),
          error: null,
        };
      } catch (error) {
        return { data: null, error: { message: (error as Error).message } };
      }
    },
  },
  from(table: string) {
    return new QueryBuilder(table);
  },
};
