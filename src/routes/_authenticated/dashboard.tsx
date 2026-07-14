import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { format } from "date-fns";
import { labelBadge } from "@/lib/label-ui";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({ meta: [{ title: "Dashboard — Verify" }] }),
});

function Dashboard() {
  const { user, fullName } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", user?.id],
    queryFn: async () => {
      const { data: rows } = await appApi
        .from("analyses")
        .select("id, predicted_label, confidence_score, created_at, headline, input_type")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return rows ?? [];
    },
    enabled: !!user,
  });

  const rows = data ?? [];
  const counts = rows.reduce(
    (acc, r) => {
      acc.total++;
      const l = r.predicted_label;
      if (l === "Likely Real") acc.real++;
      else if (l === "Likely Fake") acc.fake++;
      else if (l === "Misleading" || l === "Partially True") acc.mislead++;
      else acc.uncertain++;
      return acc;
    },
    { total: 0, real: 0, fake: 0, mislead: 0, uncertain: 0 },
  );

  // Trend: last 14 days grouped
  const byDay = new Map<string, number>();
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    byDay.set(format(d, "MM-dd"), 0);
  }
  rows.forEach((r) => {
    const key = format(new Date(r.created_at as string), "MM-dd");
    if (byDay.has(key)) byDay.set(key, (byDay.get(key) || 0) + 1);
  });
  const trend = Array.from(byDay.entries()).map(([date, count]) => ({ date, count }));

  const stats = [
    { label: "Total analyses", value: counts.total, icon: BarChart, color: "text-primary" },
    { label: "Likely real", value: counts.real, icon: CheckCircle2, color: "text-success" },
    { label: "Likely fake", value: counts.fake, icon: XCircle, color: "text-destructive" },
    { label: "Misleading", value: counts.mislead, icon: AlertTriangle, color: "text-warning" },
    {
      label: "Uncertain",
      value: counts.uncertain,
      icon: HelpCircle,
      color: "text-muted-foreground",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Welcome, {fullName || "there"}</h1>
          <p className="text-muted-foreground">Your misinformation analysis workspace.</p>
        </div>
        <Button asChild size="lg">
          <Link to="/analyze">
            <Sparkles className="mr-2 h-4 w-4" />
            New analysis
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{s.label}</span>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </div>
            <div className="mt-2 text-3xl font-semibold">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Activity (last 14 days)</h2>
        </div>
        {counts.total === 0 ? (
          <div className="grid place-items-center py-12 text-sm text-muted-foreground">
            No analyses yet — start with your first one.
          </div>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 8,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-semibold">Recent analyses</h2>
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-sm text-muted-foreground">Nothing yet.</div>
        ) : (
          <ul className="divide-y">
            {rows.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link
                    to="/report/$id"
                    params={{ id: r.id }}
                    className="line-clamp-1 font-medium hover:underline"
                  >
                    {r.headline || "(no headline)"}
                  </Link>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {format(new Date(r.created_at as string), "MMM d, HH:mm")} · {r.input_type}
                  </div>
                </div>
                <Badge className={labelBadge(r.predicted_label as string)}>
                  {r.predicted_label}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="text-xs text-muted-foreground">
        This platform provides an automated AI-assisted assessment. It may produce incorrect or
        incomplete results. Verify important claims through trusted primary sources.
      </p>
    </div>
  );
}
