import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useUnifiedSession, useStableSession } from "@/lib/unified-auth";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { FirstLoginOnboarding, readAccessProfile, type AccessProfile } from "@/components/onboarding/first-login-onboarding";
import { ROLES } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  ssr: false,
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { session, isReady, isPending } = useStableSession();
  const [accessProfile, setAccessProfile] = useState<AccessProfile | null | undefined>(undefined);
  const navigate = useNavigate();
  const identity = session?.user?.id;
  const isAuthorizedWorkspaceRole =
    (session?.user?.role != null && (ROLES as readonly string[]).includes(session.user.role)) ||
    session?.user?.email?.toLowerCase() === "admin@dscyber.in";

  // Only redirect to login when session check is complete and no session exists
  useEffect(() => {
    if (isReady && !session) {
      navigate({ to: "/auth", replace: true });
    }
  }, [isReady, session, navigate]);

  useEffect(() => {
    if (!identity) return;
    setAccessProfile(isAuthorizedWorkspaceRole ? null : readAccessProfile(identity));
  }, [identity, isAuthorizedWorkspaceRole]);

  // Show loading while session check is in progress
  if (!isReady) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">Verifying session…</p>
        </div>
      </div>
    );
  }

  // Session check complete but no session - redirect handled by useEffect above
  if (!session) return null;
  
  if (!accessProfile && !isAuthorizedWorkspaceRole) {
    return <FirstLoginOnboarding identity={identity ?? "unknown"} onComplete={setAccessProfile} />;
  }

  return (
    <AppShell accessProfile={accessProfile ?? undefined} unifiedUser={session.user}>
      <Outlet />
    </AppShell>
  );
}
