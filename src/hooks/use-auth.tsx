import { useEffect, useState, createContext, useContext, type ReactNode } from "react";
import { appApi } from "@/lib/local-client";
import type { AppUser } from "@/lib/auth-types";

type Session = { user: AppUser; access_token?: string };
type User = AppUser;

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  fullName: string | null;
  refresh: () => void;
}

const AuthCtx = createContext<AuthState>({
  session: null,
  user: null,
  loading: true,
  isAdmin: false,
  fullName: null,
  refresh: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [fullName, setFullName] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    // Auth listener FIRST
    const { data: sub } = appApi.auth.onAuthStateChange((_evt: string, s: Session | null) => {
      setSession(s);
    });
    appApi.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setIsAdmin(false);
      setFullName(null);
      return;
    }
    // Defer to next tick so we don't block auth listener
    setTimeout(async () => {
      const [{ data: roles }, { data: prof }] = await Promise.all([
        appApi.from("user_roles").select("role").eq("user_id", session.user.id),
        appApi.from("profiles").select("full_name").eq("id", session.user.id).maybeSingle(),
      ]);
      setIsAdmin(!!roles?.some((r) => r.role === "admin"));
      setFullName(prof?.full_name ?? null);
    }, 0);
  }, [session, tick]);

  return (
    <AuthCtx.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        isAdmin,
        fullName,
        refresh: () => setTick((n) => n + 1),
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
