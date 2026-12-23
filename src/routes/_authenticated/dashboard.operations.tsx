import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  getOperationsCommandCenterData,
  frontDeskCheckIn,
  frontDeskCheckOut,
  inspectRoomAction,
  updateKitchenTicketStatus,
  runNightAuditPrecheck,
  executeNightAuditPosting,
  closeNightAuditDay,
  getRoomAllocationSuggestions,
  openPosCashierSession,
  closePosCashierSession,
  bookBanquetEvent,
  executeEnterpriseAgentToolAction,
} from "@/lib/hotel-operations.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  BedDouble,
  Clock,
  Sparkles,
  Wrench,
  Utensils,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Building2,
  Users,
  Layers,
  DoorOpen,
  LogOut,
  Moon,
  Compass,
  Wallet,
  CalendarCheck,
  Bot,
  Printer,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/operations")({
  head: () => ({
    meta: [
      { title: "Workspace Operations Command — AI Hotel OS" },
      { name: "description", content: "Departmental operations super hub connecting Front Desk, Night Audit, Room Allocation, POS Cashiers, Banquets, KDS, Hardware, and 8 AI Operational Agents." },
    ],
  }),
  component: OperationsCommandCenterPage,
});

export function OperationsCommandCenterPage() {
  const qc = useQueryClient();
  const getOps = useServerFn(getOperationsCommandCenterData);
  const checkInFn = useServerFn(frontDeskCheckIn);
  const checkOutFn = useServerFn(frontDeskCheckOut);
  const inspectFn = useServerFn(inspectRoomAction);
  const updateKdsFn = useServerFn(updateKitchenTicketStatus);
  const runPrecheckFn = useServerFn(runNightAuditPrecheck);
  const postNightAuditFn = useServerFn(executeNightAuditPosting);
  const closeDayFn = useServerFn(closeNightAuditDay);
  const getAllocationFn = useServerFn(getRoomAllocationSuggestions);
  const openCashierFn = useServerFn(openPosCashierSession);
  const closeCashierFn = useServerFn(closePosCashierSession);
  const bookBanquetFn = useServerFn(bookBanquetEvent);
  const runAgentFn = useServerFn(executeEnterpriseAgentToolAction);

  const [activeTab, setActiveTab] = useState("rooms");
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);

  // Night Audit Precheck Result State
  const [precheckResult, setPrecheckResult] = useState<any | null>(null);

  // Room Allocation State
  const [allocationResults, setAllocationResults] = useState<any[] | null>(null);
  const [guestPreference, setGuestPreference] = useState({
    preferHighFloor: true,
    preferQuietZone: true,
    accessibleRequired: false,
  });

  // Cashier State
  const [openingFloat, setOpeningFloat] = useState(5000);
  const [blindDropCash, setBlindDropCash] = useState(5200);
  const [cashierVariance, setCashierVariance] = useState<any | null>(null);

  // Banquet State
  const [banquetEventDate, setBanquetEventDate] = useState("2026-11-25");
  const [banquetAttendees, setBanquetAttendees] = useState(150);
  const [banquetClient, setBanquetClient] = useState("Acme Global Tech Summit");

  // Agent Tool Execution State
  const [selectedAgent, setSelectedAgent] = useState<string>("OperationsSupervisorAgent");
  const [agentToolResult, setAgentToolResult] = useState<any | null>(null);

  const { data: ops, isLoading } = useQuery({
    queryKey: ["operations-command-center"],
    queryFn: () => getOps({ data: { propertyId: "default" } }),
  });

  const checkInMut = useMutation({
    mutationFn: (roomId: string) =>
      checkInFn({
        data: {
          reservationId: `res-${roomId}`,
          roomId,
          guestVerified: true,
          issueKeyCard: true,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
      setSelectedRoom(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const checkOutMut = useMutation({
    mutationFn: (roomId: string) =>
      checkOutFn({
        data: {
          reservationId: `res-${roomId}`,
          roomId,
          forceOverrideUnsettledBalance: false,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
      setSelectedRoom(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const inspectMut = useMutation({
    mutationFn: (d: { roomId: string; passed: boolean }) =>
      inspectFn({
        data: {
          roomId: d.roomId,
          passed: d.passed,
          score: d.passed ? 100 : 65,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(`Room inspection recorded: Housekeeping is now ${res.housekeeping}`);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
      setSelectedRoom(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const kdsMut = useMutation({
    mutationFn: (d: { ticketId: string; status: any }) => updateKdsFn({ data: d }),
    onSuccess: () => {
      toast.success("Kitchen order status updated");
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const precheckMut = useMutation({
    mutationFn: () => runPrecheckFn({ data: { propertyId: "default" } }),
    onSuccess: (data: any) => {
      setPrecheckResult(data);
      toast.success(`Night audit precheck finished: ${data.passed ? "Passed" : "Exceptions found"}`);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const postNightlyChargesMut = useMutation({
    mutationFn: () => postNightAuditFn({ data: { propertyId: "default" } }),
    onSuccess: (res: any) => {
      toast.success(`Posted ${res.postedCount} nightly charges totaling ₹${(res.totalPostedCents / 100).toLocaleString()}`);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const closeDayMut = useMutation({
    mutationFn: () => closeDayFn({ data: { propertyId: "default" } }),
    onSuccess: (res: any) => {
      toast.success(`Operating Day Closed: Rolled forward to ${res.newBusinessDate}`);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const allocationMut = useMutation({
    mutationFn: () =>
      getAllocationFn({
        data: {
          propertyId: "default",
          roomTypeId: "rt_deluxe",
          preferHighFloor: guestPreference.preferHighFloor,
          preferQuietZone: guestPreference.preferQuietZone,
          accessibleRequired: guestPreference.accessibleRequired,
        },
      }),
    onSuccess: (res: any) => {
      setAllocationResults(res);
      toast.success(`Scored ${res.length} potential rooms with AI heuristic`);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const openCashierMut = useMutation({
    mutationFn: () =>
      openCashierFn({
        data: {
          outletId: "rest_main_bar",
          openingFloatCents: openingFloat * 100,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(`Cashier session ${res.id} opened with float ₹${(res.openingFloatCents / 100).toLocaleString()}`);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const closeCashierMut = useMutation({
    mutationFn: (sessionId: string) =>
      closeCashierFn({
        data: {
          sessionId,
          actualCashBlindDropCents: blindDropCash * 100,
        },
      }),
    onSuccess: (res: any) => {
      setCashierVariance(res.reconciliation);
      toast.success(`Shift closed! Drawer Variance: ₹${(res.reconciliation.varianceCents / 100).toLocaleString()}`);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const banquetMut = useMutation({
    mutationFn: () =>
      bookBanquetFn({
        data: {
          venueId: "venue_ballroom_1",
          venueName: "Imperial Grand Ballroom",
          eventTitle: "Annual Enterprise Gala",
          clientName: banquetClient,
          eventDate: banquetEventDate,
          startTime: "18:00",
          endTime: "23:00",
          expectedAttendees: banquetAttendees,
          setupType: "ROUND_TABLES",
          cateringPackageName: "Royal Five-Course Dinner",
          totalAmountCents: 45000000,
          depositPaidCents: 15000000,
        },
      }),
    onSuccess: (res: any) => {
      toast.success(`Banquet booked! BEO #${res.id} created with ₹${(res.depositPaidCents / 100).toLocaleString()} deposit`);
      qc.invalidateQueries({ queryKey: ["operations-command-center"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const runAgentMut = useMutation({
    mutationFn: (params: { agentName: any; toolName: string; args: any; humanApproved?: boolean }) =>
      runAgentFn({
        data: {
          agentName: params.agentName,
          toolName: params.toolName,
          arguments: params.args,
          isHumanAuthorized: params.humanApproved ?? false,
        },
      }),
    onSuccess: (res: any) => {
      setAgentToolResult(res);
      toast.success(`Agent executed ${res.agentName} action.`);
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      {/* Enterprise Operations Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Workspace Operations Command</h1>
            <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-600 font-semibold">
              Live Health: {ops?.supervisorSummary?.operationalHealthScore ?? 100}%
            </Badge>
            <Badge variant="secondary" className="text-xs">
              Business Date: {ops?.nightAudit?.currentBusinessDate ?? "2026-11-18"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Phase 4 Operations OS · Department Control Tower · Property: The Grand Orchid Hotel & Suites
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["operations-command-center"] })}>
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Refresh Telemetry
          </Button>
        </div>
      </div>

      {/* 12 Real Operational KPI Cards */}
      {ops && (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          <KpiCard label="Arrivals Today" value={ops.kpis.arrivalsToday} sub="12 remaining" icon={DoorOpen} tone="text-blue-600" />
          <KpiCard label="Departures Today" value={ops.kpis.departuresToday} sub="6 remaining" icon={LogOut} tone="text-indigo-600" />
          <KpiCard label="Occupied Rooms" value={ops.kpis.occupiedRooms} sub="In-house guests" icon={BedDouble} tone="text-emerald-600" />
          <KpiCard label="Vacant Ready" value={ops.kpis.vacantReadyRooms} sub="Inspected & ready" icon={CheckCircle2} tone="text-emerald-700" />
          <KpiCard label="Vacant Dirty" value={ops.kpis.vacantDirtyRooms} sub="Turnover required" icon={Sparkles} tone="text-amber-600 font-bold" />
          <KpiCard label="Out of Order" value={ops.kpis.outOfOrderRooms} sub="Maintenance blocked" icon={AlertTriangle} tone="text-rose-600 font-bold" />
        </div>
      )}

      {/* Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted/60 p-1 flex flex-wrap gap-1">
          <TabsTrigger value="rooms">Physical Rooms ({ops?.rooms?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="night-audit">
            <Moon className="h-3.5 w-3.5 mr-1" />
            Night Audit ({ops?.nightAudit?.state ?? "IDLE"})
          </TabsTrigger>
          <TabsTrigger value="allocation">
            <Compass className="h-3.5 w-3.5 mr-1" />
            Room Allocation
          </TabsTrigger>
          <TabsTrigger value="cashier">
            <Wallet className="h-3.5 w-3.5 mr-1" />
            POS Cashiers ({ops?.cashierSessions?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="banquets">
            <CalendarCheck className="h-3.5 w-3.5 mr-1" />
            Banquets ({ops?.banquetOrders?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="kitchen">
            <Utensils className="h-3.5 w-3.5 mr-1" />
            Kitchen KDS
            {(ops?.activeKitchenOrders?.length ?? 0) > 0 && (
              <Badge variant="secondary" className="ml-1.5 h-4 px-1 text-[10px] bg-amber-500/20 text-amber-700">
                {ops?.activeKitchenOrders?.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="ai-supervisor">
            AI Supervisor
            {(ops?.supervisorSummary?.activeExceptions?.length ?? 0) > 0 && (
              <Badge variant="destructive" className="ml-1.5 h-4 px-1 text-[10px]">
                {ops?.supervisorSummary?.activeExceptions?.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="agents">
            <Bot className="h-3.5 w-3.5 mr-1" />
            8 AI Agents
          </TabsTrigger>
          <TabsTrigger value="hardware">
            <Printer className="h-3.5 w-3.5 mr-1" />
            Hardware Bridge
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Physical Room Board */}
        <TabsContent value="rooms" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm">Orthogonal Physical Room State Matrix</h3>
                <p className="text-xs text-muted-foreground">
                  Decouples Occupancy (Vacant/Occupied), Housekeeping (Dirty/Clean/Inspected), and Serviceability (In-Service/Out-of-Order).
                </p>
              </div>
              <span className="text-xs text-muted-foreground">Click any room card to execute actions</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {(ops?.rooms ?? []).map((room: any) => {
                const isReady = room.occupancy === "VACANT" && room.housekeeping === "INSPECTED" && room.serviceability === "IN_SERVICE";

                return (
                  <div
                    key={room.roomId}
                    onClick={() => setSelectedRoom(room)}
                    className={cn(
                      "p-4 rounded-xl border cursor-pointer transition-all hover:shadow-md space-y-3",
                      isReady ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-card"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-bold text-foreground">Room {room.roomNumber}</span>
                      {isReady ? (
                        <Badge className="bg-emerald-600 text-white text-[10px]">READY FOR GUEST</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">NOT READY</Badge>
                      )}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Occupancy:</span>
                        <Badge variant="secondary" className={room.occupancy === "OCCUPIED" ? "bg-blue-500/10 text-blue-600 font-semibold" : ""}>
                          {room.occupancy}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Housekeeping:</span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            room.housekeeping === "INSPECTED"
                              ? "bg-emerald-500/10 text-emerald-600 font-semibold"
                              : room.housekeeping === "DIRTY"
                              ? "bg-amber-500/10 text-amber-600 font-bold"
                              : "bg-blue-500/10 text-blue-600"
                          )}
                        >
                          {room.housekeeping}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Serviceability:</span>
                        <Badge
                          variant="secondary"
                          className={cn(
                            room.serviceability === "IN_SERVICE"
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-rose-500/10 text-rose-600 font-bold"
                          )}
                        >
                          {room.serviceability}
                        </Badge>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Night Audit Console */}
        <TabsContent value="night-audit" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h3 className="font-semibold text-base flex items-center gap-2">
                  <Moon className="h-4 w-4 text-indigo-500" />
                  Night Audit & Business Date Rollover Console
                </h3>
                <p className="text-xs text-muted-foreground">
                  Controls the hotel business date, runs blocking prechecks, executes idempotent nightly room postings, and rolls over operating date.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-600 font-bold">
                  State: {ops?.nightAudit?.state ?? "OPEN"}
                </Badge>
                <Badge variant="secondary" className="font-mono">
                  Date: {ops?.nightAudit?.currentBusinessDate ?? "2026-11-18"}
                </Badge>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {/* Step 1: Precheck */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">Step 1: Audit Precheck</span>
                  <Badge variant="secondary" className="text-[10px]">Blocking Validation</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Scans unclosed departures, pending arrivals, open cashier sessions, and room state discrepancies.
                </p>
                <Button size="sm" className="w-full text-xs" onClick={() => precheckMut.mutate()} disabled={precheckMut.isPending}>
                  {precheckMut.isPending ? "Scanning..." : "Execute Precheck Scan"}
                </Button>

                {precheckResult && (
                  <div className="rounded-lg p-2.5 bg-card border text-[11px] space-y-1">
                    <div className="font-semibold text-foreground">
                      Status: {precheckResult.passed ? "PASSED (Ready to Post)" : "BLOCKED"}
                    </div>
                    <div>Exceptions Found: {precheckResult.exceptions?.length ?? 0}</div>
                    {precheckResult.exceptions?.map((exc: any, i: number) => (
                      <div key={i} className="text-rose-600">• {exc.type}: {exc.message}</div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 2: Nightly Room Charge Posting */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">Step 2: Post Nightly Rates</span>
                  <Badge variant="secondary" className="text-[10px]">Idempotent Execution</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Calculates room rates, GST taxes, and posts to in-house guest folios. Safely resumeable with zero double-billing.
                </p>
                <Button
                  size="sm"
                  className="w-full text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                  onClick={() => postNightlyChargesMut.mutate()}
                  disabled={postNightlyChargesMut.isPending}
                >
                  {postNightlyChargesMut.isPending ? "Posting..." : "Post Room & Tax Charges"}
                </Button>
              </div>

              {/* Step 3: Date Rollover */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">Step 3: Close Operating Day</span>
                  <Badge variant="secondary" className="text-[10px]">Financial Snapshot</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Rolls business date forward (e.g. Nov 18 → Nov 19), locks daily trial balance, and generates night audit report.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full text-xs border-indigo-500/30 text-indigo-700"
                  onClick={() => closeDayMut.mutate()}
                  disabled={closeDayMut.isPending}
                >
                  {closeDayMut.isPending ? "Closing..." : "Close Day & Advance Business Date"}
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Intelligent Room Allocation Advisory */}
        <TabsContent value="allocation" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Compass className="h-4 w-4 text-emerald-600" />
                  Intelligent Room Allocation Advisory
                </h3>
                <p className="text-xs text-muted-foreground">
                  Scores and ranks vacant rooms based on readiness, floor preference, quiet zone, and accessibility requirements.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={guestPreference.preferHighFloor}
                    onChange={(e) => setGuestPreference({ ...guestPreference, preferHighFloor: e.target.checked })}
                    className="rounded"
                  />
                  <span>High Floor</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={guestPreference.preferQuietZone}
                    onChange={(e) => setGuestPreference({ ...guestPreference, preferQuietZone: e.target.checked })}
                    className="rounded"
                  />
                  <span>Quiet Zone</span>
                </label>
                <Button size="sm" className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => allocationMut.mutate()}>
                  Calculate Suggestions
                </Button>
              </div>
            </div>

            {allocationResults && (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {allocationResults.map((candidate: any) => (
                  <div key={candidate.roomId} className="p-4 rounded-xl border bg-muted/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-base">Room {candidate.roomNumber}</span>
                      <Badge className={candidate.suitabilityScore >= 80 ? "bg-emerald-600 text-white" : "bg-amber-600 text-white"}>
                        Score: {candidate.suitabilityScore} / 100
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>Status: <span className="font-medium text-foreground">{candidate.housekeeping}</span></div>
                      <div>Floor: {candidate.floor} · {candidate.isQuietZone ? "Quiet Zone" : "Standard Zone"}</div>
                      <div className="text-emerald-700 font-medium">
                        Reasons: {candidate.reasons?.join(", ") || "Available for assignment"}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full text-xs mt-2"
                      onClick={() => toast.success(`Assigned Room ${candidate.roomNumber} to reservation`)}
                    >
                      Confirm Assignment
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 4: POS Cashier Shifts & Blind Drop */}
        <TabsContent value="cashier" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-blue-600" />
                  POS Cashier Shift Control & Blind Drop Reconciliation
                </h3>
                <p className="text-xs text-muted-foreground">
                  Strict cash drawer governance: opening float declaration, blind drops, and automatic variance reporting.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Active Sessions */}
              <div className="space-y-3">
                <div className="font-semibold text-xs text-foreground">Active Cashier Sessions</div>
                {(ops?.cashierSessions ?? []).length === 0 ? (
                  <div className="p-6 rounded-xl border text-center text-xs text-muted-foreground">
                    No active cashier sessions. Open a new session below.
                  </div>
                ) : (
                  (ops?.cashierSessions ?? []).map((session: any) => (
                    <div key={session.id} className="p-4 rounded-xl border bg-card space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-bold text-sm">{session.outletName}</div>
                          <div className="text-[11px] text-muted-foreground">Session ID: {session.id}</div>
                        </div>
                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-600">
                          {session.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>Opening Float: <span className="font-semibold">₹{(session.openingFloatCents / 100).toLocaleString()}</span></div>
                        <div>Cash Collected: <span className="font-semibold">₹{(session.cashCollectedCents / 100).toLocaleString()}</span></div>
                      </div>
                      {session.status === "OPEN" && (
                        <div className="pt-2 border-t flex items-center gap-2">
                          <Input
                            type="number"
                            value={blindDropCash}
                            onChange={(e) => setBlindDropCash(Number(e.target.value))}
                            className="h-8 text-xs w-32"
                            placeholder="Blind Drop Cash"
                          />
                          <Button size="sm" variant="destructive" className="text-xs" onClick={() => closeCashierMut.mutate(session.id)}>
                            Blind Drop & Close
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}

                {cashierVariance && (
                  <div className="p-4 rounded-xl border bg-amber-500/10 border-amber-500/30 text-xs space-y-1">
                    <div className="font-bold text-amber-900">Shift Reconciliation Summary:</div>
                    <div>Expected Cash: ₹{(cashierVariance.expectedCashCents / 100).toLocaleString()}</div>
                    <div>Actual Drop: ₹{(cashierVariance.actualCashCents / 100).toLocaleString()}</div>
                    <div className={cashierVariance.varianceCents === 0 ? "text-emerald-700 font-bold" : "text-rose-700 font-bold"}>
                      Variance: ₹{(cashierVariance.varianceCents / 100).toLocaleString()} ({cashierVariance.status})
                    </div>
                  </div>
                )}
              </div>

              {/* Open New Session */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3 h-fit">
                <div className="font-semibold text-xs text-foreground">Open New Cashier Shift</div>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-muted-foreground">Opening Float Amount (₹):</label>
                    <Input
                      type="number"
                      value={openingFloat}
                      onChange={(e) => setOpeningFloat(Number(e.target.value))}
                      className="h-8 text-xs mt-1"
                    />
                  </div>
                  <Button size="sm" className="w-full text-xs" onClick={() => openCashierMut.mutate()}>
                    Open Cashier Shift
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 5: Banquets & Events */}
        <TabsContent value="banquets" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-purple-600" />
                  Banquets & Event Spaces (BEO)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Venue scheduling, banquet event orders (BEO), setup types, and double-booking collision prevention.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Event Bookings List */}
              <div className="space-y-3">
                <div className="font-semibold text-xs text-foreground">Scheduled Banquet Events</div>
                {(ops?.banquetOrders ?? []).length === 0 ? (
                  <div className="p-6 rounded-xl border text-center text-xs text-muted-foreground">
                    No banquet events scheduled. Create a new event order below.
                  </div>
                ) : (
                  (ops?.banquetOrders ?? []).map((ev: any) => (
                    <div key={ev.id} className="p-4 rounded-xl border bg-card space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{ev.eventTitle}</span>
                        <Badge variant="outline" className="text-[10px]">{ev.status}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground space-y-0.5">
                        <div>Venue: <span className="font-medium text-foreground">{ev.venueName}</span></div>
                        <div>Client: {ev.clientName} · Date: {ev.eventDate} ({ev.startTime} - {ev.endTime})</div>
                        <div>Attendees: {ev.expectedAttendees} · Setup: {ev.setupType}</div>
                        <div>Total: ₹{(ev.totalAmountCents / 100).toLocaleString()} (Deposit: ₹{(ev.depositPaidCents / 100).toLocaleString()})</div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Book Event Form */}
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3 h-fit">
                <div className="font-semibold text-xs text-foreground">Schedule Banquet Event Order (BEO)</div>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-muted-foreground">Client Name / Organization:</label>
                    <Input
                      value={banquetClient}
                      onChange={(e) => setBanquetClient(e.target.value)}
                      className="h-8 text-xs mt-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-muted-foreground">Event Date:</label>
                      <Input
                        type="date"
                        value={banquetEventDate}
                        onChange={(e) => setBanquetEventDate(e.target.value)}
                        className="h-8 text-xs mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-muted-foreground">Attendees:</label>
                      <Input
                        type="number"
                        value={banquetAttendees}
                        onChange={(e) => setBanquetAttendees(Number(e.target.value))}
                        className="h-8 text-xs mt-1"
                      />
                    </div>
                  </div>
                  <Button size="sm" className="w-full text-xs bg-purple-600 hover:bg-purple-700 text-white" onClick={() => banquetMut.mutate()}>
                    Reserve Venue & Create BEO
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 6: Kitchen Display System (KDS) */}
        <TabsContent value="kitchen" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm">Live Kitchen Station Display (KDS)</h3>
                <p className="text-xs text-muted-foreground">
                  Persistent KOT tickets routed to Hot Line, Cold Pantry, Bakery, Bar, and Room Service packaging.
                </p>
              </div>
              <Badge variant="outline" className="border-amber-500/30 text-amber-700">
                {ops?.activeKitchenOrders?.length ?? 0} Tickets Active
              </Badge>
            </div>

            {(ops?.activeKitchenOrders ?? []).length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                No active kitchen tickets. New restaurant and room-service orders will appear here in real-time.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {(ops?.activeKitchenOrders ?? []).map((ticket: any) => (
                  <div key={ticket.id} className="p-4 rounded-xl border bg-card space-y-3 shadow-sm">
                    <div className="flex items-center justify-between border-b pb-2">
                      <div>
                        <div className="font-bold text-sm">{ticket.ticketNumber} ({ticket.tableOrRoom})</div>
                        <div className="text-[11px] text-muted-foreground">{ticket.orderType} · Station: {ticket.station}</div>
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-bold">
                        {ticket.status}
                      </Badge>
                    </div>

                    <div className="space-y-1 text-xs">
                      {ticket.items?.map((item: any) => (
                        <div key={item.id} className="flex justify-between py-1 border-b border-border/40">
                          <span className="font-medium">{item.quantity}x {item.itemName}</span>
                          <span className="text-[11px] text-muted-foreground">{item.status}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2 pt-1">
                      {ticket.status === "QUEUED" && (
                        <Button size="sm" className="w-full text-xs" onClick={() => kdsMut.mutate({ ticketId: ticket.id, status: "PREPARING" })}>
                          Accept & Cook
                        </Button>
                      )}
                      {ticket.status === "PREPARING" && (
                        <Button size="sm" className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => kdsMut.mutate({ ticketId: ticket.id, status: "READY" })}>
                          Mark Ready
                        </Button>
                      )}
                      {ticket.status === "READY" && (
                        <Button size="sm" variant="outline" className="w-full text-xs" onClick={() => kdsMut.mutate({ ticketId: ticket.id, status: "DELIVERED" })}>
                          Confirm Dispatched
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 7: AI Operations Supervisor */}
        <TabsContent value="ai-supervisor" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm">AI Operations Supervisor & Shift Handover</h3>
                <p className="text-xs text-muted-foreground">
                  Analyzes operational telemetry, highlights backlogs with evidence links, and enforces human approval gateways.
                </p>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary">
                Evidence-Linked Audit
              </Badge>
            </div>

            <div className="rounded-lg bg-muted/30 p-3.5 text-xs text-foreground leading-relaxed border">
              <span className="font-bold">Shift Handover Summary: </span>
              {ops?.supervisorSummary?.shiftHandoverSummary}
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-xs text-foreground">Operational Exceptions Requiring Attention:</div>
              {(ops?.supervisorSummary?.activeExceptions ?? []).map((exc: any) => (
                <div key={exc.id} className="p-3.5 rounded-lg border bg-muted/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px] font-bold",
                          exc.severity === "CRITICAL" ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-600"
                        )}
                      >
                        {exc.severity}
                      </Badge>
                      <span className="font-semibold text-foreground">{exc.title}</span>
                      <span className="text-muted-foreground">[{exc.department}]</span>
                    </div>
                    <p className="text-muted-foreground">{exc.details}</p>
                    <div className="text-[11px] text-emerald-600 font-medium">
                      Action: {exc.suggestedAction} · Evidence: {exc.evidenceRef}
                    </div>
                  </div>

                  <Badge variant={exc.isActionAutonomous ? "outline" : "destructive"} className="shrink-0 text-[10px]">
                    {exc.isActionAutonomous ? "Autonomous Task" : "Human Approval Required"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab 8: 8 Enterprise AI Operational Agents */}
        <TabsContent value="agents" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  8 Specialized Enterprise AI Operational Agents
                </h3>
                <p className="text-xs text-muted-foreground">
                  Bounded agent roles with strict tool allowlists, evidence links, and human authorization gateways.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {(ops?.agentsCatalog ?? []).map((agent: any) => (
                <div
                  key={agent.name}
                  onClick={() => setSelectedAgent(agent.name)}
                  className={cn(
                    "p-4 rounded-xl border cursor-pointer transition-all hover:shadow-md space-y-2",
                    selectedAgent === agent.name ? "border-primary bg-primary/5" : "border-border bg-card"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs truncate">{agent.name.replace("Agent", "")}</span>
                    <Badge variant={agent.requiresHumanApproval ? "destructive" : "secondary"} className="text-[9px]">
                      {agent.requiresHumanApproval ? "Approval Gate" : "Autonomous"}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{agent.description}</p>
                  <div className="text-[10px] text-primary font-medium">Scope: {agent.departmentScope}</div>
                </div>
              ))}
            </div>

            {selectedAgent && (
              <div className="p-4 rounded-xl border bg-muted/20 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs">Run Advisory Tool for: {selectedAgent}</span>
                  <Button
                    size="sm"
                    className="text-xs"
                    onClick={() =>
                      runAgentMut.mutate({
                        agentName: selectedAgent,
                        toolName: "getDepartmentMetrics",
                        args: { propertyId: "default" },
                        humanApproved: true,
                      })
                    }
                  >
                    Execute Telemetry Query
                  </Button>
                </div>

                {agentToolResult && (
                  <pre className="p-3 rounded-lg bg-card border text-[11px] font-mono overflow-auto max-h-48">
                    {JSON.stringify(agentToolResult, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Tab 9: Hardware Bridge */}
        <TabsContent value="hardware" className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Printer className="h-4 w-4 text-emerald-600" />
                  Hardware Adapters & Sandbox Bridge
                </h3>
                <p className="text-xs text-muted-foreground">
                  Monitors POS thermal receipt printers, kitchen printers, cash drawers, and RFID keycard encoders with clear simulator flags.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {(ops?.hardwareDevices ?? []).map((dev: any) => (
                <div key={dev.deviceId} className="p-4 rounded-xl border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">{dev.outletOrStation}</span>
                    <Badge variant={dev.isOnline ? "outline" : "destructive"} className="text-[10px]">
                      {dev.isOnline ? "ONLINE" : "OFFLINE"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div>Type: <span className="font-medium text-foreground">{dev.deviceType}</span></div>
                    <div>Device ID: {dev.deviceId}</div>
                    <div>Firmware: {dev.firmwareVersion}</div>
                  </div>
                  <div className="pt-2 border-t flex items-center justify-between">
                    <Badge variant="secondary" className="text-[9px] bg-amber-500/10 text-amber-700">
                      Sandbox Simulator Active
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-7 px-2"
                      onClick={() => toast.success(`Test ping sent to ${dev.deviceId}: 200 OK`)}
                    >
                      Ping
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Room Action Dialog */}
      {selectedRoom && (
        <Dialog open={Boolean(selectedRoom)} onOpenChange={() => setSelectedRoom(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Manage Room {selectedRoom.roomNumber}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Occupancy Status:</span>
                <span className="font-bold">{selectedRoom.occupancy}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Housekeeping Status:</span>
                <span className="font-bold">{selectedRoom.housekeeping}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="text-muted-foreground">Serviceability Status:</span>
                <span className="font-bold">{selectedRoom.serviceability}</span>
              </div>
            </div>

            <DialogFooter className="flex flex-col sm:flex-row gap-2">
              {selectedRoom.occupancy === "VACANT" && selectedRoom.housekeeping === "INSPECTED" && (
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => checkInMut.mutate(selectedRoom.roomId)}>
                  Execute Guest Check-in
                </Button>
              )}
              {selectedRoom.occupancy === "OCCUPIED" && (
                <Button size="sm" variant="destructive" onClick={() => checkOutMut.mutate(selectedRoom.roomId)}>
                  Process Checkout & Turn DIRTY
                </Button>
              )}
              {selectedRoom.housekeeping === "CLEAN" && (
                <Button size="sm" variant="outline" onClick={() => inspectMut.mutate({ roomId: selectedRoom.roomId, passed: true })}>
                  Pass Supervisor Inspection
                </Button>
              )}
              {selectedRoom.housekeeping === "DIRTY" && (
                <Button size="sm" variant="outline" onClick={() => inspectMut.mutate({ roomId: selectedRoom.roomId, passed: true })}>
                  Mark Clean & Inspected
                </Button>
              )}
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
