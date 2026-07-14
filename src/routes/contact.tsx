import { createFileRoute } from "@tanstack/react-router";
import { AppNav } from "@/components/AppNav";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/contact")({
  component: Contact,
  head: () => ({ meta: [{ title: "Contact — Verify" }] }),
});

function Contact() {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to send feedback");
      return;
    }
    const { error } = await appApi.from("feedback").insert({
      user_id: user.id,
      category,
      subject: `${subject} (${name} / ${email})`,
      message,
    });
    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("Message sent");
  }

  return (
    <div className="min-h-screen bg-background">
      <AppNav />
      <main className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="font-display text-3xl font-bold">Contact & feedback</h1>
        <p className="mt-2 text-muted-foreground">
          Report an issue, share feedback, or ask a question.
        </p>
        <Card className="mt-6 p-6">
          {sent ? (
            <p className="text-sm">Thanks — we'll review it shortly.</p>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <Label>Category</Label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm"
                >
                  <option value="general">General</option>
                  <option value="bug">Bug report</option>
                  <option value="incorrect_prediction">Incorrect prediction</option>
                  <option value="feature">Feature request</option>
                </select>
              </div>
              <div>
                <Label>Subject</Label>
                <Input value={subject} onChange={(e) => setSubject(e.target.value)} required />
              </div>
              <div>
                <Label>Message</Label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={5}
                />
              </div>
              <Button type="submit">Send</Button>
              {!user && (
                <p className="text-xs text-muted-foreground">You need to be signed in to submit.</p>
              )}
            </form>
          )}
        </Card>
      </main>
    </div>
  );
}
