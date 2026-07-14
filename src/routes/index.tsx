import { createFileRoute, Link } from "@tanstack/react-router";
import { AppNav } from "@/components/AppNav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ShieldCheck,
  Search,
  Link as LinkIcon,
  Image as ImageIcon,
  FileText,
  Brain,
  Database,
  Lock,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Verify — AI Fake News & Misinformation Detector" },
      {
        name: "description",
        content:
          "Verify before you trust. Analyze headlines, articles, URLs, images and documents with AI + evidence-based verification.",
      },
    ],
  }),
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <AppNav />
      <section className="gradient-hero">
        <div className="mx-auto max-w-6xl px-4 py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              AI + NLP + evidence-grounded analysis
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight md:text-6xl">
              Verify before you trust.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground md:text-xl">
              Analyze news articles, claims, links, screenshots and documents with Machine Learning,
              NLP, and evidence-based verification.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link to="/analyze">Analyze news →</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/about">How it works</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center font-display text-3xl font-bold">Five ways to check</h2>
        <p className="mt-2 text-center text-muted-foreground">
          Paste, upload, or link — we handle the rest.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Search, title: "Text", desc: "Paste a headline or full article" },
            { icon: LinkIcon, title: "URL", desc: "Article, blog or social link" },
            { icon: ImageIcon, title: "Screenshot", desc: "News images with text (OCR)" },
            { icon: FileText, title: "Document", desc: "PDF, DOCX or TXT files" },
          ].map((f) => (
            <Card key={f.title} className="p-6 shadow-soft transition-shadow hover:shadow-glow">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center font-display text-3xl font-bold">How it works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Brain,
                title: "1. NLP & ML analysis",
                desc: "Content is cleaned, claims extracted, sentiment and manipulation signals evaluated.",
              },
              {
                icon: Database,
                title: "2. Evidence retrieval",
                desc: "The model searches trusted sources via grounded web search for supporting and contradicting evidence.",
              },
              {
                icon: ShieldCheck,
                title: "3. Combined assessment",
                desc: "You get a classification, confidence score, evidence links, and a plain-English explanation.",
              },
            ].map((s) => (
              <div key={s.title} className="rounded-xl bg-background p-6 shadow-soft">
                <div className="grid h-10 w-10 place-items-center rounded-lg gradient-brand text-white">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16">
        <h2 className="text-center font-display text-3xl font-bold">FAQ</h2>
        <div className="mt-8 space-y-4">
          {[
            {
              q: "Is this 100% accurate?",
              a: "No automated tool is. Verify (this platform) provides an assisted assessment. Always verify critical claims via trusted primary sources.",
            },
            {
              q: "Do you store my uploads?",
              a: "Uploads are associated only with your account, are visible only to you (and admins for moderation), and can be deleted at any time from your history.",
            },
            {
              q: "Which languages are supported?",
              a: "The system is optimized for English. Other languages work but with lower reliability.",
            },
            {
              q: "Is it a fact-check replacement?",
              a: "No — it's an aid, not a replacement for professional fact-checkers.",
            },
          ].map((f) => (
            <details key={f.q} className="group rounded-lg border bg-card p-4">
              <summary className="cursor-pointer list-none font-medium">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90">
                  ›
                </span>
                {f.q}
              </summary>
              <p className="mt-2 pl-5 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground md:flex-row">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4" /> Automated assistant — always verify with primary sources.
          </div>
          <div className="flex gap-4">
            <Link to="/about" className="hover:text-foreground">
              About
            </Link>
            <Link to="/contact" className="hover:text-foreground">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
