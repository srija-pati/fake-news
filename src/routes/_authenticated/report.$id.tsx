import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { labelBadge, scoreColor } from "@/lib/label-ui";
import { format } from "date-fns";
import {
  ArrowLeft,
  Printer,
  Share2,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";

export const Route = createFileRoute("/_authenticated/report/$id")({
  component: Report,
  head: () => ({ meta: [{ title: "Report — Verify" }] }),
});

const BOILERPLATE_PATTERN =
  /\b(home|search|subscribe|download our app|faqs|podcast|store|follow us|sections|privacy policy|terms of use|about us|audio books|interviews)\b/i;

function cleanReportText(value: unknown) {
  return String(value ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function displayExplanation(value: unknown) {
  const text = cleanReportText(value);
  if (
    /configured AI provider was unavailable|AI provider was unavailable|operation was aborted due to timeout/i.test(
      text,
    )
  ) {
    return "The live evidence check could not complete in time, so the analyzer created a conservative local review. This result is marked as insufficient evidence rather than guessing whether the claim is true or false. Review the content signals and verify important claims with trusted primary sources.";
  }
  if (
    /authenticity of the article's claims cannot be verified|satirical nature of the piece may be subject to interpretation|analysis response was missing required fields/i.test(
      text,
    )
  ) {
    return "The report could not establish reliable evidence for the submitted claim, so it should be treated as unverified rather than true, false, or satire. Check the missing information and verify the claim through trusted primary sources.";
  }
  return text;
}

function displayLimitations(value: unknown) {
  const text = cleanReportText(value);
  if (
    /NVIDIA provider could not complete|provider-backed verification step could not complete/i.test(
      text,
    )
  ) {
    return "The live external evidence check could not complete for this report. Treat this as a local content review and verify important claims with trusted primary sources.";
  }
  if (
    /analysis response was missing required fields|automated analysis response could not be validated|authenticity of the article's claims cannot be verified|satirical nature of the piece may be subject to interpretation/i.test(
      text,
    )
  ) {
    return "This report is limited because the available evidence was not strong enough for a definitive verdict. Use the claim analysis, missing information, and trusted sources to verify before sharing.";
  }
  return text;
}

function displayClaims(value: unknown): string[] {
  const claims = Array.isArray(value) ? value.map(cleanReportText) : [];
  return claims
    .filter((claim) => claim.length >= 25 && !BOILERPLATE_PATTERN.test(claim))
    .slice(0, 8);
}

function displayKeywords(value: unknown): string[] {
  const blocked = new Set([
    "about",
    "audio",
    "books",
    "brighteon",
    "brightanswers",
    "download",
    "home",
    "interviews",
    "mike",
    "naturalnews",
    "podcast",
    "prep",
    "search",
    "sections",
    "store",
    "subscribe",
    "with",
  ]);
  const keywords = Array.isArray(value)
    ? value.map((item) => cleanReportText(item).toLowerCase())
    : [];
  return keywords.filter((keyword) => keyword && !blocked.has(keyword)).slice(0, 16);
}

function displayModelName(value: unknown) {
  const model = cleanReportText(value);
  if (!model) return "configured analysis";
  return model.includes("fallback") ? "limited local review" : "configured analysis";
}

function displayArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(cleanReportText).filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.map(cleanReportText).filter(Boolean) : [];
    } catch {
      return value ? [cleanReportText(value)] : [];
    }
  }
  return [];
}

function displayVerdict(a: Record<string, unknown>) {
  const current = cleanReportText(a.predicted_label);
  const source = `${cleanReportText(a.source_url)} ${cleanReportText(a.source_name)} ${cleanReportText(a.explanation)}`;
  if (/\b(theonion\.com|the onion|satire|satirical|parody)\b/i.test(source)) return "Satire";
  return current;
}

