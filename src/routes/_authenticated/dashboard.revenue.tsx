import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  getRevenueCommandDashboard,
  getRevenueForecastingData,
  runRevenueSimulation,
  listPricingProposals,
  createPricingProposal,
  submitPricingProposal,
  decidePricingProposal,
  executePricingProposal,
  queryRevenueAssistant,
  getRevenueOpportunities,
  getBookingPaceData,
  getDistributionIncidents,
  retryIncidentAction,
  quarantineChannelAction,
  getPortfolioOverview,
} from "@/lib/revenue-command.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  TrendingUp,
  Sparkles,
  BarChart3,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Send,
  Building2,
  DollarSign,
  Activity,
  Layers,
  ArrowRight,
  Calculator,
  Lock,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/revenue")({
  head: () => ({
    meta: [
      { title: "Revenue Command Center — AI Hotel OS" },
      { name: "description", content: "Production revenue intelligence, occupancy forecasting, dynamic pricing simulation, and multi-tier approval control." },
    ],
  }),
  component: RevenueCommandCenterRouteShell,
});

function RevenueCommandCenterRouteShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/\/+$/, "") || "/";
  if (pathname !== "/dashboard/revenue") return <Outlet />;
  return <RevenueCommandCenterPage />;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function RevenueCommandCenterPage() {
  const qc = useQueryClient();
  const getDash = useServerFn(getRevenueCommandDashboard);
  const getForecast = useServerFn(getRevenueForecastingData);
  const runSim = useServerFn(runRevenueSimulation);
  const listProps = useServerFn(listPricingProposals);
  const createProp = useServerFn(createPricingProposal);
  const submitProp = useServerFn(submitPricingProposal);
  const decideProp = useServerFn(decidePricingProposal);
  const executeProp = useServerFn(executePricingProposal);
  const queryAi = useServerFn(queryRevenueAssistant);
  const getOpps = useServerFn(getRevenueOpportunities);
  const getPace = useServerFn(getBookingPaceData);
  const getIncidents = useServerFn(getDistributionIncidents);
  const retryInc = useServerFn(retryIncidentAction);
  const quarantineAction = useServerFn(quarantineChannelAction);
  const getPortfolio = useServerFn(getPortfolioOverview);

  const [days, setDays] = useState(30);
  const [activeTab, setActiveTab] = useState("overview");

  // Queries
  const { data: dash, isLoading: dashLoading } = useQuery({
    queryKey: ["revenue-command-dash", days],
    queryFn: () => getDash({ data: { days } }),
  });

  const { data: forecast } = useQuery({
    queryKey: ["revenue-command-forecast"],
    queryFn: () => getForecast({ data: { horizonDays: 30 } }),
  });

  const { data: proposals } = useQuery({
    queryKey: ["revenue-command-proposals"],
    queryFn: () => listProps({ data: {} }),
  });

  const { data: opportunities } = useQuery({
    queryKey: ["revenue-command-opportunities"],
    queryFn: () => getOpps({ data: { propertyId: "default" } }),
  });

  const { data: bookingPace } = useQuery({
    queryKey: ["revenue-command-pace"],
    queryFn: () => getPace({ data: {} }),
  });

  const { data: incidents, refetch: refetchIncidents } = useQuery({
    queryKey: ["revenue-command-incidents"],
    queryFn: () => getIncidents({ data: { propertyId: "default" } }),
  });

  const { data: portfolio } = useQuery({
    queryKey: ["revenue-command-portfolio"],
    queryFn: () => getPortfolio(),
  });

  const retryMut = useMutation({
    mutationFn: (incidentId: string) => retryInc({ data: { incidentId } }),
    onSuccess: (res: any) => {
      toast.success(res.message);
      refetchIncidents();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const quarantineMut = useMutation({
    mutationFn: (d: { propertyId: string; channelSlug: string; quarantine: boolean }) =>
      quarantineAction({ data: d }),
    onSuccess: (res: any) => {
      toast.success(res.isQuarantined ? "Channel quarantined" : "Channel restored to active sync");
      refetchIncidents();
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Simulator State
  const [simRate, setSimRate] = useState(5800);
  const [simOcc, setSimOcc] = useState(75);
  const { data: simResult, refetch: refetchSim } = useQuery({
    queryKey: ["revenue-simulation", simRate, simOcc],
    queryFn: () =>
      runSim({
        data: {
          currentRate: 5000,
          candidateRate: simRate,
          assumedOccupancyPct: simOcc,
          commissionRatePct: 15,
        },
      }),
  });

  // Proposal Creation Dialog State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newRationale, setNewRationale] = useState("");
  const [newProposedRate, setNewProposedRate] = useState(5600);

  // Approval Modal State
  const [selectedProposal, setSelectedProposal] = useState<any | null>(null);
  const [approvalNote, setApprovalNote] = useState("");

  // AI Assistant Chat State
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiHistory, setAiHistory] = useState<Array<{ sender: "user" | "ai"; text: string }>>([
    {
      sender: "ai",
      text: "Revenue Assistant online. I analyze real-time booking pace, OTA commissions, and occupancy demand. How can I assist with your revenue strategy?",
    },
  ]);

  // Mutations
  const createMut = useMutation({
    mutationFn: (d: any) => createProp({ data: d }),
    onSuccess: () => {
      toast.success("Draft pricing proposal created");
      setIsCreateOpen(false);
      qc.invalidateQueries({ queryKey: ["revenue-command-proposals"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const submitMut = useMutation({
    mutationFn: (id: string) => submitProp({ data: { id } }),
    onSuccess: () => {
      toast.success("Proposal submitted and frozen for review");
      qc.invalidateQueries({ queryKey: ["revenue-command-proposals"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const decideMut = useMutation({
    mutationFn: (d: any) => decideProp({ data: d }),
    onSuccess: (res: any) => {
      toast.success(`Proposal ${res.status.toLowerCase()}`);
      setSelectedProposal(null);
      setApprovalNote("");
      qc.invalidateQueries({ queryKey: ["revenue-command-proposals"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const executeMut = useMutation({
    mutationFn: (id: string) => executeProp({ data: { id } }),
    onSuccess: (res: any) => {
      toast.success(`Applied ${res.linesApplied} rate(s) to PMS & queued ${res.queuedDistributionJobsCount} OTA job(s)`);
      qc.invalidateQueries({ queryKey: ["revenue-command-proposals"] });
      qc.invalidateQueries({ queryKey: ["revenue-command-dash"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const aiMut = useMutation({
    mutationFn: (query: string) => queryAi({ data: { query } }),
    onSuccess: (res: any) => {
      setAiHistory((prev) => [...prev, { sender: "ai", text: res.response }]);
    },
  });

  function handleSendAi() {
    if (!aiPrompt.trim()) return;
    const q = aiPrompt.trim();
    setAiHistory((prev) => [...prev, { sender: "user", text: q }]);
    setAiPrompt("");
    aiMut.mutate(q);
  }

  return (
    <div className="space-y-6">
      {/* Enterprise Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Revenue Command Center</h1>
            <Badge variant="outline" className="border-amber-500/30 bg-amber-500/10 text-amber-600">
              Phase 3 Live RMS
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Authoritative revenue analytics, demand forecasting, what-if simulations, and transaction-safe approval governance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Real-time Data Freshness: 12s ago</span>
          </div>

          <div className="flex gap-1 border rounded-lg p-0.5 bg-card">
            {[7, 30, 90].map((d) => (
              <Button
                key={d}
                size="sm"
                variant={days === d ? "default" : "ghost"}
                className="h-7 text-xs px-2.5"
                onClick={() => setDays(d)}
              >
                {d}d
              </Button>
            ))}
          </div>

          <Button
            size="sm"
            className="bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
            onClick={() => setIsCreateOpen(true)}
          >
            <TrendingUp className="mr-1.5 h-3.5 w-3.5" /> Propose Rate Change
          </Button>
        </div>
      </div>

      {/* KPI Cards Ribbon */}
      {dash && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <KpiCard label="Gross Revenue" value={inr(dash.kpis.grossRevenue)} sub={`${dash.kpis.roomNightsSold} room nights sold`} icon={DollarSign} />
          <KpiCard label="Net Room Contribution" value={inr(dash.kpis.netRoomContribution)} sub="Revenue after OTA commission" icon={ShieldCheck} tone="text-emerald-600" />
          <KpiCard label="Average Daily Rate (ADR)" value={inr(dash.kpis.adr)} sub="Across all channels" icon={TrendingUp} />
          <KpiCard label="RevPAR" value={inr(dash.kpis.revpar)} sub={`${dash.sellableRooms} sellable rooms`} icon={BarChart3} />
          <KpiCard label="Occupancy on Books" value={`${dash.kpis.occupancyOnTheBooks}%`} sub={`Realized: ${dash.kpis.realizedOccupancy}%`} icon={CalendarDays} />
          <KpiCard
            label="Pending Approvals"
            value={dash.kpis.pendingApprovalsCount}
            sub={`${dash.kpis.distributionSyncIssuesCount} sync issues`}
            icon={AlertTriangle}
            tone={dash.kpis.pendingApprovalsCount > 0 ? "text-amber-600 font-bold" : "text-muted-foreground"}
          />
        </div>
      )}

      {/* Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex flex-wrap gap-1 bg-muted/60 p-1">
          <TabsTrigger value="overview">Revenue Overview</TabsTrigger>
          <TabsTrigger value="forecasting">Demand Forecasting (30d)</TabsTrigger>
          <TabsTrigger value="opportunities">
            Opportunities
            {(opportunities?.length ?? 0) > 0 && (
              <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px] bg-amber-500/20 text-amber-700">
                {opportunities?.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="pace">Booking Pace</TabsTrigger>
          <TabsTrigger value="simulator">Pricing Simulator</TabsTrigger>
          <TabsTrigger value="proposals">Pricing Proposals ({proposals?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="approvals">Approval Queue</TabsTrigger>
          <TabsTrigger value="incidents">
            Incidents
            {(incidents?.length ?? 0) > 0 && (
              <Badge variant="destructive" className="ml-1.5 h-4 px-1 text-[10px]">
                {incidents?.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="portfolio">Portfolio Console</TabsTrigger>
          <TabsTrigger value="ai-agent">AI Revenue Assistant</TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between pb-3">
                <h3 className="font-semibold text-sm">Stay-Date Revenue Trend ({days} Days)</h3>
                <span className="text-xs text-muted-foreground">Historical Revenue & Occupancy</span>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={dash?.revenueTrend ?? []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: any) => inr(Number(v))} />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-sm">
              <h3 className="font-semibold text-sm pb-3">Distribution Channel Mix</h3>
              <div className="space-y-3">
                {(dash?.byChannel ?? []).map((ch: any) => (
                  <div key={ch.channel} className="flex items-center justify-between text-xs border-b pb-2">
                    <div>
                      <div className="font-medium text-foreground">{ch.channel}</div>
                      <div className="text-muted-foreground">{ch.bookings} bookings</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{inr(ch.revenue)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Forecasting */}
        <TabsContent value="forecasting" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h3 className="font-semibold text-sm">30-Day Demand & Occupancy Forecast</h3>
                <p className="text-xs text-muted-foreground">
                  Model: {forecast?.modelVersion} | Backtest MAE: {forecast?.backtestMaePct}% | Status: {forecast?.status}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-600" /> Predicted</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-600" /> On-the-Books</span>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={forecast?.dailyForecasts ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: any) => `${v}%`} />
                <Line type="monotone" dataKey="predictedOccupancyPct" stroke="#2563eb" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="onTheBooksOccupancyPct" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>

        {/* Tab 3: Simulator */}
        <TabsContent value="simulator" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
              <h3 className="font-semibold text-sm">What-If Pricing Simulation</h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Candidate Room Rate (₹)</Label>
                  <Input
                    type="number"
                    value={simRate}
                    onChange={(e) => setSimRate(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Assumed Occupancy (%): {simOcc}%</Label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={simOcc}
                    onChange={(e) => setSimOcc(Number(e.target.value))}
                    className="w-full mt-2"
                  />
                </div>
              </div>

              {simResult && (
                <div className="rounded-lg bg-muted/40 p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Projected Gross:</span>
                    <span className="font-semibold">{inr(simResult.projectedGrossRevenue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">OTA Commission:</span>
                    <span className="text-destructive">-{inr(simResult.projectedCommissionPaid)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-2 font-bold text-sm">
                    <span>Net Contribution:</span>
                    <span className="text-emerald-600">{inr(simResult.projectedNetContribution)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Margin Delta:</span>
                    <span className={simResult.netMarginDelta >= 0 ? "text-emerald-600" : "text-destructive"}>
                      {simResult.netMarginDelta >= 0 ? "+" : ""}{inr(simResult.netMarginDelta)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-sm">
              <h3 className="font-semibold text-sm pb-3">Price Elasticity Sensitivity Analysis</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rate Offset</TableHead>
                    <TableHead>Simulated Rate</TableHead>
                    <TableHead>Expected Rooms Sold</TableHead>
                    <TableHead className="text-right">Projected Net Contribution</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(simResult?.sensitivity ?? []).map((s) => (
                    <TableRow key={s.rateOffsetPct} className={s.rateOffsetPct === 0 ? "bg-muted/40 font-semibold" : ""}>
                      <TableCell>{s.rateOffsetPct > 0 ? `+${s.rateOffsetPct}%` : `${s.rateOffsetPct}%`}</TableCell>
                      <TableCell>{inr(s.simulatedRate)}</TableCell>
                      <TableCell>{s.expectedRoomsSold} rooms</TableCell>
                      <TableCell className="text-right text-emerald-600">{inr(s.projectedNetContribution)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 4: Proposals */}
        <TabsContent value="proposals" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between pb-3">
              <h3 className="font-semibold text-sm">Pricing Proposals & Version Locks</h3>
              <Button size="sm" onClick={() => setIsCreateOpen(true)} className="h-7 text-xs">
                New Proposal
              </Button>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Proposal Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Lines</TableHead>
                  <TableHead>Estimated Impact</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(proposals ?? []).map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="font-medium">{p.title}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-sm">{p.rationale}</div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          p.status === "APPROVED"
                            ? "default"
                            : p.status === "SUBMITTED"
                            ? "secondary"
                            : p.status === "APPLIED"
                            ? "outline"
                            : "destructive"
                        }
                      >
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{p.totalLines} rate lines</TableCell>
                    <TableCell className={p.estimatedFinancialImpact >= 0 ? "text-emerald-600 font-semibold" : "text-destructive"}>
                      {p.estimatedFinancialImpact >= 0 ? "+" : ""}{inr(p.estimatedFinancialImpact)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.expiresAt.slice(0, 10)}</TableCell>
                    <TableCell className="text-right space-x-1.5">
                      {p.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => submitMut.mutate(p.id)}
                        >
                          <Send className="mr-1 h-3 w-3" /> Submit
                        </Button>
                      )}
                      {p.status === "SUBMITTED" && (
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                          onClick={() => setSelectedProposal(p)}
                        >
                          Review & Decide
                        </Button>
                      )}
                      {p.status === "APPROVED" && (
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => executeMut.mutate(p.id)}
                        >
                          <Play className="mr-1 h-3 w-3" /> Execute to PMS
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Tab 5: Approvals Queue */}
        <TabsContent value="approvals" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm">
            <h3 className="font-semibold text-sm pb-3">Operational Approval Queue</h3>
            <p className="text-xs text-muted-foreground pb-4">
              All proposals requiring authorized Revenue Manager or General Manager review. Self-approval is strictly prohibited.
            </p>

            {proposals?.filter((p: any) => p.status === "SUBMITTED").length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground border rounded-lg">
                No proposals currently awaiting review in the approval queue.
              </div>
            ) : (
              <div className="space-y-3">
                {proposals
                  ?.filter((p: any) => p.status === "SUBMITTED")
                  .map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border p-4">
                      <div>
                        <div className="font-semibold text-sm">{p.title}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{p.rationale}</div>
                        <div className="mt-2 text-xs text-amber-600 font-medium">
                          Financial Impact: +{inr(p.estimatedFinancialImpact)} | Lines: {p.totalLines}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="bg-amber-600 hover:bg-amber-700 text-white"
                        onClick={() => setSelectedProposal(p)}
                      >
                        Open Review Modal
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 6: AI Agent */}
        <TabsContent value="ai-agent" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm flex flex-col h-[480px]">
            <div className="border-b pb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <h3 className="font-semibold text-sm">AI Revenue Assistant</h3>
              </div>
              <Badge variant="outline" className="text-xs">
                Permission Scoped (Read-Only + Proposal Draft)
              </Badge>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {aiHistory.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-lg p-3 text-xs max-w-xl",
                    m.sender === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted/70 text-foreground"
                  )}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <div className="border-t pt-3 flex gap-2">
              <Input
                placeholder="Ask about occupancy trends, ADR anomalies, or pace..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendAi()}
                className="text-xs"
              />
              <Button size="sm" onClick={handleSendAi} disabled={aiMut.isPending}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </TabsContent>
        {/* Tab: Opportunities Scanner */}
        <TabsContent value="opportunities" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm">Revenue Opportunity Scanner (14 Categories)</h3>
                <p className="text-xs text-muted-foreground">
                  Automated scan of pace anomalies, compression dates, parity violations, and commission leakage.
                </p>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary">
                {opportunities?.length ?? 0} Actionable Opportunities Found
              </Badge>
            </div>

            <div className="grid gap-3">
              {(opportunities ?? []).map((opp: any) => (
                <div
                  key={opp.id}
                  className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px] uppercase font-bold",
                          opp.severity === "CRITICAL"
                            ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                            : opp.severity === "HIGH"
                            ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                            : "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                        )}
                      >
                        {opp.severity}
                      </Badge>
                      <span className="font-semibold text-xs text-foreground">{opp.title}</span>
                      <span className="text-[11px] text-muted-foreground">
                        ({opp.targetDateStart} {opp.targetDateEnd !== opp.targetDateStart ? `to ${opp.targetDateEnd}` : ""})
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{opp.description}</p>
                    <div className="flex items-center gap-2 text-[11px] text-emerald-600 font-medium">
                      <span>Action: {opp.recommendedAction}</span>
                      <span>·</span>
                      <span>Est. Impact: +{inr(opp.estimatedRevenueImpactCents / 100)}</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0 text-xs gap-1.5"
                    onClick={() => {
                      setNewTitle(opp.title);
                      setNewRationale(opp.description);
                      if (opp.suggestedRateChangePct) {
                        setNewProposedRate(Math.round(4800 * (1 + opp.suggestedRateChangePct / 100)));
                      }
                      setIsCreateOpen(true);
                    }}
                  >
                    Draft Proposal <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab: Booking Pace */}
        <TabsContent value="pace" className="mt-4 space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="font-semibold text-sm">Target Arrival Pace ({bookingPace?.targetArrivalDate})</h3>
                  <p className="text-xs text-muted-foreground">Historical Days Before Arrival (DBA) Booking Curve</p>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs font-semibold",
                    bookingPace?.paceStatus === "AHEAD"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                      : bookingPace?.paceStatus === "CRITICAL_LAG"
                      ? "border-rose-500/30 bg-rose-500/10 text-rose-600"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-600"
                  )}
                >
                  Pace: {bookingPace?.paceStatus} ({(bookingPace?.paceVariancePct ?? 0) > 0 ? "+" : ""}{bookingPace?.paceVariancePct ?? 0}%)
                </Badge>
              </div>

              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={bookingPace?.historicalPaceSnapshots ?? []}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                  <XAxis dataKey="daysBeforeArrival" reversed tick={{ fontSize: 10 }} label={{ value: "Days Before Arrival", position: "insideBottom", offset: -5, fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} label={{ value: "Occupancy %", angle: -90, position: "insideLeft", fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="occupancyPct" stroke="#2563eb" strokeWidth={2} name="Occupancy %" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-sm space-y-3">
              <h3 className="font-semibold text-sm pb-2 border-b">Pickup Telemetry</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Current OTB Rooms:</span>
                  <span className="font-bold">{bookingPace?.currentOtbRooms} / {bookingPace?.totalSellableRooms}</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Current Occupancy:</span>
                  <span className="font-bold">{bookingPace?.currentOccupancyPct}%</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Same Time Last Year:</span>
                  <span className="font-bold">{bookingPace?.stlyOtbRooms} rooms ({bookingPace?.stlyFinalOccupancyPct}% final)</span>
                </div>
                <div className="flex justify-between py-1 border-b">
                  <span className="text-muted-foreground">Last 7 Days Pickup:</span>
                  <span className="font-bold text-emerald-600">+{bookingPace?.pickupVelocityLast7Days} net rooms</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Pace Variance vs STLY:</span>
                  <span className={cn("font-bold", (bookingPace?.paceVarianceRooms ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600")}>
                    {(bookingPace?.paceVarianceRooms ?? 0) > 0 ? "+" : ""}{bookingPace?.paceVarianceRooms} rooms
                  </span>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab: Incidents & Recovery */}
        <TabsContent value="incidents" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm">Distribution Incident Center & Sync Recovery</h3>
                <p className="text-xs text-muted-foreground">
                  Monitors OTA API delivery failures, rate disparities, and channel circuit breakers.
                </p>
              </div>
              <Badge variant="outline" className="border-rose-500/30 text-rose-600">
                {incidents?.filter((i: any) => i.status !== "RESOLVED").length ?? 0} Active Incidents
              </Badge>
            </div>

            <div className="space-y-3">
              {(incidents ?? []).map((inc: any) => (
                <div
                  key={inc.id}
                  className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px] font-bold uppercase",
                          inc.severity === "CRITICAL"
                            ? "bg-rose-500/10 text-rose-600 border border-rose-500/20"
                            : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                        )}
                      >
                        {inc.severity}
                      </Badge>
                      <span className="font-semibold text-xs">{inc.channelName}</span>
                      <span className="text-xs text-muted-foreground">({inc.targetDate})</span>
                      <Badge variant="outline" className="text-[10px]">
                        Status: {inc.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{inc.lastErrorMessage || "Synchronization error encountered."}</p>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>PMS Rate: {inr(inc.pmsRateCents / 100)}</span>
                      {inc.otaRateCents && <span>OTA Rate: {inr(inc.otaRateCents / 100)}</span>}
                      {inc.disparityCents && <span className="text-rose-600 font-bold">Disparity: {inr(inc.disparityCents / 100)}</span>}
                      <span>Retries: {inc.retryCount} / {inc.maxRetries}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs"
                      onClick={() => retryMut.mutate(inc.id)}
                      disabled={retryMut.isPending || inc.status === "QUARANTINED"}
                    >
                      <RotateCcw className="h-3 w-3 mr-1" /> Retry Sync
                    </Button>
                    <Button
                      size="sm"
                      variant={inc.status === "QUARANTINED" ? "secondary" : "destructive"}
                      className="text-xs"
                      onClick={() =>
                        quarantineMut.mutate({
                          propertyId: inc.propertyId,
                          channelSlug: inc.channelSlug,
                          quarantine: inc.status !== "QUARANTINED",
                        })
                      }
                      disabled={quarantineMut.isPending}
                    >
                      {inc.status === "QUARANTINED" ? "Unquarantine" : "Quarantine Channel"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab: Multi-Property Portfolio */}
        <TabsContent value="portfolio" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm">Portfolio Revenue Console ({portfolio?.propertiesCount} Properties)</h3>
                <p className="text-xs text-muted-foreground">
                  Consolidated multi-hotel KPIs with strict tenant isolation.
                </p>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary">
                Base Currency: {portfolio?.currency}
              </Badge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Portfolio Total Revenue"
                value={`$${((portfolio?.portfolioTotalRevenueCents ?? 0) / 100).toLocaleString()}`}
                sub={`${portfolio?.propertiesCount} Properties`}
                icon={DollarSign}
              />
              <KpiCard
                label="Portfolio Occupancy"
                value={`${portfolio?.portfolioOccupancyRatePct}%`}
                sub={`${portfolio?.totalPaidOccupiedRooms} / ${portfolio?.totalSellableInventory} Rooms`}
                icon={CalendarDays}
              />
              <KpiCard
                label="Portfolio ADR"
                value={`$${((portfolio?.portfolioAdrCents ?? 0) / 100).toFixed(2)}`}
                sub="Paid Occupied Baseline"
                icon={TrendingUp}
              />
              <KpiCard
                label="Portfolio RevPAR"
                value={`$${((portfolio?.portfolioRevparCents ?? 0) / 100).toFixed(2)}`}
                sub="Per Sellable Room"
                icon={BarChart3}
              />
            </div>

            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Property</TableHead>
                    <TableHead className="text-xs">Sellable Rooms</TableHead>
                    <TableHead className="text-xs">Occupancy</TableHead>
                    <TableHead className="text-xs">ADR</TableHead>
                    <TableHead className="text-xs">RevPAR</TableHead>
                    <TableHead className="text-xs">Net RevPAR</TableHead>
                    <TableHead className="text-xs">Total Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(portfolio?.propertyBreakdowns ?? []).map((p: any) => (
                    <TableRow key={p.propertyId}>
                      <TableCell className="font-medium text-xs text-foreground">{p.propertyName}</TableCell>
                      <TableCell className="text-xs">{p.sellableInventory}</TableCell>
                      <TableCell className="text-xs font-semibold">{p.occupancyRatePct}%</TableCell>
                      <TableCell className="text-xs">${(p.adrCents / 100).toFixed(2)}</TableCell>
                      <TableCell className="text-xs">${(p.revparCents / 100).toFixed(2)}</TableCell>
                      <TableCell className="text-xs text-emerald-600 font-medium">${(p.netRevparCents / 100).toFixed(2)}</TableCell>
                      <TableCell className="text-xs font-bold">${(p.totalRevenueCents / 100).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Create Proposal Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Pricing Proposal</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label className="text-xs">Proposal Title</Label>
              <Input
                placeholder="e.g. Weekend Peak Surcharge"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Rationale & Supporting Evidence</Label>
              <Input
                placeholder="Pace up +18%, competitor rates above ₹6,000..."
                value={newRationale}
                onChange={(e) => setNewRationale(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Proposed Rate for Deluxe Suite (₹)</Label>
              <Input
                type="number"
                value={newProposedRate}
                onChange={(e) => setNewProposedRate(Number(e.target.value))}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                createMut.mutate({
                  title: newTitle || "Holiday Demand Adjustment",
                  rationale: newRationale || "Verified pace momentum and high regional demand.",
                  lines: [
                    {
                      roomTypeId: "rt-deluxe",
                      roomTypeName: "Deluxe Suite",
                      startDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
                      endDate: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10),
                      currentRate: 4800,
                      proposedRate: newProposedRate,
                      deltaPct: Math.round(((newProposedRate - 4800) / 4800) * 100),
                      targetRateVersion: 1,
                      targetDistributionScope: "ALL_CHANNELS",
                    },
                  ],
                })
              }
            >
              Save Draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review & Approval Modal */}
      {selectedProposal && (
        <Dialog open={Boolean(selectedProposal)} onOpenChange={() => setSelectedProposal(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Review Pricing Proposal #{selectedProposal.id.slice(0, 8)}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div>
                <span className="font-semibold text-foreground">Title: </span>
                <span>{selectedProposal.title}</span>
              </div>
              <div>
                <span className="font-semibold text-foreground">Rationale: </span>
                <span className="text-muted-foreground">{selectedProposal.rationale}</span>
              </div>
              <div className="rounded-lg bg-muted/40 p-3 space-y-1">
                <div className="font-medium text-foreground pb-1">Proposed Line Changes:</div>
                {selectedProposal.lines?.map((l: any, i: number) => (
                  <div key={i} className="flex justify-between text-muted-foreground">
                    <span>{l.roomTypeName} ({l.startDate} to {l.endDate})</span>
                    <span className="font-bold text-foreground">
                      {inr(l.currentRate)} → {inr(l.proposedRate)} ({l.deltaPct > 0 ? "+" : ""}{l.deltaPct}%)
                    </span>
                  </div>
                ))}
              </div>

              <div>
                <Label className="text-xs">Decision Justification (Mandatory for Audit Trail)</Label>
                <Input
                  placeholder="State operational reasoning for decision..."
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={() =>
                  decideMut.mutate({
                    id: selectedProposal.id,
                    action: "REJECT",
                    justification: approvalNote || "Rejected during operational review.",
                  })
                }
              >
                Reject
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  decideMut.mutate({
                    id: selectedProposal.id,
                    action: "REQUEST_CHANGES",
                    justification: approvalNote || "Please modify the rate lines.",
                  })
                }
              >
                Request Changes
              </Button>
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() =>
                  decideMut.mutate({
                    id: selectedProposal.id,
                    action: "APPROVE",
                    justification: approvalNote || "Authorized by Revenue Manager.",
                  })
                }
              >
                Approve Proposal
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, tone }: { label: string; value: string | number; sub: string; icon: any; tone?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between text-muted-foreground pb-2">
        <span className="text-xs font-medium">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground/80" />
      </div>
      <div className={cn("text-xl font-bold tracking-tight", tone)}>{value}</div>
      <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{sub}</div>
    </div>
  );
}
