import { createServerFn } from "@tanstack/react-start";
import type { DbInput } from "@/lib/local.server";

export const signIn = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { signInImpl } = await import("@/lib/local.server");
    return signInImpl(data);
  });

export const signUp = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; password: string; fullName?: string }) => data)
  .handler(async ({ data }) => {
    const { signUpImpl } = await import("@/lib/local.server");
    return signUpImpl(data);
  });

export const signOut = createServerFn({ method: "POST" }).handler(async () => {
  const { signOutImpl } = await import("@/lib/local.server");
  return signOutImpl();
});

export const getSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getSessionImpl } = await import("@/lib/local.server");
  return getSessionImpl();
});

export const getUser = createServerFn({ method: "GET" }).handler(async () => {
  const { getUserImpl } = await import("@/lib/local.server");
  return getUserImpl();
});

export const updatePassword = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string; token?: string }) => data)
  .handler(async ({ data }) => {
    const { updatePasswordImpl } = await import("@/lib/local.server");
    return updatePasswordImpl(data);
  });

export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; redirectTo?: string }) => data)
  .handler(async ({ data }) => {
    const { requestPasswordResetImpl } = await import("@/lib/local.server");
    return requestPasswordResetImpl(data);
  });

export const executeDb = createServerFn({ method: "POST" })
  .inputValidator((data: DbInput) => data)
  .handler(async ({ data }) => {
    const { executeDbImpl } = await import("@/lib/local.server");
    return executeDbImpl(data);
  });