function Report() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["report", id],
    queryFn: async () => {
      const { data: a, error: e1 } = await appApi
        .from("analyses")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (e1) throw e1;
      if (!a) throw new Error("Report not found");
      const { data: ev } = await appApi.from("evidence_items").select("*").eq("analysis_id", id);
      return { a, ev: ev ?? [] };
    },
  });

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading report…</div>;
  if (error || !data)
    return (
      <div className="text-sm text-destructive">{(error as Error)?.message || "Not found"}</div>
    );
  const { a, ev } = data;
  const shownExplanation = displayExplanation(a.explanation);
  const shownLimitations = displayLimitations(a.limitations);
  const shownClaims = displayClaims(a.claims);
  const shownKeywords = displayKeywords(a.keywords);
  const shownModel = displayModelName(a.model_name);
  const shownVerdict = displayVerdict(a);
  const shownSummary = a.summary ? cleanReportText(a.summary) : shownExplanation;
  const shownRedFlags = displayArray(a.red_flags || a.bias_indicators);
  const shownMissingInformation = displayArray(a.missing_information);
  const shownRecommendation = cleanReportText(a.recommendation);
  const showReportLimitations = false;
  const riskScore =
    shownVerdict === "Satire"
      ? 20
      : Number(a.misinformation_risk_score ?? a.manipulation_score ?? 0);

  const scores = [
    { label: "Risk", val: riskScore, invert: true },
    { label: "Authenticity", val: shownVerdict === "Satire" ? 50 : Number(a.authenticity_score) },
    { label: "Evidence support", val: Number(a.evidence_score) },
    { label: "Source credibility", val: Number(a.source_credibility_score) },
    { label: "Manipulation risk", val: Number(a.manipulation_score), invert: true },
  ];

  const isOwner = user?.id === a.user_id;
  const canDelete = isOwner || isAdmin;

  async function del() {
    if (!confirm("Delete this report?")) return;
    const { error } = await appApi.from("analyses").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await logAudit("report_deleted", { targetType: "analysis", targetId: id });
    qc.invalidateQueries({ queryKey: ["history"] });
    toast.success("Deleted");
    navigate({ to: "/history" });
  }

  async function handlePrint() {
    await logAudit("report_downloaded", { targetType: "analysis", targetId: id });
    window.focus();
    setTimeout(() => window.print(), 50);
  }

  async function handleShare() {
    const shareUrl = window.location.href;
    const shareTitle = `Verify report: ${shownVerdict}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: a.headline ? String(a.headline) : shareTitle,
          url: shareUrl,
        });
        toast.success("Share dialog opened");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Report link copied");
      } else {
        window.prompt("Copy this report link", shareUrl);
        toast.success("Report link ready to copy");
      }
      await logAudit("report_shared", { targetType: "analysis", targetId: id });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      toast.error("Could not share this report. Please copy the page URL manually.");
    }
  }

  return (
    <div className="space-y-6 print:space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link to="/history">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print / PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            Share
          </Button>
          {canDelete && (
            <Button variant="destructive" size="sm" onClick={del}>
              Delete
            </Button>
          )}
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Verdict</div>
            <h1 className="mt-1 font-display text-3xl font-bold">{shownVerdict}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Confidence:{" "}
              <span className="font-medium capitalize text-foreground">{a.confidence_level}</span> (
              {Math.round(Number(a.confidence_score))}%) ·{" "}
              {format(new Date(a.created_at as string), "MMM d yyyy, HH:mm")}· Report ID:{" "}
              <code className="text-xs">{String(id).slice(0, 8)}</code>
            </p>
          </div>
          <Badge className={`${labelBadge(shownVerdict)} text-base px-3 py-1`}>
            {shownVerdict}
          </Badge>
        </div>

        {a.headline && (
          <div className="mt-4 border-l-4 border-primary pl-4">
            <div className="text-xs uppercase text-muted-foreground">Headline</div>
            <div className="mt-0.5 font-medium">{a.headline}</div>
          </div>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {scores.map((s) => (
            <div key={s.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">{s.label}</span>
                <span className="font-medium">{Math.round(s.val)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full ${scoreColor(s.invert ? 100 - s.val : s.val)}`}
                  style={{ width: `${s.val}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-semibold">Explanation</h2>
          <p className="mt-2 text-sm leading-relaxed">{shownSummary || shownExplanation}</p>

          {shownClaims.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-medium">Claim-by-claim analysis</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {shownClaims.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {shownKeywords.length > 0 && (
              <div>
                <h3 className="text-sm font-medium">Keywords</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {shownKeywords.map((k, i) => (
                    <Badge key={i} variant="secondary">
                      {k}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {(a.entities as string[])?.length > 0 && (
              <div>
                <h3 className="text-sm font-medium">Named entities</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(a.entities as string[]).map((k, i) => (
                    <Badge key={i} variant="outline">
                      {k}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
          {shownRedFlags.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-medium">Red flags</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {shownRedFlags.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
          {shownMissingInformation.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-medium">Missing information</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {shownMissingInformation.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
          {shownRecommendation && (
            <div className="mt-5 rounded-md border border-primary/20 bg-primary/5 p-3">
              <h3 className="text-sm font-medium">Recommendation</h3>
              <p className="mt-1 text-sm text-muted-foreground">{shownRecommendation}</p>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold">Meta</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Input</dt>
              <dd>{a.input_type}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Language</dt>
              <dd>{a.language}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Sentiment</dt>
              <dd>{a.sentiment}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Analysis</dt>
              <dd className="text-right text-xs">{shownModel}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Processing</dt>
              <dd>{a.processing_ms} ms</dd>
            </div>
            {a.source_url && (
              <div className="pt-2">
                <dt className="text-muted-foreground">Source</dt>
                <dd>
                  <a
                    className="break-all text-primary hover:underline"
                    href={a.source_url as string}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {a.source_url}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-semibold">Evidence ({ev.length})</h2>
        {ev.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No evidence sources returned. Insufficient reliable evidence found to independently
            verify this claim.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {ev.map((e) => (
              <li key={e.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <a
                      href={e.source_url as string}
                      target="_blank"
                      rel="noreferrer"
                      className="line-clamp-2 font-medium text-primary hover:underline"
                    >
                      {e.title || e.source_url}
                    </a>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {e.source_name} {e.publication_date ? `· ${e.publication_date}` : ""}
                    </div>
                  </div>
                  <Badge
                    variant={
                      e.stance === "supports"
                        ? "default"
                        : e.stance === "contradicts"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {e.stance}
                  </Badge>
                </div>
                {e.summary && <p className="mt-2 text-sm text-muted-foreground">{e.summary}</p>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {showReportLimitations && (
        <Card className="p-6 border-warning/40 bg-warning/5">
          <div className="flex gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
            <div className="text-sm">
              <div className="font-medium">Limitations</div>
              <p className="mt-1 text-muted-foreground">{shownLimitations}</p>
              <p className="mt-2 text-muted-foreground">
                This platform provides an automated AI-assisted assessment. Verify important claims
                — especially political, medical, legal, financial, or public-safety claims — through
                trusted primary sources and professional fact-checking organizations.
              </p>
            </div>
          </div>
        </Card>
      )}

      {isOwner && <FeedbackBlock analysisId={id} />}
    </div>
  );
}

function FeedbackBlock({ analysisId }: { analysisId: string }) {
  const { user } = useAuth();
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);
  const [subject, setSubject] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await appApi.from("feedback").insert({
      user_id: user!.id,
      analysis_id: analysisId,
      category: "prediction",
      rating: rating === "up" ? 5 : rating === "down" ? 1 : null,
      subject,
      message: msg,
    });
    if (error) return toast.error(error.message);
    await logAudit("feedback_submitted", {
      targetType: "feedback",
      targetId: analysisId,
      metadata: { analysis_id: analysisId, rating },
    });
    setSent(true);
    toast.success("Thanks for the feedback");
  }

  if (sent)
    return (
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">Feedback submitted. Thank you.</p>
      </Card>
    );
  return (
    <Card className="p-6 print:hidden">
      <h2 className="font-semibold">Was this useful?</h2>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={rating === "up" ? "default" : "outline"}
            onClick={() => setRating("up")}
          >
            <ThumbsUp className="mr-2 h-4 w-4" />
            Useful
          </Button>
          <Button
            type="button"
            size="sm"
            variant={rating === "down" ? "default" : "outline"}
            onClick={() => setRating("down")}
          >
            <ThumbsDown className="mr-2 h-4 w-4" />
            Incorrect
          </Button>
        </div>
        <div>
          <Label htmlFor="fs">Subject</Label>
          <Input
            id="fs"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Short summary"
          />
        </div>
        <div>
          <Label htmlFor="fm">Details</Label>
          <Textarea
            id="fm"
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            required
            rows={3}
            placeholder="Tell us what was right or wrong…"
          />
        </div>
        <Button type="submit" size="sm">
          Submit feedback
        </Button>
      </form>
    </Card>
  );
}
