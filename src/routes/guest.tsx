import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { HospitalityBrand } from "@/components/hospitality-brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, QrCode, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/guest")({
  component: GuestRouteShell,
});

function GuestRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/guest") return <Outlet />;
  return <GuestPortalLauncherPage />;
}

function GuestPortalLauncherPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  function handleOpen(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().replace(/^.*\/r\//, "");
    if (!cleaned) return;
    navigate({ to: "/r/$qrToken", params: { qrToken: cleaned } });
  }

  return (
    <div className="hospitality-surface min-h-screen flex flex-col">
      <header className="hotel-public-bar">
        <HospitalityBrand />
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600">
            <ShieldCheck className="h-3 w-3" /> Stay-Verified Access
          </span>
          <Link to="/book" className="hotel-bar-link">
            Book a stay <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <QrCode className="h-6 w-6" />
            </div>
            <CardTitle>Smart Room Concierge</CardTitle>
            <CardDescription>
              Scan the QR code placed inside your hotel room to access Wi-Fi credentials, in-room dining, nearby recommendations, live staff chat, and digital checkout.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleOpen} className="space-y-3">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Or paste your room QR code / link…"
              />
              <Button type="submit" className="w-full" disabled={!code.trim()}>
                Open Room Portal
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
