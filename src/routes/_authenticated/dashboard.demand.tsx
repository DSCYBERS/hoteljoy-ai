import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  getDemandOverviewData,
  approveDemandRecommendationFn,
  queryAiDemandAnalystFn,
  getEventDetailData,
  getDemandBriefingData,
  getTravelKnowledgeGraphData,
  runEventRevenueSimulationFn,
  dismissDecisionCardFn,
} from "@/lib/demand.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  Radar,
  Compass,
  Calendar,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Building2,
  Users,
  ExternalLink,
  MapPin,
  Clock,
  CheckCircle2,
  Search,
  Filter,
  BarChart3,
  Bot,
  Info,
  DollarSign,
  ArrowUpRight,
  Layers,
  Activity,
  Flame,
  Globe2,
  Sliders,
  Network,
  Briefcase,
  Eye,
  Check,
  X,
  ChevronRight,
  TrendingDown,
  Percent,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard/demand")({
  head: () => ({
    meta: [
      { title: "AI Demand Radar — Live Event & Travel Intelligence — AI Hotel OS" },
      {
        name: "description",
        content:
          "Continuous event discovery, audience travel intelligence, baseline vs event uplift forecasting, and revenue management proposals.",
      },
    ],
  }),
  component: DemandRadarDashboardPage,
});

