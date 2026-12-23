import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { runRevenueSimulation } from "@/lib/revenue-command.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Calculator, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/revenue/simulator")({
  head: () => ({
    meta: [
      { title: "Dynamic Pricing Simulator — AI Hotel OS" },
      { name: "description", content: "What-if price simulation, commission sensitivity, and net margin impact." },
    ],
  }),
  component: PricingSimulatorPage,
});

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function PricingSimulatorPage() {
  const runSim = useServerFn(runRevenueSimulation);
  const [candidateRate, setCandidateRate] = useState(5800);
  const [occupancyPct, setOccupancyPct] = useState(75);

  const { data: simResult } = useQuery({
    queryKey: ["revenue-simulator-page", candidateRate, occupancyPct],
    queryFn: () =>
      runSim({
        data: {
          currentRate: 5000,
          candidateRate,
          assumedOccupancyPct: occupancyPct,
          commissionRatePct: 15,
        },
      }),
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
        title="Dynamic Pricing Simulator"
        description="Model revenue scenarios against OTA commission rates, demand elasticity, and price floor/ceiling boundaries."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
          <h3 className="font-semibold text-sm">Simulation Inputs</h3>
          <div>
            <Label className="text-xs">Base / Current Rate (₹)</Label>
            <Input disabled value="₹5,000" className="mt-1 bg-muted/30" />
          </div>
          <div>
            <Label className="text-xs">Candidate Rate (₹)</Label>
            <Input
              type="number"
              value={candidateRate}
              onChange={(e) => setCandidateRate(Number(e.target.value))}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Assumed Occupancy (%): {occupancyPct}%</Label>
            <input
              type="range"
              min="10"
              max="100"
              value={occupancyPct}
              onChange={(e) => setOccupancyPct(Number(e.target.value))}
              className="w-full mt-2"
            />
          </div>

          {simResult && (
            <div className="rounded-lg bg-muted/40 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Projected Gross:</span>
                <span className="font-semibold">{inr(simResult.projectedGrossRevenue)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Commission Deductions:</span>
                <span className="text-destructive">-{inr(simResult.projectedCommissionPaid)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 font-bold text-sm">
                <span>Net Contribution:</span>
                <span className="text-emerald-600">{inr(simResult.projectedNetContribution)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Margin Delta:</span>
                <span className={simResult.netMarginDelta >= 0 ? "text-emerald-600 font-semibold" : "text-destructive"}>
                  {simResult.netMarginDelta >= 0 ? "+" : ""}{inr(simResult.netMarginDelta)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-sm">
          <h3 className="font-semibold text-sm pb-3">Elasticity Sensitivity Matrix</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Price Offset</TableHead>
                <TableHead>Simulated Rate</TableHead>
                <TableHead>Expected Sold</TableHead>
                <TableHead>Gross Revenue</TableHead>
                <TableHead className="text-right">Net Contribution</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(simResult?.sensitivity ?? []).map((s) => (
                <TableRow key={s.rateOffsetPct} className={s.rateOffsetPct === 0 ? "bg-muted/40 font-semibold" : ""}>
                  <TableCell>{s.rateOffsetPct > 0 ? `+${s.rateOffsetPct}%` : `${s.rateOffsetPct}%`}</TableCell>
                  <TableCell>{inr(s.simulatedRate)}</TableCell>
                  <TableCell>{s.expectedRoomsSold} rooms</TableCell>
                  <TableCell>{inr(s.projectedGross)}</TableCell>
                  <TableCell className="text-right text-emerald-600 font-semibold">{inr(s.projectedNetContribution)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
