import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { appApi } from "@/lib/local-client";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  component: Profile,
  head: () => ({ meta: [{ title: "Profile — Verify" }] }),
});

function Profile() {
  const { user, refresh } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [lang, setLang] = useState("en");
  const [pw, setPw] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    appApi
      .from("profiles")
      .select("full_name, phone, preferred_language")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setFullName(data.full_name ?? "");
          setPhone(data.phone ?? "");
          setLang(data.preferred_language ?? "en");
        }
      });
  }, [user]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await appApi.from("profiles").upsert({
      id: user!.id,
      full_name: fullName,
      phone,
      preferred_language: lang,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved");
    refresh();
  }
  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return toast.error("At least 8 characters");
    const { error } = await appApi.auth.updateUser({ password: pw });
    if (error) return toast.error(error.message);
    setPw("");
    toast.success("Password changed");
  }
  async function deleteAccount() {
    if (!confirm("Delete your account and all analyses? This cannot be undone.")) return;
    // Cascade delete analyses first (RLS covers own)
    await appApi.from("analyses").delete().eq("user_id", user!.id);
    await appApi.from("profiles").delete().eq("id", user!.id);
    await appApi.auth.signOut();
    toast.success("Account data deleted");
    window.location.href = "/";
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Profile & settings</h1>
      </div>

      <Card className="p-6">
        <h2 className="font-semibold">Personal info</h2>
        <form onSubmit={saveProfile} className="mt-4 space-y-4">
          <div>
            <Label>Email</Label>
            <Input value={user?.email ?? ""} disabled />
          </div>
          <div>
            <Label>Full name</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <Label>Preferred language</Label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="mt-2 h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="te">Telugu</option>
              <option value="other">Other</option>
            </select>
          </div>
          <Button disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="font-semibold">Change password</h2>
        <form onSubmit={changePw} className="mt-4 flex gap-2">
          <Input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="New password"
            minLength={8}
            required
          />
          <Button type="submit">Update</Button>
        </form>
      </Card>

      <Card className="p-6 border-destructive/40">
        <h2 className="font-semibold text-destructive">Danger zone</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Permanently delete all your analyses and profile data.
        </p>
        <Button variant="destructive" className="mt-3" onClick={deleteAccount}>
          Delete account data
        </Button>
      </Card>
    </div>
  );
}