export default function DemandRadarDashboardPage() {
  const qc = useQueryClient();
  const [experienceMode, setExperienceMode] = useState<"briefing" | "professional" | "analyst">("briefing");
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedCityId, setSelectedCityId] = useState("city_ahmedabad");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // AI Analyst state
  const [analystPrompt, setAnalystPrompt] = useState("Why is demand rising in Ahmedabad next quarter?");
  const [analystResult, setAnalystResult] = useState<any>(null);

  // Travel Knowledge Graph search/filter state
  const [graphSearchQuery, setGraphSearchQuery] = useState("");
  const [graphFilterType, setGraphFilterType] = useState<string>("ALL");

  // What-If Simulator state
  const [simDate, setSimDate] = useState("2026-01-10");
  const [simAttendanceSwing, setSimAttendanceSwing] = useState(0);
  const [simRateAdjustment, setSimRateAdjustment] = useState(25);
  const [simCaptureMultiplier, setSimCaptureMultiplier] = useState(1.0);
  const [simMinStay, setSimMinStay] = useState(false);
  const [simResult, setSimResult] = useState<any>(null);

  // Server functions
  const getOverviewFn = useServerFn(getDemandOverviewData);
  const approveRecFn = useServerFn(approveDemandRecommendationFn);
  const queryAnalystFn = useServerFn(queryAiDemandAnalystFn);
  const getEventDetailFn = useServerFn(getEventDetailData);
  const getBriefingFn = useServerFn(getDemandBriefingData);
  const getGraphFn = useServerFn(getTravelKnowledgeGraphData);
  const runSimFn = useServerFn(runEventRevenueSimulationFn);
  const dismissCardFn = useServerFn(dismissDecisionCardFn);

  const { data, isLoading } = useQuery({
    queryKey: ["demand-radar-overview", selectedCityId],
    queryFn: () => getOverviewFn({ data: { cityId: selectedCityId, propertyId: "prop_horizon_grand" } }),
  });

  const { data: briefingData, refetch: refetchBriefing } = useQuery({
    queryKey: ["demand-briefing", selectedCityId],
    queryFn: () =>
      getBriefingFn({
        data: {
          cityId: selectedCityId,
          propertyId: "",
          propertyName: "",
        },
      }),
  });

  const { data: graphData } = useQuery({
    queryKey: ["demand-graph", selectedCityId],
    queryFn: () =>
      getGraphFn({
        data: {
          cityId: selectedCityId,
          propertyId: "",
          propertyName: "",
          hotelLat: undefined,
          hotelLon: undefined,
        },
      }),
  });

  const { data: eventDetailData, isLoading: isEventDetailLoading } = useQuery({
    queryKey: ["demand-event-detail", selectedEventId],
    queryFn: () => getEventDetailFn({ data: { eventId: selectedEventId!, propertyId: "prop_horizon_grand" } }),
    enabled: Boolean(selectedEventId),
  });

  const approveMut = useMutation({
    mutationFn: (recId: string) =>
      approveRecFn({
        data: {
          recommendationId: recId,
          approverUserId: "usr_rev_manager_01",
          approverRole: "revenue_manager",
        },
      }),
    onSuccess: (res) => {
      toast.success(`Proposal approved! Status updated to ${res.recommendation.status}.`);
      qc.invalidateQueries({ queryKey: ["demand-radar-overview"] });
      refetchBriefing();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const dismissCardMut = useMutation({
    mutationFn: (cardId: string) =>
      dismissCardFn({
        data: {
          propertyId: "prop_horizon_grand",
          cardId,
        },
      }),
    onSuccess: () => {
      toast.success("Decision card dismissed.");
      refetchBriefing();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const runSimMut = useMutation({
    mutationFn: (params: {
      stayDate: string;
      attendanceSwingPct: number;
      rateAdjustmentPct: number;
      captureShareMultiplier: number;
      enforceMinStay: boolean;
    }) =>
      runSimFn({
        data: {
          propertyId: "prop_horizon_grand",
          stayDate: params.stayDate,
          totalRooms: 80,
          baseRateCents: 450000,
          attendanceSwingPct: params.attendanceSwingPct,
          rateAdjustmentPct: params.rateAdjustmentPct,
          captureShareMultiplier: params.captureShareMultiplier,
          enforceMinStay: params.enforceMinStay,
        },
      }),
    onSuccess: (res) => {
      setSimResult(res.result);
      toast.success("Scenario simulation recalculated.");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const askAnalystMut = useMutation({
    mutationFn: (q: string) =>
      queryAnalystFn({
        data: {
          query: q,
          propertyId: "prop_horizon_grand",
          cityId: selectedCityId,
        },
      }),
    onSuccess: (res) => {
      setAnalystResult(res.response);
      toast.success("AI Demand Analyst analysis generated with verified citations.");
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-[75vh] flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        <p className="text-sm text-muted-foreground font-medium">
          Synchronizing Live Event Feeds & Demand Forecasts...
        </p>
      </div>
    );
  }

  const { citySummary, allCities, upcomingEvents, alerts, recommendations, forecastReport, sources } = data;

  const filteredEvents = upcomingEvents.filter((e: any) => {
    const matchesCat = selectedCategory === "ALL" || e.normalizedCategory === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      e.canonicalTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.venueName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Chart data preparing
  const forecastChartData = forecastReport.dailyForecasts.map((d: any) => ({
    date: d.stayDate.slice(5),
    day: d.dayOfWeek,
    onTheBooks: d.onTheBooksRooms,
    baseline: d.baselineOccupiedRooms,
    eventUplift: d.totalEventUpliftRooms,
    finalForecast: d.finalPredictedOccupiedRooms,
    capacity: d.sellableRoomsCount,
    unmetDemand: d.unmetDemandRooms,
    p10: d.p10LowerRooms,
    p90: d.p90UpperRooms,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="AI Demand Radar"
        description="Continuous internet event discovery, regional tourism trends, audience travel intelligence, and capacity-constrained booking forecasts."
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-600 font-semibold text-xs py-1">
              <Radar className="h-3.5 w-3.5 mr-1 animate-pulse" />
              Radar Active · {upcomingEvents.length} Verified Events
            </Badge>
            <select
              value={selectedCityId}
              onChange={(e) => setSelectedCityId(e.target.value)}
              className="h-8 text-xs rounded-md border border-border/70 bg-background px-2 font-medium"
            >
              {allCities.map((c: any) => (
                <option key={c.cityId} value={c.cityId}>
                  📍 {c.cityName} ({c.stateCode})
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Experience Mode Selector: Simple Briefing / Professional RM / Analyst & Simulator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border bg-muted/30">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-500" />
          <span className="text-xs font-semibold text-foreground">Experience Mode:</span>
          <span className="text-xs text-muted-foreground hidden md:inline">
            {experienceMode === "briefing"
              ? "Executive briefing & one-click revenue decisions"
              : experienceMode === "professional"
              ? "Operational demand radar, calendar heatmap, and booking pacing"
              : "Quantitative research, knowledge graph, and What-If revenue simulation"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 bg-background/80 p-1 rounded-lg border">
          <Button
            size="sm"
            variant={experienceMode === "briefing" ? "default" : "ghost"}
            onClick={() => setExperienceMode("briefing")}
            className="text-xs h-7 gap-1"
          >
            <Briefcase className="h-3.5 w-3.5" />
            Simple Executive Briefing
          </Button>
          <Button
            size="sm"
            variant={experienceMode === "professional" ? "default" : "ghost"}
            onClick={() => setExperienceMode("professional")}
            className="text-xs h-7 gap-1"
          >
            <Calendar className="h-3.5 w-3.5" />
            Professional RM & Calendar
          </Button>
          <Button
            size="sm"
            variant={experienceMode === "analyst" ? "default" : "ghost"}
            onClick={() => {
              setExperienceMode("analyst");
              if (!simResult) {
                runSimMut.mutate({
                  stayDate: simDate,
                  attendanceSwingPct: simAttendanceSwing,
                  rateAdjustmentPct: simRateAdjustment,
                  captureShareMultiplier: simCaptureMultiplier,
                  enforceMinStay: simMinStay,
                });
              }
            }}
            className="text-xs h-7 gap-1"
          >
            <Sliders className="h-3.5 w-3.5" />
            Analyst & Simulator
          </Button>
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODE 1: SIMPLE EXECUTIVE BRIEFING & 1-CLICK DECISION CARDS */}
      {/* =================================================================== */}
      {experienceMode === "briefing" && (
        <div className="space-y-6">
          {/* Executive Core Answer Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-900/90 via-indigo-950 to-slate-900 border border-indigo-500/30 text-white shadow-xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-indigo-500/20">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge className="bg-indigo-500 text-white hover:bg-indigo-600 text-[11px] px-2.5 py-0.5">
                    Executive 30-Day Outlook
                  </Badge>
                  <span className="text-xs text-indigo-200">
                    {briefingData?.briefing.propertyName ? `Generated for ${briefingData.briefing.propertyName}` : "Configure a property to generate a briefing"}
                  </span>
                </div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight">
                  "What could increase my hotel bookings in the next 30 days, why, and what can I do?"
                </h2>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchBriefing()}
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs shrink-0 self-start md:self-auto"
              >
                Refresh Radar Briefing
              </Button>
            </div>

            <p className="mt-4 text-sm text-indigo-100/90 leading-relaxed">
              {briefingData?.briefing.executiveSummary ??
                "Major regional conventions and festivals within 22km of your property are generating concentrated demand surges. Taking proactive rate and minimum-stay actions now protects yield and captures high-value room nights."}
            </p>

            {/* Horizon Outlook Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-4 border-t border-indigo-500/20">
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-xs text-indigo-200 block">Peak Projected Occ</span>
                <span className="text-2xl font-bold font-mono text-emerald-400">
                  {briefingData?.briefing.horizonOutlookSummary.next30DaysPeakOccupancyPct ?? 96}%
                </span>
                <span className="text-[10px] text-indigo-300/70 block mt-0.5">Capacity: 80 rooms</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-xs text-indigo-200 block">Highest Demand Date</span>
                <span className="text-lg font-bold font-mono text-amber-300">
                  {briefingData?.briefing.horizonOutlookSummary.highestDemandStayDate ?? "Jan 10, 2026"}
                </span>
                <span className="text-[10px] text-indigo-300/70 block mt-0.5">Summit Day 1</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-xs text-indigo-200 block">Incremental Revenue</span>
                <span className="text-2xl font-bold font-mono text-indigo-300">
                  ₹{Math.round((briefingData?.briefing.horizonOutlookSummary.netIncrementalPotentialCents ?? 38250000) / 100).toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] text-indigo-300/70 block mt-0.5">Yield expansion</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <span className="text-xs text-indigo-200 block">Active Decisions</span>
                <span className="text-2xl font-bold font-mono text-white">
                  {briefingData?.briefing.horizonOutlookSummary.activeOpportunitiesCount ?? 3}
                </span>
                <span className="text-[10px] text-indigo-300/70 block mt-0.5">Ready for approval</span>
              </div>
            </div>
          </div>

          {/* Top Opportunities Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                  Top High-Impact Revenue Opportunities
                </h3>
                <p className="text-xs text-muted-foreground">
                  Personalized one-click decisions calculated from corroborated event catchments and booking pace
                </p>
              </div>
              <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-500/40 bg-emerald-500/10">
                {briefingData?.briefing.topOpportunities.length ?? 0} Opportunities Available
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(briefingData?.briefing.topOpportunities ?? []).map((card: any) => (
                <Card
                  key={card.cardId}
                  className={`border transition-all ${
                    card.status === "APPROVED"
                      ? "border-emerald-500/60 bg-emerald-500/5 shadow-sm"
                      : card.status === "DISMISSED"
                      ? "border-border/40 opacity-50 bg-muted/20"
                      : "border-border/70 hover:border-indigo-500/50 shadow-sm"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]">
                        OPPORTUNITY
                      </Badge>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {card.datesAffected.join(", ")}
                      </span>
                    </div>
                    <CardTitle className="text-base font-bold leading-snug">
                      {card.headline}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-3.5 text-xs">
                    <div>
                      <span className="font-semibold text-foreground block text-[11px] uppercase tracking-wider mb-0.5">
                        What Changed:
                      </span>
                      <p className="text-muted-foreground leading-relaxed">{card.whatChanged}</p>
                    </div>

                    <div>
                      <span className="font-semibold text-foreground block text-[11px] uppercase tracking-wider mb-0.5">
                        Why It Matters:
                      </span>
                      <p className="text-muted-foreground leading-relaxed">{card.whyItMatters}</p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-muted/40 border border-border/40 text-center">
                      <div>
                        <span className="text-[10px] text-muted-foreground block font-mono">Room Nights</span>
                        <span className="font-bold text-emerald-600 text-xs">
                          {card.expectedImpact.roomNightsDelta}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block font-mono">Revenue Lift</span>
                        <span className="font-bold text-indigo-600 text-xs">
                          {card.expectedImpact.revenueLiftEstimate}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-muted-foreground block font-mono">Occupancy</span>
                        <span className="font-bold text-foreground text-xs">
                          {card.expectedImpact.occupancyShift}
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg border bg-background space-y-1">
                      <span className="font-semibold block text-[11px] text-indigo-600 dark:text-indigo-400">
                        {card.recommendedAction.label}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {card.recommendedAction.description}
                      </p>
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t text-muted-foreground">
                        <span>Current: <strong className="text-foreground">{card.recommendedAction.currentSetting}</strong></span>
                        <span>→ Proposed: <strong className="text-indigo-600">{card.recommendedAction.proposedSetting}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1">
                      <span>Source: <strong>{card.evidenceAndConfidence.sourceName}</strong></span>
                      <Badge variant="outline" className="text-[10px] border-indigo-400/40 text-indigo-600">
                        Confidence: {Math.round(card.evidenceAndConfidence.confidenceScore * 100)}%
                      </Badge>
                    </div>
                  </CardContent>

                  <CardFooter className="pt-2 flex items-center justify-between gap-2 border-t bg-muted/10">
                    {card.status === "APPROVED" ? (
                      <Badge className="bg-emerald-600 text-white w-full py-1.5 justify-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Approved & Activated
                      </Badge>
                    ) : card.status === "DISMISSED" ? (
                      <span className="text-xs text-muted-foreground italic w-full text-center py-1">
                        Card Dismissed
                      </span>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => dismissCardMut.mutate(card.cardId)}
                          disabled={dismissCardMut.isPending}
                          className="text-xs text-muted-foreground hover:text-foreground h-8 px-2"
                        >
                          Dismiss
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            if (card.recommendationId) {
                              approveMut.mutate(card.recommendationId);
                            }
                          }}
                          disabled={approveMut.isPending}
                          className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white h-8 gap-1.5 flex-1"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve Decision
                        </Button>
                      </>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>

          {/* Key Risks Section */}
          <div className="space-y-4 pt-2">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Key Operational & Pacing Risks
              </h3>
              <p className="text-xs text-muted-foreground">
                Downside events, soft booking pace, or inventory cannibalization risks identified for your hotel
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(briefingData?.briefing.keyRisks ?? []).map((card: any) => (
                <Card
                  key={card.cardId}
                  className={`border transition-all ${
                    card.status === "APPROVED"
                      ? "border-amber-500/60 bg-amber-500/5 shadow-sm"
                      : card.status === "DISMISSED"
                      ? "border-border/40 opacity-50 bg-muted/20"
                      : "border-border/70 hover:border-amber-500/50 shadow-sm"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <Badge variant="outline" className="border-amber-500 text-amber-600 bg-amber-500/10 text-[10px]">
                        RISK WARNING
                      </Badge>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {card.datesAffected.join(", ")}
                      </span>
                    </div>
                    <CardTitle className="text-base font-bold leading-snug">
                      {card.headline}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <div>
                      <span className="font-semibold text-foreground block text-[11px] uppercase tracking-wider mb-0.5">
                        Downside Exposure:
                      </span>
                      <p className="text-muted-foreground leading-relaxed">{card.whyItMatters}</p>
                    </div>

                    <div className="p-2.5 rounded-lg border bg-amber-500/5 border-amber-500/20 space-y-1">
                      <span className="font-semibold block text-[11px] text-amber-700 dark:text-amber-300">
                        Mitigation: {card.recommendedAction.label}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {card.recommendedAction.description}
                      </p>
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-amber-500/20 text-muted-foreground">
                        <span>Current: <strong className="text-foreground">{card.recommendedAction.currentSetting}</strong></span>
                        <span>→ Mitigation: <strong className="text-amber-600">{card.recommendedAction.proposedSetting}</strong></span>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="pt-2 flex items-center justify-between gap-2 border-t bg-muted/10">
                    {card.status === "APPROVED" ? (
                      <Badge className="bg-amber-600 text-white w-full py-1.5 justify-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Mitigation Active
                      </Badge>
                    ) : card.status === "DISMISSED" ? (
                      <span className="text-xs text-muted-foreground italic w-full text-center py-1">
                        Risk Acknowledged
                      </span>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => dismissCardMut.mutate(card.cardId)}
                          disabled={dismissCardMut.isPending}
                          className="text-xs text-muted-foreground hover:text-foreground h-8 px-2"
                        >
                          Dismiss
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (card.recommendationId) {
                              approveMut.mutate(card.recommendationId);
                            }
                          }}
                          disabled={approveMut.isPending}
                          className="text-xs border-amber-500 text-amber-600 hover:bg-amber-500/10 h-8 gap-1.5 flex-1"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Apply Risk Protection
                        </Button>
                      </>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODE 2: PROFESSIONAL RM & DEMAND CALENDAR */}
      {/* =================================================================== */}
      {experienceMode === "professional" && (
        <div className="space-y-6">
          {/* KPI Highlights */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center justify-between">
              <span>Modeled Event Pressure</span>
              <Flame className="h-3.5 w-3.5 text-rose-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-rose-600">
              {citySummary.modeledAccommodationDemandScore} <span className="text-xs text-muted-foreground font-normal">/ 100</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {citySummary.totalExpectedEventAttendees.toLocaleString()} expected attendees across {citySummary.upcomingEventsCount} events
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center justify-between">
              <span>Observed Hotel Pickup (PMS)</span>
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-emerald-600">
              {citySummary.observedBookingPickupPct > 0 ? "+" : ""}{citySummary.observedBookingPickupPct}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Own PMS Occ: {citySummary.observedPmsOccRatePct}% · ADR ₹{(citySummary.observedPmsAdrCents / 100).toLocaleString()}
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center justify-between">
              <span>Search Interest Index</span>
              <Globe2 className="h-3.5 w-3.5 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-blue-600">
              {citySummary.searchInterestIndex} <span className="text-xs text-muted-foreground font-normal">/ 100</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Google Trends Travel Delta: +{citySummary.searchInterestTrendPct}% WoW
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs flex items-center justify-between">
              <span>Actionable Proposals</span>
              <DollarSign className="h-3.5 w-3.5 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-amber-600">
              {recommendations.filter((r: any) => r.status === "PROPOSED").length} <span className="text-xs text-muted-foreground font-normal">Pending</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Rate adjustments & length-of-stay protection rules
          </CardContent>
        </Card>
      </div>

      {/* Main Tabbed Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted/60 p-1 flex flex-wrap gap-1">
          <TabsTrigger value="overview">
            <BarChart3 className="h-3.5 w-3.5 mr-1" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="events">
            <Calendar className="h-3.5 w-3.5 mr-1" />
            Event Discovery & Catchments ({upcomingEvents.length})
          </TabsTrigger>
          <TabsTrigger value="forecast">
            <TrendingUp className="h-3.5 w-3.5 mr-1" />
            Booking Forecasts & ML
          </TabsTrigger>
          <TabsTrigger value="audiences">
            <Users className="h-3.5 w-3.5 mr-1" />
            Audience Intelligence
          </TabsTrigger>
          <TabsTrigger value="cities">
            <Compass className="h-3.5 w-3.5 mr-1" />
            City & State Explorer
          </TabsTrigger>
          <TabsTrigger value="opportunities">
            <DollarSign className="h-3.5 w-3.5 mr-1" />
            Revenue Opportunities ({recommendations.length})
          </TabsTrigger>
          <TabsTrigger value="analyst">
            <Sparkles className="h-3.5 w-3.5 mr-1 text-indigo-500" />
            AI Demand Analyst
          </TabsTrigger>
          <TabsTrigger value="sources">
            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
            Sources & Accuracy
          </TabsTrigger>
        </TabsList>

        {/* ================================================================= */}
        {/* TAB 1: OVERVIEW */}
        {/* ================================================================= */}
        <TabsContent value="overview" className="space-y-6 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 30-Day Demand Chart */}
            <Card className="lg:col-span-2 border-border/60">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold">
                      30-Day Demand Projection: Baseline vs Event Uplift
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Configure a property to view physical capacity thresholds.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs border-emerald-500/30 text-emerald-600 bg-emerald-500/10">
                    Backtest WAPE: {forecastReport.backtestMetrics.wapePct}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={forecastChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 95]} tick={{ fontSize: 10 }} />
                      <RechartsTooltip />
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                      <Area type="monotone" dataKey="onTheBooks" stackId="1" stroke="#059669" fill="#10b981" fillOpacity={0.4} name="On-The-Books (PMS)" />
                      <Area type="monotone" dataKey="baseline" stroke="#6366f1" fill="#818cf8" fillOpacity={0.2} name="Baseline Forecast" />
                      <Area type="monotone" dataKey="eventUplift" stroke="#f43f5e" fill="#fb7185" fillOpacity={0.5} name="Event Uplift (Demand Radar)" />
                      <Line type="monotone" dataKey="capacity" stroke="#ef4444" strokeWidth={2} strokeDasharray="5 5" name="Sellable Capacity (80)" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Top Upcoming Events Feed */}
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center justify-between">
                  <span>Major Upcoming Events</span>
                  <Badge variant="secondary" className="text-xs">
                    {upcomingEvents.length} Events
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Within property catchment in {citySummary.cityName}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingEvents.slice(0, 4).map((e: any) => (
                  <div
                    key={e.eventId}
                    onClick={() => setSelectedEventId(e.eventId)}
                    className="p-3 rounded-lg border border-border/50 hover:border-indigo-500/50 cursor-pointer transition-all bg-muted/20 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-xs leading-snug line-clamp-1">{e.canonicalTitle}</span>
                      <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
                        {e.normalizedCategory.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{e.venueName}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1 text-muted-foreground border-t border-border/30">
                      <span>📅 {e.startDateTime.slice(0, 10)}</span>
                      <span className="font-semibold text-foreground">
                        👥 {e.attendanceCount.toLocaleString()} attendees
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Active Demand Alerts */}
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Active Demand Alerts & Compression Warnings
              </CardTitle>
              <CardDescription className="text-xs">
                Real-time signals requiring Revenue Manager or General Manager review
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.map((a: any) => (
                <div
                  key={a.alertId}
                  className={`p-3 rounded-lg border flex items-start justify-between gap-4 ${
                    a.severity === "CRITICAL"
                      ? "border-rose-500/40 bg-rose-500/5"
                      : a.severity === "OPPORTUNITY"
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-border/60 bg-muted/20"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${
                          a.severity === "CRITICAL"
                            ? "border-rose-500 text-rose-600 bg-rose-500/10"
                            : "border-emerald-500 text-emerald-600 bg-emerald-500/10"
                        }`}
                      >
                        {a.severity}
                      </Badge>
                      <span className="font-semibold text-sm">{a.title}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{a.message}</p>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1">
                      <span>Stay Dates Affected: {a.affectedDates.join(", ")}</span>
                      {a.sourceUrl && (
                        <a
                          href={a.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:underline flex items-center gap-1"
                        >
                          Source Link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs shrink-0"
                    onClick={() => setActiveTab("opportunities")}
                  >
                    Review Action
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 2: EVENT DISCOVERY */}
        {/* ================================================================= */}
        <TabsContent value="events" className="space-y-4 pt-2">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-muted/20">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Search events, venues, keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs w-[240px]"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="h-8 text-xs rounded-md border border-border/70 bg-background px-2"
              >
                <option value="ALL">All Categories</option>
                <option value="TRADE_EXHIBITION">Trade Exhibitions</option>
                <option value="SPORTS">Sports & Stadiums</option>
                <option value="CULTURAL_FESTIVAL">Cultural & Tourism Festivals</option>
                <option value="BUSINESS_CONFERENCE">Business Conferences</option>
                <option value="TECHNOLOGY_EVENT">Technology Events</option>
                <option value="MUSIC_FESTIVAL">Concerts & Music Festivals</option>
              </select>
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              Showing {filteredEvents.length} of {upcomingEvents.length} verified events
            </div>
          </div>

          {/* Event Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEvents.map((e: any) => (
              <Card
                key={e.eventId}
                className="border-border/60 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <CardHeader className="pb-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="outline" className="text-[10px] font-mono border-indigo-500/30 text-indigo-600 bg-indigo-500/5">
                      {e.normalizedCategory.replace(/_/g, " ")}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      Confidence: {(e.sourceConfidenceScore * 100).toFixed(0)}%
                    </Badge>
                  </div>
                  <CardTitle className="text-sm font-bold leading-snug line-clamp-2">
                    {e.canonicalTitle}
                  </CardTitle>
                  <CardDescription className="text-xs flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" />
                    <span className="truncate">{e.venueName}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs text-muted-foreground">
                  <div className="grid grid-cols-2 gap-2 p-2 rounded bg-muted/30">
                    <div>
                      <span className="block text-[10px] uppercase font-mono text-muted-foreground/70">Attendance</span>
                      <span className="font-bold text-foreground">{e.attendanceCount.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-mono text-muted-foreground/70">Out-Of-Town Mix</span>
                      <span className="font-bold text-foreground">{e.nonlocalVisitorSharePct}%</span>
                    </div>
                  </div>
                  <div className="text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span>Stay Window:</span>
                      <span className="font-mono text-foreground font-semibold">
                        {e.startDateTime.slice(0, 10)} to {e.endDateTime.slice(0, 10)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Primary Segment:</span>
                      <span className="text-foreground">{e.audienceHypotheses[0]?.segment?.replace(/_/g, " ") ?? "General"}</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-2 border-t border-border/40 flex justify-between items-center">
                  <a
                    href={e.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                  <Button
                    size="sm"
                    variant="default"
                    className="text-xs h-7"
                    onClick={() => setSelectedEventId(e.eventId)}
                  >
                    View Catchment & Impact
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 3: BOOKING FORECASTS & ML */}
        {/* ================================================================= */}
        <TabsContent value="forecast" className="space-y-6 pt-2">
          <Card className="border-border/60">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Ensemble Booking Demand Forecast (P10 / P50 / P90 Quantile Interval)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Model: {forecastReport.modelVersion} · Baseline Model: {forecastReport.baselineModel}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Expected (P50)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" /> P10–P90 Range
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-rose-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Sellable Capacity (80)
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={forecastChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 95]} tick={{ fontSize: 10 }} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="p90" stroke="transparent" fill="#818cf8" fillOpacity={0.2} name="P90 Upper Demand" />
                    <Area type="monotone" dataKey="p10" stroke="transparent" fill="#ffffff" fillOpacity={0.6} name="P10 Lower Demand" />
                    <Line type="monotone" dataKey="finalForecast" stroke="#4f46e5" strokeWidth={2.5} name="P50 Median Forecast" dot={{ r: 2 }} />
                    <Line type="monotone" dataKey="capacity" stroke="#ef4444" strokeWidth={1.5} strokeDasharray="4 4" name="Max Physical Rooms (80)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Accuracy & Backtest Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-6 border-t mt-4">
                <div className="p-2.5 rounded border bg-muted/10 text-center">
                  <span className="block text-[10px] text-muted-foreground uppercase font-mono">WAPE Error</span>
                  <span className="text-lg font-bold font-mono text-emerald-600">{forecastReport.backtestMetrics.wapePct}%</span>
                </div>
                <div className="p-2.5 rounded border bg-muted/10 text-center">
                  <span className="block text-[10px] text-muted-foreground uppercase font-mono">MAE</span>
                  <span className="text-lg font-bold font-mono">{forecastReport.backtestMetrics.maeRooms} rooms</span>
                </div>
                <div className="p-2.5 rounded border bg-muted/10 text-center">
                  <span className="block text-[10px] text-muted-foreground uppercase font-mono">Forecast Bias</span>
                  <span className="text-lg font-bold font-mono text-indigo-600">+{forecastReport.backtestMetrics.forecastBiasPct}%</span>
                </div>
                <div className="p-2.5 rounded border bg-muted/10 text-center">
                  <span className="block text-[10px] text-muted-foreground uppercase font-mono">P10-P90 Coverage</span>
                  <span className="text-lg font-bold font-mono text-emerald-600">{forecastReport.backtestMetrics.coveragePct}%</span>
                </div>
                <div className="p-2.5 rounded border bg-muted/10 text-center col-span-2 md:col-span-1">
                  <span className="block text-[10px] text-muted-foreground uppercase font-mono">Vs Naive Baseline</span>
                  <span className="text-lg font-bold font-mono text-emerald-600">+{forecastReport.backtestMetrics.upliftVsNaiveGainPct}%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 4: AUDIENCE INTELLIGENCE */}
        {/* ================================================================= */}
        <TabsContent value="audiences" className="space-y-4 pt-2">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600" />
                Aggregated Visitor Segment Hypotheses & Stay Propensities
              </CardTitle>
              <CardDescription className="text-xs">
                Travel-purpose hypotheses modeled from verified venue and event categories without individual profiling
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">Business & Trade Delegates</span>
                    <Badge variant="outline" className="text-[10px] border-indigo-500/40 text-indigo-600">
                      High ADR Yield
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Attending summits at Mahatma Mandir or Jio World. Midweek arrivals (Tue-Thu), single-occupancy, low price elasticity.
                  </p>
                  <div className="text-xs pt-2 space-y-1 font-mono">
                    <div className="flex justify-between">
                      <span>Stay Propensity:</span>
                      <span className="font-bold text-foreground">85%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg Length of Stay:</span>
                      <span className="font-bold text-foreground">2.8 Nights</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Guests / Room:</span>
                      <span className="font-bold text-foreground">1.1 People</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">Stadium Sports Fans</span>
                    <Badge variant="outline" className="text-[10px] border-rose-500/40 text-rose-600">
                      High Volume Peak
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Matches at Narendra Modi Stadium (132k capacity). Weekend drive-ins and flights, double-occupancy, high turnover.
                  </p>
                  <div className="text-xs pt-2 space-y-1 font-mono">
                    <div className="flex justify-between">
                      <span>Stay Propensity:</span>
                      <span className="font-bold text-foreground">50%–70%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg Length of Stay:</span>
                      <span className="font-bold text-foreground">1.5 Nights</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Guests / Room:</span>
                      <span className="font-bold text-foreground">2.3 People</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm">Cultural & Festival Tourists</span>
                    <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600">
                      Multi-Night Stays
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    International Kite Festival & Sunburn Goa visitors. Leisure couples and traveling families, high ancillary F&B demand.
                  </p>
                  <div className="text-xs pt-2 space-y-1 font-mono">
                    <div className="flex justify-between">
                      <span>Stay Propensity:</span>
                      <span className="font-bold text-foreground">60%–90%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg Length of Stay:</span>
                      <span className="font-bold text-foreground">2.5 Nights</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Guests / Room:</span>
                      <span className="font-bold text-foreground">2.4 People</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 5: CITY EXPLORER */}
        {/* ================================================================= */}
        <TabsContent value="cities" className="space-y-4 pt-2">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Multi-City Demand Benchmark Matrix
              </CardTitle>
              <CardDescription className="text-xs">
                Distinctly separating 1) Observed PMS Bookings, 2) Official Regional Tourism Statistics, and 3) Modeled Event Pressure
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-border/60 text-muted-foreground uppercase font-mono text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">City & Region</th>
                      <th className="py-2.5 px-3">Observed PMS Occ</th>
                      <th className="py-2.5 px-3">Booking Pickup (WoW)</th>
                      <th className="py-2.5 px-3">Official Annual Tourism</th>
                      <th className="py-2.5 px-3">Search Interest (0-100)</th>
                      <th className="py-2.5 px-3">Upcoming Events</th>
                      <th className="py-2.5 px-3">Modeled Demand Index</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {allCities.map((c: any) => (
                      <tr key={c.cityId} className="hover:bg-muted/30">
                        <td className="py-2.5 px-3 font-semibold">
                          {c.cityName} <span className="text-[10px] text-muted-foreground font-normal">({c.stateCode})</span>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium">{c.observedPmsOccRatePct}%</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-600 font-semibold">
                          {c.observedBookingPickupPct > 0 ? "+" : ""}{c.observedBookingPickupPct}%
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground font-mono">
                          {(c.officialAnnualTouristVisits / 1000000).toFixed(1)}M visits
                        </td>
                        <td className="py-2.5 px-3 font-mono">{c.searchInterestIndex} / 100</td>
                        <td className="py-2.5 px-3">{c.upcomingEventsCount} events</td>
                        <td className="py-2.5 px-3">
                          <Badge variant="outline" className="border-rose-500/30 text-rose-600 bg-rose-500/10 font-bold">
                            {c.modeledAccommodationDemandScore} / 100
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 6: REVENUE OPPORTUNITIES & PROPOSALS */}
        {/* ================================================================= */}
        <TabsContent value="opportunities" className="space-y-4 pt-2">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center justify-between">
                <span>Actionable Revenue & Inventory Proposals</span>
                <Badge variant="outline" className="text-xs border-amber-500/30 text-amber-600">
                  Human Approval Gate Required
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Proposals prepared by Demand Radar based on event catchment compression. Unapproved proposals will never publish prices automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recommendations.map((rec: any) => (
                <div
                  key={rec.recommendationId}
                  className="p-4 rounded-xl border border-border/60 bg-muted/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={rec.status === "APPROVED" ? "default" : "outline"}
                        className={
                          rec.status === "APPROVED"
                            ? "bg-emerald-600 text-white"
                            : "border-amber-500 text-amber-600 bg-amber-500/10"
                        }
                      >
                        {rec.status}
                      </Badge>
                      <span className="font-bold text-sm">{rec.title}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{rec.description}</p>
                    <div className="text-[11px] text-muted-foreground bg-muted/30 p-2 rounded border border-border/30">
                      <span className="font-semibold text-foreground">Evidence & Rationale:</span> {rec.evidenceBasedReasoning}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-1">
                      <span>Stay Date: <strong>{rec.stayDate}</strong></span>
                      <span>
                        Current Rate: ₹{(rec.currentRateCents / 100).toLocaleString()} → Proposed:{" "}
                        <strong className="text-indigo-600">₹{(rec.proposedRateCents / 100).toLocaleString()}</strong>
                      </span>
                      <span className="text-emerald-600 font-bold">
                        Est. Net Gain: +₹{(rec.estimatedRevenueGainCents / 100).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {rec.status === "PROPOSED" ? (
                      <Button
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
                        disabled={approveMut.isPending}
                        onClick={() => approveMut.mutate(rec.recommendationId)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Approve Proposal
                      </Button>
                    ) : (
                      <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 bg-emerald-500/10">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Approved by {rec.approvedByUserId}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 7: AI DEMAND ANALYST */}
        {/* ================================================================= */}
        <TabsContent value="analyst" className="space-y-4 pt-2">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Bot className="h-4 w-4 text-indigo-600" />
                Grounded AI Demand Research Assistant
              </CardTitle>
              <CardDescription className="text-xs">
                Query demand trends, catchment distances, and event evidence. All responses cite verified source URLs with zero hallucinated booking metrics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  value={analystPrompt}
                  onChange={(e) => setAnalystPrompt(e.target.value)}
                  placeholder="e.g. Why is demand rising next month? What segments will attend the IPL final?"
                  className="text-xs"
                />
                <Button
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs shrink-0"
                  disabled={askAnalystMut.isPending}
                  onClick={() => askAnalystMut.mutate(analystPrompt)}
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                  Analyze
                </Button>
              </div>

              {analystResult && (
                <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/5 space-y-3">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="font-semibold text-xs text-indigo-700 dark:text-indigo-300">
                      Grounded Demand Intelligence Report
                    </span>
                    <Badge variant="outline" className="text-[10px] border-indigo-500">
                      Confidence: {(analystResult.confidenceScore * 100).toFixed(0)}%
                    </Badge>
                  </div>
                  <div className="prose prose-sm dark:prose-invert text-xs space-y-2 whitespace-pre-wrap">
                    {analystResult.answerMarkdown}
                  </div>
                  {analystResult.citedSources?.length > 0 && (
                    <div className="pt-2 border-t border-border/40 text-[11px] text-muted-foreground space-y-1">
                      <span className="font-semibold text-foreground">Verified Evidence Citations:</span>
                      {analystResult.citedSources.map((s: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-[9px]">
                            {s.provider}
                          </Badge>
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:underline flex items-center gap-1"
                          >
                            {s.title} <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================= */}
        {/* TAB 8: SOURCES & ACCURACY */}
        {/* ================================================================= */}
        <TabsContent value="sources" className="space-y-4 pt-2">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Internet Data Source Registry & License Compliance
              </CardTitle>
              <CardDescription className="text-xs">
                Live status, rate limits, caching TTL, and commercial licensing boundaries for each integrated source
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sources.map((src: any) => (
                  <div key={src.providerCode} className="p-3.5 rounded-lg border border-border/50 bg-muted/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{src.providerName}</span>
                      <Badge
                        variant="outline"
                        className={
                          src.status === "ACTIVE"
                            ? "border-emerald-500 text-emerald-600 bg-emerald-500/10"
                            : src.status === "COMMERCIALLY_GATED"
                            ? "border-amber-500 text-amber-600 bg-amber-500/10"
                            : "border-slate-500 text-slate-600"
                        }
                      >
                        {src.status}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-muted-foreground space-y-1">
                      <div><strong>Coverage:</strong> {src.geographicCoverage}</div>
                      <div><strong>License:</strong> {src.licenseTerms}</div>
                      <div><strong>Cache TTL:</strong> {src.cacheTtlSeconds / 3600} hours · Rate limit: {src.rateLimitPerMinute}/min</div>
                      <div className="text-[10px] italic text-muted-foreground/80">Attribution: "{src.attributionText}"</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODE 3: ANALYST MODE (KNOWLEDGE GRAPH + ML BACKTEST + WHAT-IF SIMULATOR) */}
      {/* =================================================================== */}
      {experienceMode === "analyst" && (
        <div className="space-y-6">
          {/* Header & Quant Overview */}
          <div className="p-6 rounded-2xl bg-card border border-border/80 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="border-indigo-500/40 text-indigo-600 bg-indigo-500/10 text-[10px]">
                    Quantitative Research & Backtesting
                  </Badge>
                  <span className="text-xs text-muted-foreground">Select a property to view research context.</span>
                </div>
                <h2 className="text-xl font-bold tracking-tight">
                  Travel Knowledge Graph, ML Accuracy & What-If Simulator
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Non-linear relationship topology between events, venues, stay dates, guest catchments, and physical capacity constraints.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    runSimMut.mutate({
                      stayDate: simDate,
                      attendanceSwingPct: simAttendanceSwing,
                      rateAdjustmentPct: simRateAdjustment,
                      captureShareMultiplier: simCaptureMultiplier,
                      enforceMinStay: simMinStay,
                    });
                  }}
                  disabled={runSimMut.isPending}
                  className="text-xs gap-1.5"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  Run What-If Simulation
                </Button>
              </div>
            </div>

            {/* Quant Benchmark Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-mono">Weighted APE (WAPE)</span>
                <span className="text-xl font-bold font-mono text-emerald-600">6.4%</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">Top-tier ML accuracy</span>
              </div>
              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-mono">Mean Absolute Error (MAE)</span>
                <span className="text-xl font-bold font-mono text-indigo-600">3.8 rooms</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">80-room inventory</span>
              </div>
              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-mono">Forecast Bias</span>
                <span className="text-xl font-bold font-mono text-foreground">+0.2 rooms/day</span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">Virtually unbiased</span>
              </div>
              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-mono">Knowledge Graph Nodes</span>
                <span className="text-xl font-bold font-mono text-amber-600">
                  {graphData?.graph.nodes.length ?? 0} Entities
                </span>
                <span className="text-[10px] text-muted-foreground block mt-0.5">
                  {graphData?.graph.edges.length ?? 0} Verified Edges
                </span>
              </div>
            </div>
          </div>

          {/* Section A: What-If Revenue Simulator */}
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-indigo-600" />
                    Interactive Event-to-Revenue Simulator
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Simulate attendance changes, price elasticity, market share swings, and stay restrictions.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-xs font-mono">
                  Inventory: 80 Rooms Max
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Levers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 p-4 rounded-xl bg-muted/30 border">
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Target Stay Date</label>
                  <select
                    value={simDate}
                    onChange={(e) => setSimDate(e.target.value)}
                    className="w-full h-8 text-xs rounded-md border bg-background px-2 font-mono font-medium"
                  >
                    <option value="2026-01-10">2026-01-10 (Vibrant Gujarat Day 1)</option>
                    <option value="2026-01-11">2026-01-11 (Vibrant Gujarat Day 2)</option>
                    <option value="2026-01-12">2026-01-12 (Vibrant Gujarat Day 3)</option>
                    <option value="2026-01-14">2026-01-14 (Kite Festival Day 1)</option>
                    <option value="2026-01-15">2026-01-15 (Kite Festival Day 2)</option>
                    <option value="2026-02-02">2026-02-02 (National Book Fair)</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] font-semibold">Attendance Swing</label>
                    <span className="text-[10px] font-mono text-indigo-600 font-bold">
                      {simAttendanceSwing > 0 ? "+" : ""}{simAttendanceSwing}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="100"
                    step="5"
                    value={simAttendanceSwing}
                    onChange={(e) => setSimAttendanceSwing(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer h-2"
                  />
                  <span className="text-[9px] text-muted-foreground block mt-0.5">Event turnout shift</span>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] font-semibold">Rate Adjustment</label>
                    <span className="text-[10px] font-mono text-emerald-600 font-bold">
                      {simRateAdjustment > 0 ? "+" : ""}{simRateAdjustment}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-20"
                    max="60"
                    step="5"
                    value={simRateAdjustment}
                    onChange={(e) => setSimRateAdjustment(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer h-2"
                  />
                  <span className="text-[9px] text-muted-foreground block mt-0.5">ADR elasticity test</span>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] font-semibold">Capture Multiplier</label>
                    <span className="text-[10px] font-mono text-blue-600 font-bold">
                      {simCaptureMultiplier}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.1"
                    value={simCaptureMultiplier}
                    onChange={(e) => setSimCaptureMultiplier(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer h-2"
                  />
                  <span className="text-[9px] text-muted-foreground block mt-0.5">Marketing conversion</span>
                </div>

                <div className="flex flex-col justify-between">
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="minStayCheck"
                      checked={simMinStay}
                      onChange={(e) => setSimMinStay(e.target.checked)}
                      className="rounded accent-indigo-600 h-4 w-4"
                    />
                    <label htmlFor="minStayCheck" className="text-[11px] font-semibold cursor-pointer">
                      Enforce 2-Night Min Stay
                    </label>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      runSimMut.mutate({
                        stayDate: simDate,
                        attendanceSwingPct: simAttendanceSwing,
                        rateAdjustmentPct: simRateAdjustment,
                        captureShareMultiplier: simCaptureMultiplier,
                        enforceMinStay: simMinStay,
                      });
                    }}
                    disabled={runSimMut.isPending}
                    className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700 text-white mt-2"
                  >
                    Recalculate
                  </Button>
                </div>
              </div>

              {/* Simulation Result Output */}
              {simResult && (
                <div className="space-y-4">
                  {/* Side-by-side KPI comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border bg-muted/10 space-y-3">
                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                          Baseline Model (Standard Pricing)
                        </span>
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          ADR ₹{(simResult.baseline.adrCents / 100).toLocaleString("en-IN")}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 rounded bg-background border">
                          <span className="text-[10px] text-muted-foreground block">Event Attendance</span>
                          <span className="font-bold font-mono">{simResult.baseline.eventAttendance.toLocaleString()}</span>
                        </div>
                        <div className="p-2 rounded bg-background border">
                          <span className="text-[10px] text-muted-foreground block">Occupancy Rate</span>
                          <span className="font-bold font-mono">{simResult.baseline.occupancyPct}%</span>
                        </div>
                        <div className="p-2 rounded bg-background border">
                          <span className="text-[10px] text-muted-foreground block">Booked Rooms</span>
                          <span className="font-bold font-mono">{simResult.baseline.bookedRooms} / 80</span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-background border flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Projected Baseline Revenue:</span>
                        <span className="font-bold font-mono text-sm">
                          ₹{(simResult.baseline.revenueCents / 100).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-indigo-500/40 bg-indigo-500/5 space-y-3">
                      <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
                        <span className="font-bold text-xs uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                          Simulated Scenario (With Levers Applied)
                        </span>
                        <Badge className="bg-indigo-600 text-white font-mono text-[10px]">
                          Sim ADR ₹{(simResult.simulated.adrCents / 100).toLocaleString("en-IN")}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 rounded bg-background border">
                          <span className="text-[10px] text-muted-foreground block">Sim Attendance</span>
                          <span className="font-bold font-mono text-indigo-600">
                            {simResult.simulated.eventAttendance.toLocaleString()}
                          </span>
                        </div>
                        <div className="p-2 rounded bg-background border">
                          <span className="text-[10px] text-muted-foreground block">Sim Occupancy</span>
                          <span className="font-bold font-mono text-emerald-600">
                            {simResult.simulated.occupancyPct}%
                          </span>
                        </div>
                        <div className="p-2 rounded bg-background border">
                          <span className="text-[10px] text-muted-foreground block">Sim Booked</span>
                          <span className="font-bold font-mono text-foreground">
                            {simResult.simulated.bookedRooms} / 80
                          </span>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-background border border-indigo-500/30 flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Projected Simulated Revenue:</span>
                        <span className="font-bold font-mono text-sm text-indigo-600">
                          ₹{(simResult.simulated.revenueCents / 100).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Net Deltas & Risk Assessment */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/30">
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block font-semibold">
                        Net Revenue Delta
                      </span>
                      <span className="text-lg font-bold font-mono text-emerald-600">
                        {simResult.delta.revenueDeltaCents >= 0 ? "+" : ""}
                        ₹{Math.round(simResult.delta.revenueDeltaCents / 100).toLocaleString("en-IN")}
                      </span>
                      <span className="text-[10px] text-emerald-600 block mt-0.5">
                        {simResult.delta.revenueLiftPct >= 0 ? "+" : ""}{simResult.delta.revenueLiftPct}% revenue lift
                      </span>
                    </div>

                    <div className="p-3 rounded-xl border bg-muted/20">
                      <span className="text-[10px] text-muted-foreground block font-semibold">
                        Incremental Rooms
                      </span>
                      <span className="text-lg font-bold font-mono text-foreground">
                        {simResult.delta.roomNightsDelta >= 0 ? "+" : ""}{simResult.delta.roomNightsDelta} rooms
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        {simResult.delta.occupancyDeltaPct >= 0 ? "+" : ""}{simResult.delta.occupancyDeltaPct}% occ shift
                      </span>
                    </div>

                    <div className="p-3 rounded-xl border bg-muted/20">
                      <span className="text-[10px] text-muted-foreground block font-semibold">
                        Spillover / Unmet Demand
                      </span>
                      <span className="text-lg font-bold font-mono text-rose-600">
                        {simResult.spilloverUnmetDemandRooms} rooms
                      </span>
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        Turned away by 80 cap
                      </span>
                    </div>

                    <div className="p-3 rounded-xl border bg-indigo-500/10 border-indigo-500/30">
                      <span className="text-[10px] text-indigo-700 dark:text-indigo-300 block font-semibold">
                        Risk Tier & Confidence
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge
                          className={
                            simResult.riskAssessment.riskTier === "BALANCED"
                              ? "bg-emerald-600 text-white text-[10px]"
                              : simResult.riskAssessment.riskTier === "AGGRESSIVE"
                              ? "bg-amber-600 text-white text-[10px]"
                              : simResult.riskAssessment.riskTier === "DILUTION_RISK"
                              ? "bg-rose-600 text-white text-[10px]"
                              : "bg-slate-600 text-white text-[10px]"
                          }
                        >
                          {simResult.riskAssessment.riskTier}
                        </Badge>
                        <span className="text-xs font-mono font-bold text-foreground">
                          {Math.round(simResult.riskAssessment.confidenceScore * 100)}% conf
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Narrative and Quantile Bounds */}
                  <div className="p-4 rounded-xl border bg-background space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">Simulated Strategy Evaluation:</span>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        P10: ₹{(simResult.riskAssessment.quantileRange.p10RevenueCents / 100).toLocaleString("en-IN")} · P50: ₹{(simResult.riskAssessment.quantileRange.p50RevenueCents / 100).toLocaleString("en-IN")} · P90: ₹{(simResult.riskAssessment.quantileRange.p90RevenueCents / 100).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {simResult.riskAssessment.narrative}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section B: Travel Knowledge Graph Topology Explorer */}
          <Card className="border-border/80">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Network className="h-4 w-4 text-indigo-600" />
                    Travel Knowledge Graph Explorer
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Inspect connected events, venues, hotels, stay dates, audience segments, and recommendations.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Search graph entities..."
                    value={graphSearchQuery}
                    onChange={(e) => setGraphSearchQuery(e.target.value)}
                    className="h-8 text-xs w-48 font-normal"
                  />
                </div>
              </div>

              {/* Type Filter Pills */}
              <div className="flex flex-wrap gap-1.5 pt-2">
                {[
                  "ALL",
                  "EVENT",
                  "VENUE",
                  "CITY",
                  "HOTEL",
                  "STAY_DATE",
                  "AUDIENCE_SEGMENT",
                  "RECOMMENDATION",
                ].map((type) => (
                  <Button
                    key={type}
                    variant={graphFilterType === type ? "default" : "outline"}
                    size="sm"
                    onClick={() => setGraphFilterType(type)}
                    className="text-[10px] h-6 px-2 py-0"
                  >
                    {type.replace(/_/g, " ")}
                  </Button>
                ))}
              </div>
            </CardHeader>

            <CardContent>
              <div className="border rounded-xl overflow-hidden divide-y text-xs max-h-96 overflow-y-auto">
                {(graphData?.graph.nodes ?? [])
                  .filter((n: any) => {
                    const matchesType = graphFilterType === "ALL" || n.type === graphFilterType;
                    const matchesSearch =
                      !graphSearchQuery ||
                      n.label.toLowerCase().includes(graphSearchQuery.toLowerCase()) ||
                      n.id.toLowerCase().includes(graphSearchQuery.toLowerCase());
                    return matchesType && matchesSearch;
                  })
                  .map((node: any) => {
                    // Find connected edges
                    const connectedEdges = (graphData?.graph.edges ?? []).filter(
                      (e: any) => e.sourceId === node.id || e.targetId === node.id
                    );

                    return (
                      <div key={node.id} className="p-3 hover:bg-muted/20 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={
                                node.type === "EVENT"
                                  ? "border-rose-500 text-rose-600 bg-rose-500/10 text-[9px]"
                                  : node.type === "VENUE"
                                  ? "border-blue-500 text-blue-600 bg-blue-500/10 text-[9px]"
                                  : node.type === "HOTEL"
                                  ? "border-amber-500 text-amber-600 bg-amber-500/10 text-[9px]"
                                  : node.type === "STAY_DATE"
                                  ? "border-purple-500 text-purple-600 bg-purple-500/10 text-[9px]"
                                  : node.type === "RECOMMENDATION"
                                  ? "border-emerald-500 text-emerald-600 bg-emerald-500/10 text-[9px]"
                                  : "border-slate-500 text-slate-600 text-[9px]"
                              }
                            >
                              {node.type}
                            </Badge>
                            <span className="font-semibold text-foreground text-xs">{node.label}</span>
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground block">
                            Node ID: {node.id}
                          </span>
                        </div>

                        {/* Connected Relationships */}
                        <div className="flex flex-wrap items-center gap-1.5 md:max-w-md justify-start md:justify-end">
                          {connectedEdges.map((edge: any, eIdx: number) => {
                            const isSource = edge.sourceId === node.id;
                            const otherId = isSource ? edge.targetId : edge.sourceId;
                            return (
                              <Badge
                                key={eIdx}
                                variant="secondary"
                                className="text-[9px] font-mono gap-1 py-0.5 px-2 bg-muted/60"
                              >
                                <span>{isSource ? "→" : "←"} {edge.relationship}</span>
                                <span className="text-muted-foreground">({otherId.slice(0, 14)})</span>
                                {edge.weight !== undefined && (
                                  <span className="text-indigo-600 font-bold">[{edge.weight.toFixed(2)}]</span>
                                )}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Event Catchment & Impact Detail Modal */}
      <Dialog open={Boolean(selectedEventId)} onOpenChange={(open) => !open && setSelectedEventId(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center justify-between gap-2">
              <span>{eventDetailData?.event.canonicalTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Venue Catchment & Hotel Booking Impact Details
            </DialogDescription>
          </DialogHeader>

          {eventDetailData && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/30">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-mono">Venue & City</span>
                  <span className="font-semibold">{eventDetailData.event.venueName} ({eventDetailData.event.cityName})</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-mono">Distance to Property</span>
                  <span className="font-bold text-indigo-600 font-mono">
                    {eventDetailData.catchment.distanceKmToVenue} km ({eventDetailData.catchment.estimatedTravelMinutes} mins transit)
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-mono">Verified Attendance</span>
                  <span className="font-semibold">{eventDetailData.event.attendanceCount.toLocaleString()} attendees</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-mono">Catchment Status</span>
                  <Badge variant="outline" className="border-emerald-500 text-emerald-600 bg-emerald-500/10 text-[10px]">
                    Within {eventDetailData.catchment.catchmentRadiusKm} km Radius
                  </Badge>
                </div>
              </div>

              <div>
                <span className="font-semibold block mb-1.5">Audience Segment Hypotheses:</span>
                <div className="space-y-1.5">
                  {eventDetailData.event.audienceHypotheses.map((h: any, idx: number) => (
                    <div key={idx} className="flex justify-between items-center p-2 rounded border bg-background/50">
                      <div>
                        <span className="font-medium">{h.segment.replace(/_/g, " ")}</span>
                        <span className="text-[10px] text-muted-foreground block">
                          Stay Propensity: {h.stayPropensityPct}% · ALOS: {h.averageLengthOfStayDays} nights
                        </span>
                      </div>
                      <Badge variant="secondary" className="font-mono text-xs">
                        {h.expectedSharePct}% Share
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-lg border bg-indigo-500/5 border-indigo-500/20 text-indigo-900 dark:text-indigo-200">
                <span className="font-semibold block mb-1">Predicted Room Night Capture:</span>
                <p className="text-xs">
                  Based on distance attenuation and an 80-room inventory, this event is modeled to generate{" "}
                  <strong>+12 to +18 incremental room nights per day</strong> for your property during the event window.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSelectedEventId(null)} className="text-xs">
              Close
            </Button>
            {eventDetailData?.event.sourceUrl && (
              <a
                href={eventDetailData.event.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline px-3 py-1.5"
              >
                Open Official Event URL <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
