import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getDashboardStats } from "@/lib/hotel.functions";
import { PageHeader } from "@/components/page-header";
import { useMe } from "@/components/app-shell";
import { Users, BedDouble, UserRound, CalendarDays } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: number | string }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-secondary text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 font-display text-3xl font-semibold">{value}</div>
    </div>
  );
}

function DashboardPage() {
  const { data: me } = useMe();
  const fetch = useServerFn(getDashboardStats);
  const { data } = useQuery({ queryKey: ["dashboard"], queryFn: () => fetch() });

  return (
    <div>
      <PageHeader
        title={`Welcome, ${me?.profile?.full_name?.split(" ")[0] ?? "there"}`}
        description="Here's what's happening at your hotel today."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Staff members" value={data?.staffCount ?? "—"} />
        <StatCard icon={BedDouble} label="Rooms" value={data?.roomsCount ?? "—"} />
        <StatCard icon={UserRound} label="Guests" value={data?.guestsCount ?? "—"} />
        <StatCard icon={CalendarDays} label="Today's reservations" value={data?.todayReservations ?? "—"} />
      </div>

      <div className="mt-8 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold">Recent activity</h2>
        <p className="text-sm text-muted-foreground">Latest audit events from your team.</p>
        <div className="mt-4 divide-y">
          {(data?.recentAudit ?? []).length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No activity yet.</p>
          )}
          {(data?.recentAudit ?? []).map((a: any) => (
            <div key={a.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-medium">{a.action}</div>
                <div className="text-xs text-muted-foreground">{a.entity_type}{a.entity_id ? ` · ${a.entity_id.slice(0, 8)}` : ""}</div>
              </div>
              <div className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
