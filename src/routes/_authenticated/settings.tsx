import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { useMe } from "@/components/app-shell";
import { RoleBadge } from "@/components/role-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { authClient } from "@/lib/better-auth-client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAiProviderSettings, saveAiProviderSettings, clearAiProviderSettings } from "@/lib/ai.functions";
import { listBackupsAction, triggerBackupAction, verifyBackupAction, downloadBackupAction } from "@/lib/backup.functions";
import { CheckCircle2, Database, Download, Loader2, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsRouteShell,
});

function SettingsRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/settings") return <Outlet />;
  return <SettingsPage />;
}

const pwSchema = z.string().min(8, "At least 8 characters").max(72);

function SettingsPage() {
  const { data: me, refetch } = useMe();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [newPw, setNewPw] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [openrouterKey, setOpenrouterKey] = useState("");
  const qc = useQueryClient();
  const getAiSettings = useServerFn(getAiProviderSettings);
  const saveAiSettings = useServerFn(saveAiProviderSettings);
  const clearAiSettings = useServerFn(clearAiProviderSettings);
  const { data: aiSettings } = useQuery({ queryKey: ["ai-provider-settings"], queryFn: () => getAiSettings() });
  const aiMutation = useMutation({
    mutationFn: () => saveAiSettings({ data: { openrouterKey } }),
    onSuccess: (data) => { setOpenrouterKey(""); qc.setQueryData(["ai-provider-settings"], data); toast.success("Gemini API key saved securely"); },
    onError: (error: any) => toast.error(error?.message ?? "Could not save Gemini API key"),
  });
  const clearAiMutation = useMutation({
    mutationFn: () => clearAiSettings(),
    onSuccess: (data) => { qc.setQueryData(["ai-provider-settings"], data); toast.success("Personal AI key removed"); },
    onError: (error: any) => toast.error(error?.message ?? "Could not remove AI key"),
  });

  const isBackupAdmin = (me?.roles ?? []).some((r) => r === "super_admin" || r === "hotel_owner");
  const listBackupsFn = useServerFn(listBackupsAction);
  const triggerBackupFn = useServerFn(triggerBackupAction);
  const verifyBackupFn = useServerFn(verifyBackupAction);
  const downloadBackupFn = useServerFn(downloadBackupAction);

  const { data: backups = [], isLoading: backupsLoading } = useQuery({
    queryKey: ["system-backups"],
    queryFn: () => listBackupsFn(),
    enabled: isBackupAdmin,
  });

  const triggerBackupMut = useMutation({
    mutationFn: () => triggerBackupFn(),
    onSuccess: (res) => {
      toast.success(`Encrypted backup created (${res.backup_name})`);
      qc.invalidateQueries({ queryKey: ["system-backups"] });
    },
    onError: (err: any) => toast.error(err?.message ?? "Failed to create backup"),
  });

  const verifyBackupMut = useMutation({
    mutationFn: (id: string) => verifyBackupFn({ data: { id } }),
    onSuccess: (res) => {
      toast.success(`Checksum verified across ${res.tableCount} backed-up tables.`);
      qc.invalidateQueries({ queryKey: ["system-backups"] });
    },
    onError: (err: any) => toast.error(err?.message ?? "Integrity verification failed"),
  });

  const downloadBackupMut = useMutation({
    mutationFn: (id: string) => downloadBackupFn({ data: { id } }),
    onSuccess: (res) => {
      const blob = new Blob([res.body], { type: res.contentType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${res.filename} (SHA-256 verified)`);
    },
    onError: (err: any) => toast.error(err?.message ?? "Download failed"),
  });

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
    const { error } = await authClient.changePassword({ newPassword: p.data, currentPassword: currentPw, revokeOtherSessions: false });
    setPwLoading(false);
    if (error) toast.error(error.message);
    else { toast.success("Password updated"); setNewPw(""); setCurrentPw(""); }
  }

  async function signOutEverywhere() {
    await authClient.revokeSessions();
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

        <section className="rounded-xl border bg-card p-6 md:col-span-2">
          <h2 className="font-display text-lg font-semibold">AI Manager provider (Google Gemini)</h2>
          <p className="mt-1 text-sm text-muted-foreground">Add your own Google Gemini API key for your AI Manager requests. It is encrypted on the server and never shown again.</p>
          <form className="mt-4 flex flex-col gap-3 md:flex-row md:items-end" onSubmit={(event) => { event.preventDefault(); if (openrouterKey.trim()) aiMutation.mutate(); }}>
            <div className="flex-1">
              <Label htmlFor="openrouter-key">Gemini API key</Label>
              <Input id="openrouter-key" type="password" autoComplete="off" value={openrouterKey} onChange={(event) => setOpenrouterKey(event.target.value)} placeholder={aiSettings?.maskedKey ?? "AQ.… or AIza…"} />
            </div>
            <Button type="submit" disabled={aiMutation.isPending || openrouterKey.trim().length < 20}>{aiMutation.isPending ? "Saving…" : "Save key"}</Button>
            {aiSettings?.configured && <Button type="button" variant="outline" disabled={clearAiMutation.isPending} onClick={() => clearAiMutation.mutate()}>{clearAiMutation.isPending ? "Removing…" : "Remove key"}</Button>}
          </form>
          <p className="mt-3 text-xs text-muted-foreground">Status: {aiSettings?.configured ? `Personal Gemini key active (${aiSettings.maskedKey})` : "Default Gemini API Key is active — enter your own key above anytime to switch."}</p>
        </section>

        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Security</h2>
          <p className="mt-1 text-sm text-muted-foreground">Change your password or end all active sessions.</p>
          <form onSubmit={changePassword} className="mt-4 space-y-4">
            <div>
              <Label htmlFor="current-pw">Current password</Label>
              <Input id="current-pw" type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} required placeholder="Your current password" />
            </div>
            <div>
              <Label htmlFor="new-pw">New password</Label>
              <Input id="new-pw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} minLength={8} placeholder="At least 8 characters" />
            </div>
            <Button type="submit" disabled={pwLoading || !newPw || !currentPw}>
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

        {isBackupAdmin && (
          <section className="rounded-xl border bg-card p-6 md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Database className="h-5 w-5 text-primary" />
                  Weekly Encrypted Backups &amp; Serverless DB
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Automated every Sunday at 02:00 UTC (`/api/cron/weekly-backup`). Snapshots are gzipped, SHA-256 checksummed, and AES-256-GCM encrypted at rest.
                </p>
              </div>
              <Button
                type="button"
                disabled={triggerBackupMut.isPending}
                onClick={() => triggerBackupMut.mutate()}
              >
                {triggerBackupMut.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Creating backup…</>
                ) : (
                  <><ShieldCheck className="h-4 w-4 mr-2" /> Run Encrypted Backup Now</>
                )}
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              {backupsLoading ? (
                <p className="text-xs text-muted-foreground">Loading backup snapshots…</p>
              ) : backups.length === 0 ? (
                <p className="text-xs text-muted-foreground">No backup snapshots recorded yet.</p>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-mono font-semibold text-foreground flex items-center gap-2">
                        <span>{b.backup_name}.json.enc</span>
                        {b.status === "verified" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 text-emerald-700 px-2 py-0.5 text-[10px]">
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </span>
                        )}
                      </div>
                      <div className="text-muted-foreground">
                        Trigger: {b.trigger_type} · {Object.keys(b.table_counts || {}).length} tables · {(b.compressed_bytes / 1024).toFixed(1)} KB encrypted · SHA-256: {b.checksum_sha256.slice(0, 12)}…
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={verifyBackupMut.isPending}
                        onClick={() => verifyBackupMut.mutate(b.id)}
                      >
                        Verify Integrity
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={downloadBackupMut.isPending}
                        onClick={() => downloadBackupMut.mutate(b.id)}
                      >
                        <Download className="h-3.5 w-3.5 mr-1" /> Download .enc
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
