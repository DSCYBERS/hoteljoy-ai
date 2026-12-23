import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { authClient } from "@/lib/better-auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/reset-password")({ ssr: false, component: ResetPasswordPage });
const passwordSchema = z.string().min(12, "At least 12 characters").max(128);

function ResetPasswordPage() {
  const navigate = useNavigate();
  const token = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    if (password !== confirm) return toast.error("Passwords do not match");
    setLoading(true);
    const { error } = await authClient.resetPassword({ newPassword: parsed.data, token });
    setLoading(false);
    if (error) return toast.error(error.message || "Could not reset password");
    toast.success("Password updated. Sign in again.");
    navigate({ to: "/auth", replace: true });
  }

  return <div className="grid min-h-screen place-items-center bg-background p-6"><div className="w-full max-w-sm rounded-xl border bg-card p-8">
    <div className="mb-6 flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Building2 className="h-5 w-5" /></div><span className="font-display text-lg font-semibold">AI Hotel OS</span></div>
    <h1 className="font-display text-2xl font-semibold">Set a new password</h1><p className="mt-1 text-sm text-muted-foreground">Choose a strong password you have not used before.</p>
    <form onSubmit={submit} className="mt-6 space-y-4"><div><Label htmlFor="pw">New password</Label><Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={12} required /></div><div><Label htmlFor="pw2">Confirm password</Label><Input id="pw2" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={12} required /></div><Button type="submit" className="w-full" disabled={loading || !token}>{loading ? "Updating…" : "Update password"}</Button></form>
  </div></div>;
}
