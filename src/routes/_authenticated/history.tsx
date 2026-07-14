import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, ExternalLink, Search } from "lucide-react";
import { format } from "date-fns";
import { labelBadge } from "@/lib/label-ui";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/history")({
  component: History,
  head: () => ({ meta: [{ title: "History — Verify" }] }),
});

function History() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");

  const { data: rows, isLoading } = useQuery({
    queryKey: ["history", user?.id],
    queryFn: async () => {
      const { data } = await appApi
        .from("analyses")
        .select(
          "id, headline, predicted_label, confidence_score, created_at, input_type, source_url",
        )
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
    enabled: !!user,
  });

  const filtered = (rows ?? []).filter((r) => {
    if (filter !== "all" && r.predicted_label !== filter) return false;
    if (q && !(r.headline || "").toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  async function del(id: string) {
    if (!confirm("Delete this analysis? This cannot be undone.")) return;
    const { error } = await appApi.from("analyses").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["history"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">History</h1>
        <p className="text-muted-foreground">All analyses you've run.</p>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search headline…"
              className="pl-9"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="all">All labels</option>
            <option>Likely Real</option>
            <option>Likely Fake</option>
            <option>Misleading</option>
            <option>Partially True</option>
            <option>Satire</option>
            <option>Unverified</option>
            <option>Insufficient Evidence</option>
          </select>
        </div>
      </Card>

      <Card>
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-muted-foreground">No analyses match.</p>
            <Button asChild variant="link" className="mt-2">
              <Link to="/analyze">Run your first analysis</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y">
            {filtered.map((r) => (
              <li key={r.id} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <Link
                    to="/report/$id"
                    params={{ id: r.id }}
                    className="line-clamp-1 font-medium hover:underline"
                  >
                    {r.headline || "(no headline)"}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{format(new Date(r.created_at as string), "MMM d yyyy, HH:mm")}</span>
                    <span>·</span>
                    <span>{r.input_type}</span>
                    <span>·</span>
                    <span>{Math.round(r.confidence_score as number)}% confidence</span>
                    {r.source_url && (
                      <>
                        <span>·</span>
                        <a
                          href={r.source_url as string}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:text-foreground"
                        >
                          source <ExternalLink className="h-3 w-3" />
                        </a>
                      </>
                    )}
                  </div>
                </div>
                <Badge className={labelBadge(r.predicted_label as string)}>
                  {r.predicted_label}
                </Badge>
                <Button variant="ghost" size="icon" onClick={() => del(r.id as string)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
