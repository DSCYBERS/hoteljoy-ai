import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { getSignupStatus } from "@/lib/auth-status.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

const emailSchema = z.string().trim().email("Enter a valid email").max(255);
const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72);

function AuthPage() {
  const navigate = useNavigate();
  const status = useServerFn(getSignupStatus);
  const { data: signupStatus } = useQuery({
    queryKey: ["signup-status"],
    queryFn: () => status(),
    staleTime: 30_000,
  });
  const signupOpen = signupStatus?.open ?? false;

  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  // Auto-flip signup->signin when signups close
  useEffect(() => {
    if (mode === "signup" && !signupOpen) setMode("signin");
  }, [mode, signupOpen]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ep = emailSchema.safeParse(email);
    if (!ep.success) return toast.error(ep.error.issues[0].message);

    if (mode === "forgot") {
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(ep.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setResetSent(true);
      } catch (err: any) {
        toast.error(err.message ?? "Could not send reset email");
      } finally {
        setLoading(false);
      }
      return;
    }

    const pp = passwordSchema.safeParse(password);
    if (!pp.success) return toast.error(pp.error.issues[0].message);

    setLoading(true);
    try {
      if (mode === "signup") {
        if (!signupOpen) {
          toast.error("Public sign-up is closed. Ask an admin to invite you.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: ep.data,
          password: pp.data,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim() || ep.data.split("@")[0] },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setVerifyEmail(ep.data);
          return;
        }
        toast.success("Account created.");
        navigate({ to: "/dashboard" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: ep.data, password: pp.data });
        if (error) throw error;
        navigate({ to: "/dashboard" });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (result.error) { toast.error("Google sign-in failed"); return; }
      if (result.redirected) return;
      navigate({ to: "/dashboard" });
    } finally { setLoading(false); }
  }

  if (verifyEmail) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-6">
        <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We sent a verification link to <span className="font-medium text-foreground">{verifyEmail}</span>.
            Click it to activate your account, then come back to sign in.
          </p>
          <Button className="mt-6 w-full" onClick={() => { setVerifyEmail(null); setMode("signin"); }}>
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }

  const title =
    mode === "signin" ? "Sign in" :
    mode === "signup" ? "Create your account" :
    "Reset your password";
  const subtitle =
    mode === "signin" ? "Access your hotel workspace." :
    mode === "signup" ? (signupOpen ? "You'll become the Super Admin." : "Public sign-up is closed.") :
    "We'll email you a link to set a new password.";

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="hidden bg-primary lg:flex lg:flex-col lg:justify-between lg:p-12 lg:text-primary-foreground">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground">
            <Building2 className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-semibold">AI Hotel OS</span>
        </Link>
        <div>
          <h2 className="font-display text-4xl font-semibold leading-tight">Welcome to the front desk.</h2>
          <p className="mt-4 max-w-md text-primary-foreground/70">Sign in to manage staff, rooms, guests and reservations across your property.</p>
        </div>
        <p className="text-sm text-primary-foreground/60">The first person to sign up becomes the Super Admin. After that, new users are invited by admins.</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>

          {mode !== "forgot" && (
            <>
              <Button type="button" variant="outline" className="mt-6 w-full" onClick={google} disabled={loading}>
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                Continue with Google
              </Button>

              <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
                <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          {mode === "forgot" && resetSent ? (
            <div className="mt-6 rounded-lg border bg-muted/40 p-4 text-sm">
              If an account exists for <span className="font-medium">{email}</span>, we've sent a reset link. Check your inbox.
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} placeholder="Jane Doe" />
                </div>
              )}
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              {mode !== "forgot" && (
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {mode === "signin" && (
                      <button type="button" className="text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => { setMode("forgot"); setResetSent(false); }}>
                        Forgot?
                      </button>
                    )}
                  </div>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
                </div>
              )}
              <Button type="submit" className="w-full" disabled={loading || (mode === "signup" && !signupOpen)}>
                {loading ? "Please wait…" :
                  mode === "signin" ? "Sign in" :
                  mode === "signup" ? "Create account" :
                  "Send reset link"}
              </Button>
              {mode === "signup" && !signupOpen && (
                <p className="text-center text-xs text-muted-foreground">
                  Sign-up is closed. Ask a Super Admin, Hotel Owner or General Manager to invite you.
                </p>
              )}
            </form>
          )}

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" && signupOpen && (
              <>New here?{" "}
                <button className="font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => setMode("signup")}>Create the first account</button>
              </>
            )}
            {mode === "signup" && (
              <>Already have an account?{" "}
                <button className="font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => setMode("signin")}>Sign in</button>
              </>
            )}
            {mode === "forgot" && (
              <>Remembered it?{" "}
                <button className="font-medium text-primary underline-offset-4 hover:underline"
                  onClick={() => { setMode("signin"); setResetSent(false); }}>Back to sign in</button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
