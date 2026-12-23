import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getRevenueForecastingData } from "@/lib/revenue-command.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, TrendingUp, CalendarDays } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard/revenue/forecasting")({
  head: () => ({
    meta: [
      { title: "Demand & Occupancy Forecasting — AI Hotel OS" },
      { name: "description", content: "7-90 day forward-looking demand, occupancy predictions, and statistical uncertainty bands." },
    ],
  }),
  component: RevenueForecastingPage,
});

function RevenueForecastingPage() {
  const getForecast = useServerFn(getRevenueForecastingData);
  const { data: forecast } = useQuery({
    queryKey: ["revenue-command-forecast-page"],
    queryFn: () => getForecast({ data: { horizonDays: 30 } }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/dashboard/revenue">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to Revenue Command Center
          </Button>
        </Link>
      </div>

      <PageHeader
        title="Demand & Occupancy Forecasting"
        description="Forward-looking time-series projections with confidence bands, booking velocity, and backtested error accuracy."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Model Engine</div>
          <div className="text-base font-semibold">{forecast?.modelVersion}</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Backtest Accuracy (MAE)</div>
          <div className="text-base font-semibold text-emerald-600">±{forecast?.backtestMaePct}% error</div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-xs text-muted-foreground">Model Status</div>
          <Badge variant="secondary" className="mt-1 bg-emerald-500/15 text-emerald-600">
            {forecast?.status}
          </Badge>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4">
          <h3 className="font-semibold text-sm">30-Day Forward Forecast vs On-the-Books Pace</h3>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-600" /> Predicted Occupancy</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600" /> On-the-Books (Committed)</span>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={forecast?.dailyForecasts ?? []}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: any) => `${v}%`} />
            <Line type="monotone" dataKey="predictedOccupancyPct" stroke="#2563eb" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="onTheBooksOccupancyPct" stroke="#10b981" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
