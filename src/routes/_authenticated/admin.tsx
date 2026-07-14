import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { labelBadge } from "@/lib/label-ui";
import { logAudit } from "@/lib/audit";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export const Route = createFileRoute("/_authenticated/admin")({
  component: Admin,
  head: () => ({ meta: [{ title: "Admin — Verify" }] }),
});

type ProfileMap = Record<string, { name: string; email?: string | null }>;

function Admin() {
  const { isAdmin, loading } = useAuth();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ["admin"],
    enabled: isAdmin,
    queryFn: async () => {
      const [an, fb, roles, audit, profs] = await Promise.all([
        appApi
          .from("analyses")
          .select(
            "id, user_id, headline, predicted_label, confidence_score, created_at, input_type",
          )
          .order("created_at", { ascending: false })
          .limit(100),
        appApi
          .from("feedback")
          .select(
            "id, subject, message, category, rating, status, created_at, user_id, analysis_id",
          )
          .order("created_at", { ascending: false })
          .limit(100),
        appApi.from("user_roles").select("user_id, role"),
        appApi
          .from("audit_logs")
          .select("id, user_id, action, target_type, target_id, metadata, created_at")
          .order("created_at", { ascending: false })
          .limit(200),
        appApi.from("profiles").select("id, full_name"),
      ]);
      const profiles: ProfileMap = {};
      (profs.data ?? []).forEach((p) => {
        profiles[p.id as string] = { name: (p.full_name as string) || String(p.id).slice(0, 8) };
      });

      return {
        analyses: an.data ?? [],
        feedback: fb.data ?? [],
        roles: roles.data ?? [],
        audit: audit.data ?? [],
        profiles,
      };
    },
  });

  if (loading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const analyses = data?.analyses ?? [];
  const feedback = data?.feedback ?? [];
  const audit = data?.audit ?? [];
  const profiles: ProfileMap = data?.profiles ?? {};
  const who = (uid: string | null | undefined) =>
    (uid && profiles[uid]?.name) || (uid ? String(uid).slice(0, 8) : "—");

  const labelCounts: Record<string, number> = {};
  analyses.forEach((a) => {
    labelCounts[a.predicted_label as string] = (labelCounts[a.predicted_label as string] || 0) + 1;
  });
  const pie = Object.entries(labelCounts).map(([name, value]) => ({ name, value }));
  const COLORS = ["#22c55e", "#ef4444", "#f59e0b", "#a855f7", "#94a3b8", "#3b82f6", "#eab308"];

  const inputCounts: Record<string, number> = {};
  analyses.forEach((a) => {
    inputCounts[a.input_type as string] = (inputCounts[a.input_type as string] || 0) + 1;
  });
  const bars = Object.entries(inputCounts).map(([name, value]) => ({ name, value }));

  const users = new Set(analyses.map((a) => a.user_id)).size;

  async function updateFeedback(id: string, status: string) {
    const { error } = await appApi.from("feedback").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    await logAudit("feedback_status_changed", {
      targetType: "feedback",
      targetId: id,
      metadata: { status },
    });
    qc.invalidateQueries({ queryKey: ["admin"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Admin</h1>
          <p className="text-muted-foreground">
            Platform-wide overview, feedback, audit log and datasets.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/datasets">Manage datasets</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-5">
          <div className="text-sm text-muted-foreground">Recent analyses</div>
          <div className="mt-1 text-3xl font-semibold">{analyses.length}</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-muted-foreground">Distinct users (recent)</div>
          <div className="mt-1 text-3xl font-semibold">{users}</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-muted-foreground">Feedback items</div>
          <div className="mt-1 text-3xl font-semibold">{feedback.length}</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-muted-foreground">Audit events</div>
          <div className="mt-1 text-3xl font-semibold">{audit.length}</div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-semibold">Classification distribution</h2>
          {pie.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No data.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" outerRadius={90} label>
                    {pie.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card className="p-6">
          <h2 className="font-semibold">Input type usage</h2>
          {bars.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No data.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={bars}>
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="value" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Tabs defaultValue="analyses">
        <TabsList>
          <TabsTrigger value="analyses">Analyses</TabsTrigger>
          <TabsTrigger value="feedback">User feedback</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="analyses">
          <Card className="p-6">
            <h2 className="font-semibold">All analyses (latest 100)</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2">When</th>
                    <th>Headline</th>
                    <th>Type</th>
                    <th>Label</th>
                    <th>User</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {analyses.map((a) => (
                    <tr key={a.id} className="border-t">
                      <td className="py-2 pr-3 text-xs text-muted-foreground">
                        {format(new Date(a.created_at as string), "MMM d HH:mm")}
                      </td>
                      <td className="max-w-[280px] truncate pr-3">
                        {a.headline || "(no headline)"}
                      </td>
                      <td className="pr-3 text-xs">{a.input_type}</td>
                      <td className="pr-3">
                        <Badge className={labelBadge(a.predicted_label as string)}>
                          {a.predicted_label}
                        </Badge>
                      </td>
                      <td className="pr-3 text-xs">{who(a.user_id as string)}</td>
                      <td>
                        <Button asChild size="sm" variant="ghost">
                          <Link to="/report/$id" params={{ id: a.id as string }}>
                            Open
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="feedback">
          <Card className="p-6">
            <h2 className="font-semibold">User feedback</h2>
            {feedback.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No feedback yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {feedback.map((f) => (
                  <li key={f.id} className="rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium">{f.subject || f.category}</span>{" "}
                        <span className="text-xs text-muted-foreground">
                          · by{" "}
                          <span className="font-medium text-foreground">
                            {who(f.user_id as string)}
                          </span>
                          {" · "}
                          {format(new Date(f.created_at as string), "MMM d HH:mm")}
                          {f.rating != null && ` · rating ${f.rating}/5`}
                        </span>
                      </div>
                      <Badge variant="outline">{f.status}</Badge>
                    </div>
                    <p className="mt-1 text-muted-foreground">{f.message}</p>
                    <div className="mt-2 flex gap-2">
                      {f.analysis_id && (
                        <Button asChild size="sm" variant="ghost">
                          <Link to="/report/$id" params={{ id: f.analysis_id as string }}>
                            Open report
                          </Link>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateFeedback(f.id as string, "reviewed")}
                      >
                        Mark reviewed
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => updateFeedback(f.id as string, "closed")}
                      >
                        Close
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card className="p-6">
            <h2 className="font-semibold">Audit log (latest 200)</h2>
            <p className="text-xs text-muted-foreground">
              Analysis runs, report downloads/shares, feedback actions, and dataset changes.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2">When</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Target</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((row) => (
                    <tr key={row.id} className="border-t align-top">
                      <td className="py-2 pr-3 whitespace-nowrap text-xs text-muted-foreground">
                        {format(new Date(row.created_at as string), "MMM d HH:mm:ss")}
                      </td>
                      <td className="pr-3 text-xs">{who(row.user_id as string)}</td>
                      <td className="pr-3">
                        <Badge variant="secondary">{row.action}</Badge>
                      </td>
                      <td className="pr-3 text-xs text-muted-foreground">
                        {row.target_type ? (
                          row.target_type === "analysis" && row.target_id ? (
                            <Link
                              to="/report/$id"
                              params={{ id: row.target_id as string }}
                              className="text-primary hover:underline"
                            >
                              {row.target_type}:{String(row.target_id).slice(0, 8)}
                            </Link>
                          ) : (
                            `${row.target_type}${row.target_id ? `:${String(row.target_id).slice(0, 8)}` : ""}`
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="pr-3 text-xs text-muted-foreground">
                        <code className="text-[11px]">{JSON.stringify(row.metadata)}</code>
                      </td>
                    </tr>
                  ))}
                  {audit.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                        No audit events recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
