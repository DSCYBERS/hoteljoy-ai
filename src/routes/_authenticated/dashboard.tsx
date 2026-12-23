import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getExecutiveDashboard } from "@/lib/dashboard.functions";
import { generateDailyInsights } from "@/lib/ai.functions";
import { PageHeader } from "@/components/page-header";
import { useMe } from "@/components/app-shell";
import {
  BedDouble, CalendarCheck, CalendarX, Sparkles, Wallet,
  UtensilsCrossed, Wrench, Brush, AlertTriangle, TrendingUp, RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { cn } from "@/lib/utils";
import { CityEventsWidget } from "@/components/market/city-events-widget";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardRouteShell,
});

function DashboardRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/dashboard") return <Outlet />;
  return <DashboardPage />;
}

function inr(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

function Kpi({ icon: Icon, label, value, sub, tone = "default", loading = false }: {
  icon: any; label: string; value: string | number; sub?: string;
  tone?: "default" | "success" | "warn" | "critical"; loading?: boolean;
}) {
  const tones = {
    default: "bg-secondary text-primary",
    success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-100",
    warn: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100",
    critical: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-100",
  };
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <div className={cn("grid h-8 w-8 place-items-center rounded-lg", tones[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {loading ? (
        <div className="mt-4 h-6 w-20 animate-pulse rounded bg-muted" />
      ) : (
        <div className="mt-3 font-display text-2xl font-semibold">{value}</div>
      )}
      {loading ? (
        <div className="mt-2 h-3 w-24 animate-pulse rounded bg-muted" />
      ) : (
        sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
      )}
    </div>
  );
}

const SEVERITY_STYLES: Record<string, string> = {
  info: "border-l-primary bg-primary/5",
  positive: "border-l-emerald-500 bg-emerald-500/5",
  warning: "border-l-amber-500 bg-amber-500/5",
  critical: "border-l-red-500 bg-red-500/5",
};

function DashboardPage() {
  const { data: me } = useMe();
  const fetchDash = useServerFn(getExecutiveDashboard);
  const genInsights = useServerFn(generateDailyInsights);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["exec-dashboard"],
    queryFn: () => fetchDash(),
    refetchInterval: 60_000,
  });

  const insightsMut = useMutation({
    mutationFn: () => genInsights({ data: {} as any }),
    onSuccess: (r) => {
      toast.success(`${r.count} insight(s) generated`);
      qc.invalidateQueries({ queryKey: ["exec-dashboard"] });
    },
    onError: (e: any) => toast.error(e.message ?? "Could not generate insights"),
  });

  const k = data?.kpis;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${me?.profile?.full_name?.split(" ")[0] ?? "there"}`}
        description="Executive overview of today's hotel performance."
        actions={
          <Button variant="outline" size="sm" onClick={() => qc.invalidateQueries({ queryKey: ["exec-dashboard"] })}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        }
      />

      {/* KPI grid */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={BedDouble} label="Occupancy" loading={isLoading}
          value={`${k?.occupancyPct ?? 0}%`}
          sub={`${k?.occupied ?? 0} / ${k?.totalRooms ?? 0} rooms`}
          tone={(k?.occupancyPct ?? 0) >= 75 ? "success" : (k?.occupancyPct ?? 0) < 40 ? "warn" : "default"}
        />
        <Kpi icon={Wallet} label="Today's revenue" loading={isLoading}
          value={inr(k?.todayRevenue ?? 0)}
          sub={`Month: ${inr(k?.monthRevenue ?? 0)}`} tone="success"
        />
        <Kpi icon={CalendarCheck} label="Check-ins today" loading={isLoading} value={k?.checkinsToday ?? 0} />
        <Kpi icon={CalendarX} label="Check-outs today" loading={isLoading} value={k?.checkoutsToday ?? 0} />
        <Kpi icon={BedDouble} label="Available rooms" loading={isLoading} value={k?.availableRooms ?? 0} />
        <Kpi icon={Brush} label="Cleaning in progress" loading={isLoading} value={k?.cleaningRooms ?? 0} tone={((k?.cleaningRooms ?? 0) + (k?.pendingHousekeeping ?? 0)) > 0 ? "warn" : "default"} />
        <Kpi icon={Wrench} label="Maintenance alerts" loading={isLoading} value={k?.maintenanceRooms ?? 0} tone={(k?.maintenanceRooms ?? 0) > 0 ? "critical" : "default"} />
        <Kpi icon={UtensilsCrossed} label="Restaurant sales" loading={isLoading} value={inr(k?.restaurantSales ?? 0)} />
      </div>

      {/* Revenue chart */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Revenue — last 30 days</h2>
              <p className="text-xs text-muted-foreground">Daily completed payments</p>
            </div>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={data?.revenue30d ?? []}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} fontSize={11} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} fontSize={11} />
                <Tooltip
                  formatter={(v: number) => inr(v)}
                  labelFormatter={(l) => `Date: ${l}`}
                  contentStyle={{ borderRadius: 8, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="amount" stroke="hsl(var(--primary))" fill="url(#revGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights */}
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">AI Insights</h2>
            </div>
            <Button size="sm" variant="outline" onClick={() => insightsMut.mutate()} disabled={insightsMut.isPending}>
              {insightsMut.isPending ? "Generating…" : "Generate"}
            </Button>
          </div>
          <div className="space-y-3">
            {(data?.insights ?? []).length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No insights yet today. Click <b>Generate</b> to have the AI Manager review your operations.
              </p>
            )}
            {(data?.insights ?? []).map((i: any) => (
              <div key={i.id} className={cn("rounded-lg border-l-4 border-y border-r p-3", SEVERITY_STYLES[i.severity] ?? SEVERITY_STYLES.info)}>
                <div className="text-sm font-semibold">{i.title}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{i.body}</div>
                <div className="mt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/70">{i.category}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <CityEventsWidget />

      {/* Alerts + activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="font-display text-lg font-semibold">Maintenance alerts</h2>
          </div>
          {(data?.maintenanceAlerts ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">All clear.</p>
          ) : (
            <div className="space-y-2">
              {(data?.maintenanceAlerts ?? []).map((m: any) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div>
                    <div className="font-medium">{m.title}</div>
                    <div className="text-xs text-muted-foreground">{m.priority} · {m.status}</div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold">Recent activity</h2>
          <div className="mt-3 divide-y">
            {(data?.recentActivity ?? []).length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">No activity yet.</p>
            )}
            {(data?.recentActivity ?? []).map((a: any) => (
              <div key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <div className="font-medium">{a.action}</div>
                  <div className="text-xs text-muted-foreground">{a.entity_type}</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
