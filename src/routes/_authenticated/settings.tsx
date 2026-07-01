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

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { data: me, refetch } = useMe();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  useEffect(() => { if (me?.profile) { setName(me.profile.full_name ?? ""); setPhone(me.profile.phone ?? ""); } }, [me]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!me?.userId) return;
    const { error } = await supabase.from("profiles").update({ full_name: name, phone }).eq("id", me.userId);
    if (error) toast.error(error.message); else { toast.success("Profile updated"); refetch(); }
  }

  return (
    <div>
      <PageHeader title="Settings" description="Your profile and account." />
      <div className="max-w-xl rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Your roles:</span>
          {(me?.roles ?? []).map((r) => <RoleBadge key={r} role={r} />)}
        </div>
        <form onSubmit={save} className="space-y-4">
          <div><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} /></div>
          <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} /></div>
          <div><Label>Email</Label><Input value={me?.profile?.email ?? ""} disabled /></div>
          <Button type="submit">Save profile</Button>
        </form>
      </div>
    </div>
  );
}
