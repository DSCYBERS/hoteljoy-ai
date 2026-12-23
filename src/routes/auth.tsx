import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { HospitalityBrand } from "@/components/hospitality-brand";
import { verifyAuthChallenge, checkDirectLoginRateLimit } from "@/lib/auth-security.functions";
import { useUnifiedSession, useStableSession } from "@/lib/unified-auth";
import { DIRECT_LOGIN_ACCOUNTS } from "@/lib/direct-login-accounts";
import { TurnstileWidget } from "@/components/turnstile-widget";
import {
  ShieldCheck,
  Sparkles,
  Building2,
  KeyRound,
  CheckCircle2,
  Eye,
  Lock,
  MailCheck,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/better-auth-client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Direct Role Login — AI Hotel OS" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { mode?: "signin" | "signup" | "direct" } => ({
    mode:
      search.mode === "direct"
        ? "direct"
        : search.mode === "signup"
          ? "signup"
          : search.mode === "signin"
            ? "signin"
            : undefined,
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { mode } = Route.useSearch();
  const verifyChallenge = useServerFn(verifyAuthChallenge);
  const checkLoginLimit = useServerFn(checkDirectLoginRateLimit);
  const { enterDemoMode, signInWithPassword } = useUnifiedSession();
  const { session: stableSession, isReady } = useStableSession();

  const [tab, setTab] = useState<"login" | "reset">(mode === "signup" ? "login" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  useEffect(() => {
    if (isReady && stableSession) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [isReady, stableSession, navigate]);

  async function handleDirectLogin(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      toast.error("Please enter both email and password.");
      return;
    }

    setLoginLoading(true);
    try {
      // Server-side IP/email brute-force check before credential attempt
      await checkLoginLimit({ data: { email: cleanEmail, outcome: "attempt" } });

      if (turnstileToken) {
        await verifyChallenge({ data: { token: turnstileToken } });
      }

      try {
        await signInWithPassword(cleanEmail, password);
        await checkLoginLimit({ data: { email: cleanEmail, outcome: "success" } }).catch(() => {});
        toast.success("Signed in via Direct Role Authentication.");
      } catch (loginErr) {
        await checkLoginLimit({ data: { email: cleanEmail, outcome: "failure" } }).catch(() => {});
        throw loginErr;
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!cleanEmail) return;
    setLoginLoading(true);
    try {
      await authClient.requestPasswordReset({
        email: cleanEmail,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setResetSent(true);
      toast.success("If an account exists for that email, reset instructions were issued.");
    } catch {
      setResetSent(true);
      toast.success("If an account exists for that email, reset instructions were issued.");
    } finally {
      setLoginLoading(false);
    }
  }

  return (
    <main className="hospitality-surface hotel-auth-layout min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Brand & Security Summary Column */}
      <aside className="hotel-auth-visual hotel-resort-scene lg:w-1/2 p-8 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border">
        <div>
          <HospitalityBrand />
          <div className="hotel-auth-intro mt-12 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Direct Serverless Authentication</span>
            </div>
            <h2 className="text-3xl lg:text-4xl font-serif font-bold text-foreground leading-tight">
              Welcome to the
              <br />
              <em className="text-primary italic">front desk.</em>
            </h2>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Sign in directly with verified role credentials backed by cryptographic token verification,
              rate-limited login protection, auto-bootstrapped serverless PostgreSQL, and automated weekly encrypted backups.
            </p>

            <div className="mt-8 space-y-3">
              <div className="flex items-center gap-2.5 text-xs text-foreground/80">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                <span>Direct Role Login across Admin, Owner, GM, Front Desk &amp; Operations</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-foreground/80">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                <span>Zero external OAuth tracker scripts — strict self-hosted CSP &amp; RLS</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-foreground/80">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                <span>AES-256-GCM weekly automated database backups &amp; brute-force lockout</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border/60">
          <div className="grid grid-cols-2 gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Cryptographic JWKS + Cookie Auth</span>
            </div>
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <span>Auto-Bootstrapped Serverless DB</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Direct Authentication Interaction Column */}
      <div className="hotel-auth-form flex-1 flex flex-col justify-center items-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="flex items-center p-1 bg-muted rounded-lg mb-6 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab("login")}
              className={`flex-1 py-2 text-center rounded-md transition-all ${
                tab === "login"
                  ? "bg-card text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Direct Role Login
            </button>
            <button
              type="button"
              onClick={() => setTab("reset")}
              className={`flex-1 py-2 text-center rounded-md transition-all ${
                tab === "reset"
                  ? "bg-card text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Reset Password
            </button>
          </div>

          {tab === "login" ? (
            <div className="w-full bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <KeyRound className="h-4 w-4 text-primary" />
                  <span>Direct Login</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  <Lock className="h-3 w-3" /> Protected
                </span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Select your hospitality role account or enter your verified staff email and password.
              </p>

              <form onSubmit={handleDirectLogin} className="space-y-4 text-sm">
                <div>
                  <label htmlFor="direct-role" className="block text-xs font-medium text-foreground mb-1">
                    Role account
                  </label>
                  <select
                    id="direct-role"
                    value={DIRECT_LOGIN_ACCOUNTS.find((account) => account.email === email)?.email ?? ""}
                    disabled={loginLoading}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setPassword("");
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="">Select a role or enter your email</option>
                    {DIRECT_LOGIN_ACCOUNTS.map((account) => (
                      <option key={account.role} value={account.email}>
                        {account.label} ({account.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="direct-email" className="block text-xs font-medium text-foreground mb-1">
                    Email
                  </label>
                  <input
                    id="direct-email"
                    name="email"
                    autoComplete="username"
                    type="email"
                    required
                    disabled={loginLoading}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="admin@dscyber.in"
                  />
                </div>

                <div>
                  <label htmlFor="direct-password" className="block text-xs font-medium text-foreground mb-1">
                    Password
                  </label>
                  <input
                    id="direct-password"
                    name="password"
                    autoComplete="current-password"
                    type="password"
                    required
                    disabled={loginLoading}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="••••••••"
                  />
                </div>

                <TurnstileWidget onVerify={(tok) => setTurnstileToken(tok)} />

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full h-10 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {loginLoading ? "Verifying credentials…" : "Sign In Directly"}
                </button>
              </form>
            </div>
          ) : (
            <div className="w-full bg-card border border-border rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <MailCheck className="h-4 w-4 text-primary" />
                <span>Password Recovery</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                Enter your registered staff email to request a signed password reset link.
              </p>
              <form onSubmit={handlePasswordReset} className="space-y-4 text-sm">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-foreground mb-1">
                    Staff Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    disabled={loginLoading}
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="owner@dscyber.in"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full h-10 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {loginLoading ? "Sending…" : "Send Reset Instructions"}
                </button>
                {resetSent && (
                  <p className="text-xs text-emerald-700 bg-emerald-500/10 border border-emerald-500/20 rounded-md p-2.5">
                    Reset request processed. Check your inbox or contact your Super Admin.
                  </p>
                )}
              </form>
            </div>
          )}

          {/* Restricted View-Only Demo Mode */}
          <div className="mt-6 pt-5 border-t border-border/70">
            <button
              type="button"
              onClick={() => {
                enterDemoMode();
                toast.info("Entered View-Only Demo Mode. Actions and edits are disabled.");
                void navigate({ to: "/dashboard", replace: true });
              }}
              className="w-full flex items-center justify-center gap-2 h-9 rounded-lg border border-border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Dashboard in Read-Only Demo Mode
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
