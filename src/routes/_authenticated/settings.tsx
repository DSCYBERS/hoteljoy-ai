import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { useMe } from "@/components/app-shell";
import { RoleBadge } from "@/components/role-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

const pwSchema = z.string().min(8, "At least 8 characters").max(72);

function SettingsPage() {
  const { data: me, refetch } = useMe();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    if (me?.profile) { setName(me.profile.full_name ?? ""); setPhone(me.profile.phone ?? ""); }
  }, [me]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!me?.userId) return;
    const { error } = await supabase.from("profiles").update({ full_name: name, phone }).eq("id", me.userId);
    if (error) toast.error(error.message);
    else { toast.success("Profile updated"); refetch(); }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const p = pwSchema.safeParse(newPw);
    if (!p.success) return toast.error(p.error.issues[0].message);
    setPwLoading(true);
    const { error } = await supabase.auth.updateUser({ password: p.data });
    setPwLoading(false);
    if (error) toast.error(error.message);
    else { toast.success("Password updated"); setNewPw(""); }
  }

  async function signOutEverywhere() {
    await supabase.auth.signOut({ scope: "global" });
    toast.success("Signed out on all devices");
    window.location.href = "/auth";
  }

  return (
    <div>
      <PageHeader title="Settings" description="Your profile, security and sessions." />
      <div className="grid gap-6 md:grid-cols-2 max-w-4xl">
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Profile</h2>
          <div className="mt-3 mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Roles:</span>
            {(me?.roles ?? []).map((r) => <RoleBadge key={r} role={r} />)}
          </div>
          <form onSubmit={save} className="space-y-4">
            <div><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} /></div>
            <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} /></div>
            <div><Label>Email</Label><Input value={me?.profile?.email ?? ""} disabled /></div>
            <Button type="submit">Save profile</Button>
          </form>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Security</h2>
          <p className="mt-1 text-sm text-muted-foreground">Change your password or end all active sessions.</p>
          <form onSubmit={changePassword} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="new-pw">New password</Label>
              <Input id="new-pw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} minLength={8} placeholder="At least 8 characters" />
            </div>
            <Button type="submit" disabled={pwLoading || !newPw}>
              {pwLoading ? "Updating…" : "Update password"}
            </Button>
          </form>
          <div className="mt-6 border-t pt-4">
            <p className="text-sm text-muted-foreground mb-3">Sign out on every device where your account is active.</p>
            <Button variant="outline" onClick={signOutEverywhere}>Sign out everywhere</Button>
          </div>
        </section>

        {(me?.permissions?.length ?? 0) > 0 && (
          <section className="rounded-xl border bg-card p-6 md:col-span-2">
            <h2 className="font-display text-lg font-semibold">Your permissions</h2>
            <p className="mt-1 text-sm text-muted-foreground">Granted by your role(s).</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(me?.permissions ?? []).map((p) => (
                <span key={p} className="rounded-md border bg-muted/40 px-2 py-1 text-xs font-mono">{p}</span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
