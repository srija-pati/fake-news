import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { appApi } from "@/lib/local-client";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, LogOut, User, Menu } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function AppNav() {
  const { user, isAdmin, fullName } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await appApi.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const NavLink = ({ to, label }: { to: string; label: string }) => (
    <Link
      to={to}
      onClick={() => setOpen(false)}
      className={cn(
        "text-sm font-medium transition-colors hover:text-foreground",
        path === to ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg gradient-brand text-white shadow-soft">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">Verify</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {user ? (
            <>
              <NavLink to="/dashboard" label="Dashboard" />
              <NavLink to="/analyze" label="Analyze" />
              <NavLink to="/history" label="History" />
              {isAdmin && <NavLink to="/admin" label="Admin" />}
              {isAdmin && <NavLink to="/datasets" label="Datasets" />}

              <NavLink to="/about" label="About" />
            </>
          ) : (
            <>
              <NavLink to="/about" label="About" />
              <NavLink to="/contact" label="Contact" />
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm hover:bg-accent"
              >
                <User className="h-4 w-4" />
                <span className="max-w-[10rem] truncate">{fullName || user.email}</span>
              </Link>
              <Button variant="ghost" size="sm" onClick={signOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="hidden gap-2 md:flex">
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Get started
                </Link>
              </Button>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>
      {open && (
        <div className="border-t bg-background md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4">
            {user ? (
              <>
                <NavLink to="/dashboard" label="Dashboard" />
                <NavLink to="/analyze" label="Analyze" />
                <NavLink to="/history" label="History" />
                {isAdmin && <NavLink to="/admin" label="Admin" />}
                {isAdmin && <NavLink to="/datasets" label="Datasets" />}

                <NavLink to="/profile" label="Profile" />
                <NavLink to="/about" label="About" />
                <Button variant="outline" size="sm" onClick={signOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <NavLink to="/about" label="About" />
                <NavLink to="/contact" label="Contact" />
                <Button asChild size="sm">
                  <Link to="/auth">Sign in</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
