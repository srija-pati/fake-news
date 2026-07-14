import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import { Trash2, Plus, Database } from "lucide-react";

export const Route = createFileRoute("/_authenticated/datasets")({
  component: DatasetsPage,
  head: () => ({ meta: [{ title: "Dataset Management — Verify" }] }),
});

const LABELS = [
  "Likely Real",
  "Likely Fake",
  "Misleading",
  "Partially True",
  "Satire",
  "Unverified",
];

function DatasetsPage() {
  const { isAdmin, loading } = useAuth();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [defaultLabel, setDefaultLabel] = useState<string>("Likely Real");
  const [source, setSource] = useState("");

  const { data: datasets = [] } = useQuery({
    queryKey: ["datasets"],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await appApi
        .from("datasets")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: samples = [] } = useQuery({
    queryKey: ["dataset_samples", selected],
    enabled: !!selected,
    queryFn: async () => {
      const { data, error } = await appApi
        .from("dataset_samples")
        .select("*")
        .eq("dataset_id", selected!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (loading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  async function createDataset(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error("Name is required");
    const { data, error } = await appApi
      .from("datasets")
      .insert({
        name: name.trim(),
        description: description.trim() || null,
        default_label: defaultLabel,
        source: source.trim() || null,
      })
      .select("id, name")
      .single();
    if (error) return toast.error(error.message);
    await logAudit("dataset_created", {
      targetType: "dataset",
      targetId: data.id as string,
      metadata: { name: data.name },
    });
    toast.success("Dataset created");
    setName("");
    setDescription("");
    setSource("");
    qc.invalidateQueries({ queryKey: ["datasets"] });
    setSelected(data.id as string);
  }

  async function deleteDataset(id: string) {
    if (!confirm("Delete this dataset and all its samples?")) return;
    const { error } = await appApi.from("datasets").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await logAudit("dataset_deleted", { targetType: "dataset", targetId: id });
    if (selected === id) setSelected(null);
    qc.invalidateQueries({ queryKey: ["datasets"] });
    toast.success("Dataset deleted");
  }

  const activeDataset = datasets.find((d) => d.id === selected) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2">
          <Database className="h-7 w-7" />
          Dataset management
        </h1>
        <p className="text-muted-foreground">
          Curate labeled news samples used for evaluation and model benchmarking.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold">New dataset</h2>
            <form onSubmit={createDataset} className="mt-3 space-y-3">
              <div>
                <Label htmlFor="dn">Name</Label>
                <Input
                  id="dn"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Election 2026 headlines"
                  required
                />
              </div>
              <div>
                <Label htmlFor="dd">Description</Label>
                <Textarea
                  id="dd"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                />
              </div>
              <div>
                <Label>Default label</Label>
                <Select value={defaultLabel} onValueChange={setDefaultLabel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LABELS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ds">Source</Label>
                <Input
                  id="ds"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Kaggle / hand-curated / URL"
                />
              </div>
              <Button type="submit" className="w-full">
                <Plus className="mr-2 h-4 w-4" />
                Create dataset
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">Datasets</h2>
            {datasets.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No datasets yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {datasets.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => setSelected(d.id as string)}
                      className={`w-full rounded-lg border p-3 text-left transition hover:bg-accent ${selected === d.id ? "border-primary bg-accent" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{d.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(d.created_at as string), "MMM d yyyy")}
                          </div>
                        </div>
                        {d.default_label && (
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {d.default_label}
                          </Badge>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          {!activeDataset ? (
            <Card className="p-10 text-center text-sm text-muted-foreground">
              Select or create a dataset to manage its samples.
            </Card>
          ) : (
            <>
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold">{activeDataset.name}</h2>
                    {activeDataset.description && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {activeDataset.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      {activeDataset.default_label && (
                        <Badge variant="outline">Default: {activeDataset.default_label}</Badge>
                      )}
                      {activeDataset.source && (
                        <Badge variant="secondary">Source: {activeDataset.source}</Badge>
                      )}
                      <Badge>{samples.length} samples</Badge>
                    </div>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => deleteDataset(activeDataset.id as string)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </Card>

              <AddSampleForm
                datasetId={activeDataset.id as string}
                defaultLabel={activeDataset.default_label as string | null}
              />

              <Card className="p-5">
                <h3 className="font-semibold">Samples</h3>
                {samples.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">No samples yet.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {samples.map((s) => (
                      <li key={s.id} className="rounded-lg border p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            {s.headline && <div className="font-medium">{s.headline}</div>}
                            <p className="mt-1 line-clamp-3 text-sm text-muted-foreground whitespace-pre-wrap">
                              {s.content}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2 text-xs">
                              <Badge>{s.label}</Badge>
                              {s.source_url && (
                                <a
                                  href={s.source_url as string}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary hover:underline"
                                >
                                  source
                                </a>
                              )}
                              <span className="text-muted-foreground">
                                {format(new Date(s.created_at as string), "MMM d HH:mm")}
                              </span>
                            </div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={async () => {
                              const { error } = await appApi
                                .from("dataset_samples")
                                .delete()
                                .eq("id", s.id);
                              if (error) return toast.error(error.message);
                              await logAudit("dataset_sample_deleted", {
                                targetType: "dataset_sample",
                                targetId: s.id as string,
                                metadata: { dataset_id: activeDataset.id },
                              });
                              qc.invalidateQueries({
                                queryKey: ["dataset_samples", activeDataset.id],
                              });
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function AddSampleForm({
  datasetId,
  defaultLabel,
}: {
  datasetId: string;
  defaultLabel: string | null;
}) {
  const qc = useQueryClient();
  const [headline, setHeadline] = useState("");
  const [content, setContent] = useState("");
  const [label, setLabel] = useState<string>(defaultLabel || "Likely Real");
  const [sourceUrl, setSourceUrl] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return toast.error("Content required");
    const { data, error } = await appApi
      .from("dataset_samples")
      .insert({
        dataset_id: datasetId,
        headline: headline.trim() || null,
        content: content.trim(),
        label,
        source_url: sourceUrl.trim() || null,
      })
      .select("id")
      .single();
    if (error) return toast.error(error.message);
    await logAudit("dataset_sample_added", {
      targetType: "dataset_sample",
      targetId: data.id as string,
      metadata: { dataset_id: datasetId, label },
    });
    setHeadline("");
    setContent("");
    setSourceUrl("");
    qc.invalidateQueries({ queryKey: ["dataset_samples", datasetId] });
    toast.success("Sample added");
  }

  return (
    <Card className="p-5">
      <h3 className="font-semibold">Add sample</h3>
      <form onSubmit={add} className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="sh">Headline</Label>
          <Input id="sh" value={headline} onChange={(e) => setHeadline(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="sc">Content</Label>
          <Textarea
            id="sc"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            required
          />
        </div>
        <div>
          <Label>Label</Label>
          <Select value={label} onValueChange={setLabel}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LABELS.map((l) => (
                <SelectItem key={l} value={l}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="su">Source URL</Label>
          <Input id="su" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit">
            <Plus className="mr-2 h-4 w-4" />
            Add sample
          </Button>
        </div>
      </form>
    </Card>
  );
}
