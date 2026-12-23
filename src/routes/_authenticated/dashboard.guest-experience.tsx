import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listGuestInboxFn } from "@/lib/guest-inbox.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Activity,
  ArrowUpRight,
  ConciergeBell,
  MessageSquare,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Star,
  UtensilsCrossed,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/guest-experience")({
  component: GuestExperienceStaffDashboard,
});

function GuestExperienceStaffDashboard() {
  const loadInbox = useServerFn(listGuestInboxFn);
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["guest-concierge-inbox"],
    queryFn: () => loadInbox(),
    refetchInterval: 10000,
  });

  const metrics = data?.metrics;
  const currency = data?.property?.currency ?? "INR";

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6 md:p-8">
      <div className="flex flex-col items-start justify-between gap-4 rounded-xl border bg-card p-6 shadow-sm md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Guest Experience & Smart Room QR Command</h1>
            <Badge variant="outline" className="border-emerald-500/20 bg-emerald-500/10 text-emerald-600">
              <ShieldCheck className="mr-1 h-3 w-3" /> Live Database Telemetry
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time room QR scans, dining orders, custom service requests, AI concierge takeover, and CSAT scores.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
          </Button>
          <Button asChild size="sm">
            <Link to="/concierge/inbox">
              <ConciergeBell className="mr-1.5 h-4 w-4" /> Open Live Inbox
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Room QR Scans (24h)</CardTitle>
            <QrCode className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "…" : metrics?.scans24h ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">{metrics?.verifiedScans ?? 0} verified room stays</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Open Guest Requests</CardTitle>
            <Activity className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{isLoading ? "…" : metrics?.openRequests ?? 0}</div>
            <p className="mt-1 text-xs text-muted-foreground">Routed to Housekeeping, Maintenance, Kitchen & Desk</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">In-Room Dining Revenue</CardTitle>
            <UtensilsCrossed className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {isLoading ? "…" : `${currency} ${((metrics?.totalRevenueCents ?? 0) / 100).toFixed(0)}`}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{metrics?.totalOrders ?? 0} total QR orders</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Average Stay CSAT</CardTitle>
            <Star className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? "…" : metrics?.avgRating ? `${metrics.avgRating} / 5` : "—"}</div>
            <p className="mt-1 text-xs text-muted-foreground">{metrics?.pendingCheckouts ?? 0} pending checkout request(s)</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Room QR Studio</CardTitle>
            <CardDescription className="text-xs">Generate, rotate, reset PINs, and print room QR tent cards.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link to="/rooms">Manage Room QRs <ArrowUpRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dining Menu & Kitchen Queue</CardTitle>
            <CardDescription className="text-xs">Edit menu categories, prices, modifiers, and bump live kitchen orders.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link to="/fnb/menu">Manage Menu & KDS <ArrowUpRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Wi-Fi, Nearby Places & AI KB</CardTitle>
            <CardDescription className="text-xs">Configure encrypted Wi-Fi profiles, local distance guide, and AI FAQs.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full justify-between">
              <Link to="/settings/concierge">Configure Concierge <ArrowUpRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
