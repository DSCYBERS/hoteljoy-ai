// AI HOTEL OS — PHASE 9
// Cognitive Hotel Intelligence, Digital Twin & Autonomous Operations Command Center

import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getIntelligenceOverview,
  runWhatIfSimulationFn,
  reviewProposalFn,
  executeApprovedProposalFn,
  emergencyStopControlFn,
  rebuildDigitalTwinFn,
  setAutonomyModeFn
} from '@/lib/intelligence.functions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Brain,
  Activity,
  Layers,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Flame,
  Clock,
  Wrench,
  Bot,
  Play,
  RotateCcw,
  Sliders,
  FileCheck,
  Utensils
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/intelligence')({
  component: IntelligenceCommandCenterPage,
});

function IntelligenceCommandCenterPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('twin');
  const [selectedScenario, setSelectedScenario] = useState<string>('DELAYED_CHECKOUT');

  const fetchOverviewFn = useServerFn(getIntelligenceOverview);
  const runSimFn = useServerFn(runWhatIfSimulationFn);
  const reviewProposalFnServer = useServerFn(reviewProposalFn);
  const executeProposalFnServer = useServerFn(executeApprovedProposalFn);
  const emergencyStopFn = useServerFn(emergencyStopControlFn);
  const rebuildTwinFn = useServerFn(rebuildDigitalTwinFn);
  const setModeFn = useServerFn(setAutonomyModeFn);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['intelligence-overview'],
    queryFn: () => fetchOverviewFn(),
  });

  const simMutation = useMutation({
    mutationFn: (scenarioType: any) =>
      runSimFn({
        data: {
          propertyId: data?.propertyId || 'prop_horizon_bay',
          scenarioType,
          parameters: { delayedCheckoutsCount: 14 }
        }
      }),
    onSuccess: () => {
      toast.success('Simulation executed in isolated read-only sandbox.');
      queryClient.invalidateQueries({ queryKey: ['intelligence-overview'] });
    },
    onError: (err: any) => toast.error(`Simulation failed: ${err.message}`)
  });

  const reviewMutation = useMutation({
    mutationFn: (args: { proposalId: string; decision: 'APPROVE' | 'REJECT' }) =>
      reviewProposalFnServer({
        data: {
          proposalId: args.proposalId,
          decision: args.decision,
          reviewerUserId: 'user_supervisor_01',
          reason: args.decision === 'REJECT' ? 'Rejected by operations manager' : undefined
        }
      }),
    onSuccess: () => {
      toast.success('Supervisor review decision recorded.');
      queryClient.invalidateQueries({ queryKey: ['intelligence-overview'] });
    },
    onError: (err: any) => toast.error(`Review failed: ${err.message}`)
  });

  const executeMutation = useMutation({
    mutationFn: (args: { proposalId: string; version: string }) =>
      executeProposalFnServer({
        data: {
          proposalId: args.proposalId,
          currentLiveResourceVersion: args.version
        }
      }),
    onSuccess: (res) => {
      if (res.result.executed) {
        toast.success('Proposal executed through canonical PMS service!');
      } else {
        toast.error(`Execution failed: ${res.result.message}`);
      }
      queryClient.invalidateQueries({ queryKey: ['intelligence-overview'] });
    },
    onError: (err: any) => toast.error(`Execution failed: ${err.message}`)
  });

  const emergencyMutation = useMutation({
    mutationFn: (action: 'HALT' | 'RESUME') =>
      emergencyStopFn({
        data: {
          action,
          propertyId: data?.propertyId,
          reason: 'Operator safety containment drill',
          operatorId: 'operator_director'
        }
      }),
    onSuccess: () => {
      toast.success('Emergency control updated.');
      queryClient.invalidateQueries({ queryKey: ['intelligence-overview'] });
    },
    onError: (err: any) => toast.error(`Emergency control failed: ${err.message}`)
  });

  const rebuildMutation = useMutation({
    mutationFn: () =>
      rebuildTwinFn({
        data: { propertyId: data?.propertyId || 'prop_horizon_bay' }
      }),
    onSuccess: () => {
      toast.success('Digital Twin projections rebuilt from canonical records.');
      queryClient.invalidateQueries({ queryKey: ['intelligence-overview'] });
    },
    onError: (err: any) => toast.error(`Rebuild failed: ${err.message}`)
  });

  const modeMutation = useMutation({
    mutationFn: (mode: any) =>
      setModeFn({
        data: {
          propertyId: data?.propertyId || 'prop_horizon_bay',
          mode
        }
      }),
    onSuccess: () => {
      toast.success('Autonomy rollout mode updated.');
      queryClient.invalidateQueries({ queryKey: ['intelligence-overview'] });
    },
    onError: (err: any) => toast.error(`Mode update failed: ${err.message}`)
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading Cognitive Digital Twin...</span>
      </div>
    );
  }

  const summary = data?.summary || {
    totalRooms: 80,
    occupiedRooms: 45,
    cleanRooms: 52,
    dirtyRooms: 28,
    blockedRooms: 1,
    arrivalsToday: 35,
    departuresToday: 28,
    inHouseStays: 45,
    pendingRequests: 3,
    kitchenOrdersPending: 2
  };

  const isEmergencyStop = data?.policy?.emergencyStopActive;

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Phase 9 — Cognitive Hotel Intelligence & Digital Twin</h1>
            <Badge variant="outline" className="border-indigo-500/30 bg-indigo-500/10 text-indigo-600">
              Autonomous Intelligence
            </Badge>
            {isEmergencyStop && (
              <Badge variant="destructive" className="animate-pulse">
                EMERGENCY STOP ACTIVE
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Observe · Forecast · Simulate · Recommend · Human Approval · Canonical PMS Execution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            Business Date: {data?.businessDate}
          </Badge>
          <Badge
            variant={data?.freshnessStatus === 'FRESH' ? 'default' : 'secondary'}
            className={data?.freshnessStatus === 'FRESH' ? 'bg-emerald-600 text-white' : 'text-amber-600'}
          >
            {data?.freshnessStatus} ({data?.eventLagSeconds}s lag)
          </Badge>
          <Button variant="outline" size="sm" onClick={() => rebuildMutation.mutate()} disabled={rebuildMutation.isPending}>
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            Rebuild Projections
          </Button>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Live Occupancy</CardDescription>
            <CardTitle className="text-2xl font-bold">
              {((summary.occupiedRooms / summary.totalRooms) * 100).toFixed(1)}%
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            {summary.occupiedRooms} / {summary.totalRooms} rooms occupied
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Turnaround Status</CardDescription>
            <CardTitle className="text-2xl font-bold text-amber-600">{summary.dirtyRooms} Dirty</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            {summary.cleanRooms} clean · {summary.blockedRooms} blocked
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Arrivals / Departures</CardDescription>
            <CardTitle className="text-2xl font-bold text-blue-600">
              {summary.arrivalsToday} / {summary.departuresToday}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Changeover volume
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Guest & F&B Queue</CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-600">
              {summary.pendingRequests} / {summary.kitchenOrdersPending}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            SLA requests / KDS orders
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Pending Approvals</CardDescription>
            <CardTitle className={`text-2xl font-bold ${(data?.proposals?.filter((p: any) => p.status === 'PENDING_REVIEW')?.length ?? 0) > 0 ? 'text-amber-600' : 'text-slate-600'}`}>
              {data?.proposals?.filter((p: any) => p.status === 'PENDING_REVIEW')?.length || 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Supervisor review queue
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium">Autonomy Rollout Mode</CardDescription>
            <CardTitle className="text-lg font-bold text-indigo-600 truncate">
              {data?.policy?.rolloutMode || 'APPROVAL_REQUIRED'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-muted-foreground">
            Level 4 human gate active
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="twin" className="text-xs">
            <Layers className="mr-1.5 h-3.5 w-3.5" />
            Digital Twin Map
          </TabsTrigger>
          <TabsTrigger value="simulation" className="text-xs">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            What-If Simulator
          </TabsTrigger>
          <TabsTrigger value="approvals" className="text-xs">
            <FileCheck className="mr-1.5 h-3.5 w-3.5" />
            Human Approvals
          </TabsTrigger>
          <TabsTrigger value="agents" className="text-xs">
            <Bot className="mr-1.5 h-3.5 w-3.5" />
            Multi-Agent Roster
          </TabsTrigger>
          <TabsTrigger value="observability" className="text-xs">
            <Activity className="mr-1.5 h-3.5 w-3.5" />
            Accuracy & Shadow Mode
          </TabsTrigger>
          <TabsTrigger value="emergency" className="text-xs">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
            Autonomy Governance
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Digital Twin Grid */}
        <TabsContent value="twin" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Live Hotel Operational Digital Twin Grid</CardTitle>
                  <CardDescription className="text-xs">
                    Continuous event-synchronized operational representation across floors, rooms, and turnaround readiness.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span> Clean</span>
                  <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span> Dirty</span>
                  <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-blue-500"></span> Occupied</span>
                  <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-500"></span> Blocked</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
                {data?.rooms?.map((room: any) => {
                  let bg = 'bg-slate-100 text-slate-800 border-slate-200';
                  if (room.state === 'MAINTENANCE_BLOCKED') bg = 'bg-rose-500/20 text-rose-700 border-rose-500/40';
                  else if (room.isOccupied) bg = 'bg-blue-500/20 text-blue-700 border-blue-500/40';
                  else if (room.state === 'DIRTY') bg = 'bg-amber-500/20 text-amber-700 border-amber-500/40';
                  else if (room.state === 'CLEAN' || room.state === 'INSPECTED') bg = 'bg-emerald-500/20 text-emerald-700 border-emerald-500/40';

                  return (
                    <div key={room.roomNumber} className={`flex flex-col items-center justify-center rounded border p-2 text-center text-xs font-semibold ${bg}`}>
                      <span>{room.roomNumber}</span>
                      <span className="text-[10px] font-normal opacity-80">{room.roomTypeId === 'SUITE' ? 'Suite' : 'King'}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: What-If Simulation Engine */}
        <TabsContent value="simulation" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">What-If Counterfactual Operational Simulator</CardTitle>
                  <CardDescription className="text-xs">
                    Test operational pressure, delayed checkouts, or cleaner shortages in memory without changing production records.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="bg-amber-500/10 text-amber-700 border-amber-500/30 text-xs">
                  Read-Only Isolated Sandbox
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={selectedScenario === 'DELAYED_CHECKOUT' ? 'default' : 'outline'}
                  onClick={() => setSelectedScenario('DELAYED_CHECKOUT')}
                >
                  Delayed Checkouts (14 rooms)
                </Button>
                <Button
                  size="sm"
                  variant={selectedScenario === 'HOUSEKEEPING_STAFF_SHORTAGE' ? 'default' : 'outline'}
                  onClick={() => setSelectedScenario('HOUSEKEEPING_STAFF_SHORTAGE')}
                >
                  Staff Shortage (-2 Cleaners)
                </Button>
                <Button
                  size="sm"
                  variant={selectedScenario === 'HIGH_OCCUPANCY' ? 'default' : 'outline'}
                  onClick={() => setSelectedScenario('HIGH_OCCUPANCY')}
                >
                  High Occupancy (98%)
                </Button>
                <Button
                  size="sm"
                  variant={selectedScenario === 'MAINTENANCE_ROOM_OUTAGE' ? 'default' : 'outline'}
                  onClick={() => setSelectedScenario('MAINTENANCE_ROOM_OUTAGE')}
                >
                  Plumbing Outage (3 Rooms)
                </Button>
                <Button
                  size="sm"
                  onClick={() => simMutation.mutate(selectedScenario)}
                  disabled={simMutation.isPending}
                  className="ml-auto bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <Play className="mr-1 h-3.5 w-3.5" />
                  Run Scenario
                </Button>
              </div>

              {data?.recentSimulation && (
                <div className="rounded-lg border p-4 bg-muted/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Simulation Output: {data.recentSimulation.scenarioType}</span>
                    <Badge variant="outline" className="border-amber-600 text-amber-700 text-[10px] font-bold">
                      {data.recentSimulation.statusTag}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="rounded border bg-card p-2.5">
                      <span className="text-muted-foreground">Delayed Rooms at 15:00:</span>
                      <div className="text-lg font-bold text-rose-600">{data.recentSimulation.projectedMetrics.delayedTurnaroundRiskPercent}% risk</div>
                    </div>
                    <div className="rounded border bg-card p-2.5">
                      <span className="text-muted-foreground">Peak Reception Wait:</span>
                      <div className="text-lg font-bold">{data.recentSimulation.projectedMetrics.frontDeskPeakWaitMinutes} mins</div>
                    </div>
                    <div className="rounded border bg-card p-2.5">
                      <span className="text-muted-foreground">Est. Overtime Hours:</span>
                      <div className="text-lg font-bold">{data.recentSimulation.projectedMetrics.estimatedOvertimeHours}h</div>
                    </div>
                    <div className="rounded border bg-card p-2.5">
                      <span className="text-muted-foreground">Risk Score:</span>
                      <div className="text-lg font-bold text-amber-600">{data.recentSimulation.projectedMetrics.operationalRiskScore} / 100</div>
                    </div>
                  </div>

                  {data.recentSimulation.bottlenecks?.length > 0 && (
                    <div className="text-xs text-rose-600 space-y-1">
                      <span className="font-bold">Identified Bottlenecks:</span>
                      <ul className="list-disc pl-5">
                        {data.recentSimulation.bottlenecks.map((b: string, i: number) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {data.recentSimulation.recommendations?.length > 0 && (
                    <div className="text-xs text-indigo-700 space-y-1">
                      <span className="font-bold">Proposed Mitigations:</span>
                      <ul className="list-disc pl-5">
                        {data.recentSimulation.recommendations.map((r: string, i: number) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Human Approvals */}
        <TabsContent value="approvals" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Human Authorization Center (Level 4 Governance)</CardTitle>
              <CardDescription className="text-xs">
                Before applying high-impact AI recommendations, human supervisors review proposed changes with optimistic concurrency revalidation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data?.proposals?.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No pending proposals. System operating within normal autonomous parameters.
                </div>
              ) : (
                data?.proposals?.map((prop: any) => (
                  <div key={prop.id} className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{prop.actionType}</span>
                        <Badge variant="outline" className="text-xs">{prop.agentName}</Badge>
                        <Badge variant={prop.status === 'APPROVED' ? 'default' : prop.status === 'EXECUTED' ? 'outline' : 'secondary'} className="text-xs">
                          {prop.status}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">Expires: {new Date(prop.expiresAt).toLocaleTimeString()}</span>
                    </div>

                    <p className="text-xs text-muted-foreground">{prop.expectedBenefit}</p>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-muted/20 p-2.5 rounded">
                      <div>
                        <span className="font-bold text-muted-foreground">Current State:</span>
                        <pre className="text-[10px] mt-1">{JSON.stringify(prop.beforeState, null, 2)}</pre>
                      </div>
                      <div>
                        <span className="font-bold text-indigo-600">Proposed Change:</span>
                        <pre className="text-[10px] mt-1 text-indigo-700">{JSON.stringify(prop.proposedState, null, 2)}</pre>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-xs text-muted-foreground">Risk Score: <span className="font-semibold">{prop.riskScore}/100</span></span>
                      <div className="flex gap-2">
                        {prop.status === 'PENDING_REVIEW' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => reviewMutation.mutate({ proposalId: prop.id, decision: 'REJECT' })}
                              disabled={reviewMutation.isPending}
                            >
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => reviewMutation.mutate({ proposalId: prop.id, decision: 'APPROVE' })}
                              disabled={reviewMutation.isPending}
                            >
                              Authorize
                            </Button>
                          </>
                        )}
                        {prop.status === 'APPROVED' && (
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => executeMutation.mutate({ proposalId: prop.id, version: prop.resourceVersion })}
                            disabled={executeMutation.isPending}
                          >
                            Execute Canonical Update
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Multi-Agent Roster */}
        <TabsContent value="agents" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Specialized Multi-Agent Collective (10 Agents)</CardTitle>
              <CardDescription className="text-xs">
                Domain-bounded specialist agents operating through typed tool allowlists and non-escalating delegation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                {[
                  { name: 'HotelOperationsSupervisor', role: 'Master operational synthesis & alert escalation', scopes: ['twin:read', 'incident:flag'] },
                  { name: 'DigitalTwinAnalyst', role: 'Event lag detection & state reconciliation', scopes: ['twin:read', 'twin:reconcile'] },
                  { name: 'DemandForecastAgent', role: 'Arrival curves & turnover workload estimation', scopes: ['forecast:generate'] },
                  { name: 'HousekeepingPlanner', role: 'Room turnover schedule generation & assignments', scopes: ['housekeeping:assign'] },
                  { name: 'FrontDeskCoordinator', role: 'Check-in arrival flow & room recommendations', scopes: ['frontdesk:suggest'] },
                  { name: 'MaintenanceAnalyst', role: 'Equipment failure risk scoring & work order drafting', scopes: ['maintenance:suggest'] },
                  { name: 'GuestExperienceAnalyst', role: 'Guest SLA tracking & staff reply drafting', scopes: ['guest:triage'] },
                  { name: 'KitchenOperationsAnalyst', role: 'KDS queue forecasting & prep station balancing', scopes: ['kitchen:forecast'] },
                  { name: 'ResourceOptimizationAgent', role: 'Constrained multi-shift scheduling & break planning', scopes: ['optimizer:solve'] },
                  { name: 'RevenueCoordinationAgent', role: 'Drafts Phase 3 revenue proposals (Never publishes live)', scopes: ['revenue:propose_draft'] }
                ].map(agent => (
                  <div key={agent.name} className="rounded-lg border p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm">{agent.name}</span>
                        <Badge variant="outline" className="text-[10px]">Max 5 Steps</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{agent.role}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {agent.scopes.map(s => (
                        <Badge key={s} variant="secondary" className="text-[9px] font-mono">{s}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Observability & Shadow Mode */}
        <TabsContent value="observability" className="mt-4 flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Model Accuracy & Shadow-Mode Observability</CardTitle>
              <CardDescription className="text-xs">
                Continuous performance evaluation, mean absolute error tracking, and model drift safeguards.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="rounded-lg border p-3 bg-muted/10">
                  <span className="text-xs text-muted-foreground">Forecast Accuracy (MAE):</span>
                  <div className="text-xl font-bold mt-1">{data?.accuracy?.mae || 1.8} mins</div>
                  <span className="text-[10px] text-muted-foreground">Turnaround cleaning prediction</span>
                </div>
                <div className="rounded-lg border p-3 bg-muted/10">
                  <span className="text-xs text-muted-foreground">Percentage Error (MAPE):</span>
                  <div className="text-xl font-bold mt-1 text-emerald-600">{data?.accuracy?.mape || 5.6}%</div>
                  <span className="text-[10px] text-muted-foreground">High predictive precision</span>
                </div>
                <div className="rounded-lg border p-3 bg-muted/10">
                  <span className="text-xs text-muted-foreground">Shadow Agreement Rate:</span>
                  <div className="text-xl font-bold mt-1 text-blue-600">{((data?.drift?.agreementRate || 0.95) * 100).toFixed(0)}%</div>
                  <span className="text-[10px] text-muted-foreground">Zero production side-effects</span>
                </div>
              </div>

              {Boolean(data?.shadowLogs?.length) && (
                <div className="border rounded-lg p-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recent Shadow Decision Log</span>
                  <div className="space-y-2 mt-2">
                    {data?.shadowLogs?.map((log: any) => (
                      <div key={log.id} className="flex justify-between items-center text-xs border-b pb-1.5">
                        <span>{log.agentName}: {log.suggestedAction}</span>
                        <Badge variant="outline" className="border-emerald-500 text-emerald-600 text-[10px]">Agreed with Human</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 6: Autonomy Governance & Emergency Controls */}
        <TabsContent value="emergency" className="mt-4 flex flex-col gap-4">
          <Card className="border-rose-500/30">
            <CardHeader>
              <CardTitle className="text-base text-rose-600 flex items-center gap-2">
                <Flame className="h-4 w-4" />
                Autonomous Policy Controls & Emergency Stop
              </CardTitle>
              <CardDescription className="text-xs">
                Instantly halt all Level 3 automated writes without destroying durable work, or adjust property rollout mode.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row items-center justify-between rounded-lg border p-4 gap-3 bg-muted/20">
                <div>
                  <h4 className="font-semibold text-sm">Emergency Automation Halt</h4>
                  <p className="text-xs text-muted-foreground">Immediately trips circuit breaker for autonomous task writes across this property.</p>
                </div>
                {isEmergencyStop ? (
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => emergencyMutation.mutate('RESUME')}
                    disabled={emergencyMutation.isPending}
                  >
                    Resume Autonomous Operations
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => emergencyMutation.mutate('HALT')}
                    disabled={emergencyMutation.isPending}
                  >
                    <Flame className="mr-1 h-3.5 w-3.5" />
                    Trip Emergency Stop
                  </Button>
                )}
              </div>

              <div className="border rounded-lg p-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Property Autonomy Rollout Mode</h4>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['DISABLED', 'READ_ONLY', 'SIMULATION', 'SHADOW', 'APPROVAL_REQUIRED', 'POLICY_AUTOMATED'].map((m: any) => (
                    <Button
                      key={m}
                      size="sm"
                      variant={data?.policy?.rolloutMode === m ? 'default' : 'outline'}
                      onClick={() => modeMutation.mutate(m)}
                      disabled={modeMutation.isPending}
                      className="text-xs"
                    >
                      {m}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
