import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMarketIntel } from "@/lib/market.functions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarHeart, ArrowRight } from "lucide-react";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const DEMAND_TONE: Record<string, string> = {
  extreme: "bg-red-500/10 text-red-600 border-red-500/30",
  high: "bg-amber-500/10 text-amber-700 border-amber-500/30",
  moderate: "bg-primary/10 text-primary border-primary/30",
  low: "bg-muted text-muted-foreground",
};

export function CityEventsWidget() {
  const fetchIntel = useServerFn(getMarketIntel);
  const { data, isLoading } = useQuery({
    queryKey: ["market-intel"],
    queryFn: () => fetchIntel(),
    staleTime: 300_000,
  });

  const upcoming = (data?.events ?? [])
    .filter((e: any) => e.status !== "dismissed" && e.daysOut >= -1)
    .sort((a: any, b: any) => b.impact_score - a.impact_score)
    .slice(0, 4);

  const totalUplift = upcoming.reduce((s: number, e: any) => s + Number(e.upliftPotential || 0), 0);

  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarHeart className="h-4 w-4 text-primary" />
          <div>
            <h2 className="font-display text-lg font-semibold">City events &amp; demand</h2>
            <p className="text-xs text-muted-foreground">
              {upcoming.length > 0
                ? `Up to ${inr(totalUplift)} extra revenue on the table`
                : "Market intelligence"}
            </p>
          </div>
        </div>
        <Button asChild size="sm" variant="outline">
          <Link to="/market">
            Market intel <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {isLoading && (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading city demand…</p>
      )}

      {!isLoading && upcoming.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No upcoming events tracked yet. Open <b>Market intel</b> and run a city scan to find
          demand peaks.
        </p>
      )}

      <div className="space-y-2.5">
        {upcoming.map((e: any) => (
          <Link
            key={e.id}
            to="/market"
            className="block rounded-lg border p-3 transition-colors hover:bg-accent/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{e.title}</div>
                <div className="text-xs text-muted-foreground">
                  {e.start_date}
                  {e.end_date !== e.start_date ? ` → ${e.end_date}` : ""} · in{" "}
                  {Math.max(0, e.daysOut)}d
                </div>
              </div>
              <Badge variant="outline" className={DEMAND_TONE[e.demand_level] ?? DEMAND_TONE.low}>
                {e.demand_level} · {e.impact_score}
              </Badge>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="text-muted-foreground">Occupancy</div>
                <div className="font-medium">{e.avgOccupancy}%</div>
              </div>
              <div>
                <div className="text-muted-foreground">Gap</div>
                <div className="font-medium">{e.marketGap}%</div>
              </div>
              <div>
                <div className="text-muted-foreground">Uplift</div>
                <div className="font-medium">{inr(e.upliftPotential)}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
