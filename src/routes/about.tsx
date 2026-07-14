import { createFileRoute, Link } from "@tanstack/react-router";
import { AppNav } from "@/components/AppNav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/about")({
  component: About,
  head: () => ({
    meta: [
      { title: "About — Verify" },
      {
        name: "description",
        content: "How Verify uses AI, NLP, and evidence retrieval to assess news content.",
      },
    ],
  }),
});

function About() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <AppNav />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-display text-4xl font-bold">About Verify</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Verify is an academic project that demonstrates how ML, NLP, and grounded web-search can
          be combined to give people a plain-English assessment of news content.
        </p>

        <section className="mt-8 space-y-4">
          <h2 className="font-display text-2xl font-semibold">How it works</h2>
          <Card className="p-6">
            <h3 className="font-semibold">1. NLP & content analysis</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              A large language model extracts key claims, entities, keywords, sentiment, clickbait
              signals, and manipulation cues from your submitted content.
            </p>
          </Card>
          <Card className="p-6">
            <h3 className="font-semibold">2. Evidence retrieval</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              The model uses grounded web search to find independent sources (news agencies,
              official records, fact-checkers) that support or contradict the claims.
            </p>
          </Card>
          <Card className="p-6">
            <h3 className="font-semibold">3. Combined assessment</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              A classification, confidence level, and per-dimension scores are produced with a
              plain-language explanation. Weights: ML classification 45%, evidence 30%, source
              credibility 15%, linguistic signals 10%.
            </p>
          </Card>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="font-display text-2xl font-semibold">Ethics & privacy</h2>
          <p className="text-sm text-muted-foreground">
            Your analyses and uploads are private to your account. Only you (and platform admins for
            moderation) can see them. You can delete any analysis, or your entire account, at any
            time.
          </p>
        </section>

        {user && (
          <section className="mt-10">
            <Card className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Contact</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Send a message to the platform admin for account, report, or technical support.
                  </p>
                </div>
                <Button asChild>
                  <Link to="/contact">Contact</Link>
                </Button>
              </div>
            </Card>
          </section>
        )}
      </main>
    </div>
  );
}
