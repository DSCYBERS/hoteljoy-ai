// AI HOTEL OS — PHASE 9 V2
// Cognitive Hotel Intelligence 2.0, Digital Twin, Constraint Optimization & Safe Autonomy

import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getIntelligenceV2OverviewFn,
  compareSimulationBranchesV2Fn,
  runConstraintOptimizationV2Fn,
  approveActionProposalV2Fn,
  rejectActionProposalV2Fn,
  executeActionProposalV2Fn,
  triggerEmergencyStopV2Fn,
  releaseEmergencyStopV2Fn,
  updateAutonomyPolicyV2Fn,
  queryDecisionMemoryV2Fn,
  rollbackModelV2Fn
} from '@/lib/intelligence-v2.functions';
import {
  PhysicalRoomV2,
  RiskSignalV2,
  ActionProposalV2,
  PropertyAutonomyPolicyV2,
  EmergencyStopRecordV2,
  AgentDescriptorV2,
  ModelRegistryEntryV2,
  PropertyKpiSummaryV2,
  ScenarioComparisonV2,
  OptimizationResultV2,
  DecisionMemoryEntryV2
} from '@/lib/intelligence-v2';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Brain,
  Activity,
  Layers,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Bot,
  Play,
  RotateCcw,
  Sliders,
  FileCheck,
  ShieldAlert,
  Database,
  Building2,
  Lock,
  Search,
  Check,
  X
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/intelligence-v2')({
  component: CognitiveIntelligenceV2Page,
});

interface IntelligenceV2OverviewResponse {
  propertyId: string;
  tenantId: string;
  businessDate: string;
  freshness: {
    status: string;
    eventLagSeconds: number;
    lastReconciledAt: string;
  };
  counts: {
    totalRooms: number;
    cleanRooms: number;
    dirtyRooms: number;
    maintenanceBlockedRooms: number;
    occupiedRooms: number;
    arrivalsCount: number;
    departuresCount: number;
    openMaintenanceTickets: number;
  };
  roomsSummary: PhysicalRoomV2[];
  activeSignals: RiskSignalV2[];
  proposals: ActionProposalV2[];
  policy: PropertyAutonomyPolicyV2;
  activeStops: EmergencyStopRecordV2[];
  agents: AgentDescriptorV2[];
  portfolioKpis: {
    properties: PropertyKpiSummaryV2[];
    portfolioAverageOccupancyPct: number;
    portfolioAverageAdr: number;
    portfolioAverageRevPar: number;
    portfolioAverageGss: number;
    totalOpenRisks: number;
  };
  models: ModelRegistryEntryV2[];
}

function CognitiveIntelligenceV2Page() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('twin');
  const [memoryQuery, setMemoryQuery] = useState('HVAC cooling failure');
  const [reviewerName, setReviewerName] = useState('duty_manager_claire');
  const [stopScope, setStopScope] = useState<'GLOBAL' | 'PROPERTY' | 'AGENT' | 'TOOL_CATEGORY'>('PROPERTY');
  const [stopReason, setStopReason] = useState('Precautionary maintenance audit');

  const fetchOverviewFn = useServerFn(getIntelligenceV2OverviewFn);
  const compareSimFn = useServerFn(compareSimulationBranchesV2Fn);
  const runOptimizerFn = useServerFn(runConstraintOptimizationV2Fn);
  const approveProposalFn = useServerFn(approveActionProposalV2Fn);
  const rejectProposalFn = useServerFn(rejectActionProposalV2Fn);
  const executeProposalFn = useServerFn(executeActionProposalV2Fn);
  const triggerStopFn = useServerFn(triggerEmergencyStopV2Fn);
  const releaseStopFn = useServerFn(releaseEmergencyStopV2Fn);
  const queryMemoryFn = useServerFn(queryDecisionMemoryV2Fn);
  const rollbackModelFn = useServerFn(rollbackModelV2Fn);

  const { data: overview, isLoading, refetch } = useQuery<IntelligenceV2OverviewResponse>({
    queryKey: ['intelligence-v2-overview'],
    queryFn: async () => {
      const res = await fetchOverviewFn();
      return res as IntelligenceV2OverviewResponse;
    },
  });

  const { data: simulationComparison, refetch: runSimulationComparison, isFetching: isSimulating } = useQuery<ScenarioComparisonV2>({
    queryKey: ['simulation-v2-compare'],
    queryFn: async () => {
      const res = await compareSimFn({ data: { propertyId: 'prop_grand_horizon', tenantId: 'tenant_grand_horizon', durationDays: 7 } });
      return res as ScenarioComparisonV2;
    },
    enabled: activeTab === 'simulation'
  });

  const { data: optimizationResult, refetch: runOptimization, isFetching: isOptimizing } = useQuery<OptimizationResultV2>({
    queryKey: ['constraint-optimization-v2'],
    queryFn: async () => {
      const res = await runOptimizerFn({ data: { propertyId: 'prop_grand_horizon', scheduleDate: '2026-11-20' } });
      return res as OptimizationResultV2;
    },
    enabled: activeTab === 'optimizer'
  });

  const { data: memoryResults, refetch: searchMemory, isFetching: isSearchingMemory } = useQuery<DecisionMemoryEntryV2[]>({
    queryKey: ['decision-memory', memoryQuery],
    queryFn: async () => {
      const res = await queryMemoryFn({ data: { query: memoryQuery, propertyId: 'prop_grand_horizon' } });
      return res as DecisionMemoryEntryV2[];
    },
    enabled: activeTab === 'radar'
  });

  // Mutations
  const approveMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      return approveProposalFn({ data: { proposalId, reviewerUserId: reviewerName } });
    },
    onSuccess: (res: any) => {
      if (res.success) {
        toast.success('Proposal approved successfully.');
        queryClient.invalidateQueries({ queryKey: ['intelligence-v2-overview'] });
      } else {
        toast.error(res.error || 'Failed to approve proposal.');
      }
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ proposalId, reason }: { proposalId: string; reason: string }) => {
      return rejectProposalFn({ data: { proposalId, reviewerUserId: reviewerName, reason } });
    },
    onSuccess: (res: any) => {
      if (res.success) {
        toast.success('Proposal rejected.');
        queryClient.invalidateQueries({ queryKey: ['intelligence-v2-overview'] });
      } else {
        toast.error(res.error || 'Failed to reject proposal.');
      }
    }
  });

  const executeMutation = useMutation({
    mutationFn: async (proposalId: string) => {
      const idempotencyKey = `exec_${proposalId}_${Date.now()}`;
      return executeProposalFn({ data: { proposalId, idempotencyKey, executorUserId: reviewerName } });
    },
    onSuccess: (res: any) => {
      if (res.success) {
        toast.success('Action dispatched to canonical hotel service.');
        queryClient.invalidateQueries({ queryKey: ['intelligence-v2-overview'] });
      } else {
        toast.error(res.error || 'Execution blocked or failed.');
      }
    }
  });

  const triggerEmergencyStopMutation = useMutation({
    mutationFn: async () => {
      return triggerStopFn({
        data: {
          scope: stopScope,
          targetId: stopScope === 'GLOBAL' ? 'ALL' : 'prop_grand_horizon',
          reason: stopReason,
          activatedBy: reviewerName
        }
      });
    },
    onSuccess: () => {
      toast.warning('Emergency Stop Activated!');
      queryClient.invalidateQueries({ queryKey: ['intelligence-v2-overview'] });
    }
  });

  const releaseEmergencyStopMutation = useMutation({
    mutationFn: async (stopId: string) => {
      return releaseStopFn({ data: { stopId, deactivatedBy: reviewerName } });
    },
    onSuccess: () => {
      toast.success('Emergency Stop Deactivated.');
      queryClient.invalidateQueries({ queryKey: ['intelligence-v2-overview'] });
    }
  });

  const rollbackModelMutation = useMutation({
    mutationFn: async (modelId: string) => {
      return rollbackModelFn({ data: { modelId } });
    },
    onSuccess: (res: any) => {
      if (res.success) {
        toast.success(`Model rolled back to version ${res.rolledBackToVersion}`);
        queryClient.invalidateQueries({ queryKey: ['intelligence-v2-overview'] });
      } else {
        toast.error(res.error || 'Rollback failed.');
      }
    }
  });

  if (isLoading || !overview) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-lg font-medium text-muted-foreground">Loading Cognitive Intelligence V2...</span>
      </div>
    );
  }

  const isEmergencyStopActive = overview.activeStops && overview.activeStops.length > 0;

  return (
    <div className="space-y-6 p-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Cognitive Hotel Intelligence 2.0</h1>
            <Badge variant="outline" className="border-indigo-500/40 bg-indigo-500/10 text-indigo-400">
              Phase 9 V2 Enterprise
            </Badge>
            {isEmergencyStopActive ? (
              <Badge variant="destructive" className="flex items-center gap-1">
                <ShieldAlert className="h-3 w-3" /> EMERGENCY STOP ACTIVE
              </Badge>
            ) : (
              <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Autonomy Guardrails Engaged
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Operational Digital Twin 2.0 · Counterfactual Simulation Lab · CP-SAT Constraint Optimizer · Safe Autonomy
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Refresh Twin
          </Button>

          {isEmergencyStopActive ? (
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-500 text-emerald-500 hover:bg-emerald-500/10"
              onClick={() => overview.activeStops[0] && releaseEmergencyStopMutation.mutate(overview.activeStops[0].stopId)}
            >
              Resume Autonomy
            </Button>
          ) : (
            <Button
              variant="destructive"
              size="sm"
              className="gap-1.5"
              onClick={() => triggerEmergencyStopMutation.mutate()}
            >
              <ShieldAlert className="h-4 w-4" /> Emergency Stop
            </Button>
          )}
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Twin Freshness</CardDescription>
            <CardTitle className="text-lg flex items-center gap-1.5 text-emerald-400">
              <Activity className="h-4 w-4" /> {overview.freshness.status}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            Lag: {overview.freshness.eventLagSeconds}s
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Physical Rooms</CardDescription>
            <CardTitle className="text-lg text-primary">
              {overview.counts.totalRooms} Units
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            {overview.counts.cleanRooms} Clean · {overview.counts.dirtyRooms} Dirty
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Safety Locks</CardDescription>
            <CardTitle className="text-lg text-amber-400 flex items-center gap-1">
              <Lock className="h-4 w-4" /> {overview.counts.maintenanceBlockedRooms}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            Maintenance Blocked
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Autonomy Level</CardDescription>
            <CardTitle className="text-lg text-blue-400">
              Level {overview.policy.autonomyLevel}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            {overview.policy.shadowModeEnabled ? 'Shadow Mode' : 'Human-Confirmed'}
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Active Risk Signals</CardDescription>
            <CardTitle className="text-lg text-rose-400 flex items-center gap-1">
              <AlertTriangle className="h-4 w-4" /> {overview.activeSignals.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            Operational Risk Radar
          </CardContent>
        </Card>

        <Card className="bg-card/50">
          <CardHeader className="p-3 pb-1">
            <CardDescription className="text-xs">Pending Proposals</CardDescription>
            <CardTitle className="text-lg text-purple-400 flex items-center gap-1">
              <FileCheck className="h-4 w-4" /> {overview.proposals.filter((p: ActionProposalV2) => p.status === 'SUBMITTED' || p.status === 'UNDER_REVIEW').length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground">
            Awaiting Review
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-6 h-auto p-1 bg-muted/40">
          <TabsTrigger value="twin" className="text-xs py-2 gap-1.5">
            <Building2 className="h-3.5 w-3.5" /> Digital Twin 2.0
          </TabsTrigger>
          <TabsTrigger value="simulation" className="text-xs py-2 gap-1.5">
            <Play className="h-3.5 w-3.5" /> Simulation Lab
          </TabsTrigger>
          <TabsTrigger value="optimizer" className="text-xs py-2 gap-1.5">
            <Sliders className="h-3.5 w-3.5" /> CP-SAT Optimizer
          </TabsTrigger>
          <TabsTrigger value="radar" className="text-xs py-2 gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" /> Risk Radar & Memory
          </TabsTrigger>
          <TabsTrigger value="approvals" className="text-xs py-2 gap-1.5">
            <FileCheck className="h-3.5 w-3.5" /> Action Approvals
          </TabsTrigger>
          <TabsTrigger value="control" className="text-xs py-2 gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Autonomy & Agents
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Digital Twin 2.0 */}
        <TabsContent value="twin" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Layers className="h-4 w-4 text-primary" /> Live Reconciled Room Map
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Versioned aggregate state continuously synchronized against authoritative events
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    Reconciled: {new Date(overview.freshness.lastReconciledAt).toLocaleTimeString()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {overview.roomsSummary.map((room: PhysicalRoomV2) => {
                    const isBlocked = room.state === 'MAINTENANCE_BLOCKED' || room.state === 'OUT_OF_ORDER';
                    const isClean = room.state === 'CLEAN' || room.state === 'INSPECTED';
                    return (
                      <div
                        key={room.roomNumber}
                        className={`p-2 rounded border text-xs flex flex-col justify-between h-20 transition-all ${
                          isBlocked
                            ? 'bg-rose-950/20 border-rose-500/40 text-rose-300'
                            : isClean
                            ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-950/20 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{room.roomNumber}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">v{room.aggregateVersion}</span>
                        </div>
                        <div className="text-[10px] truncate">
                          {room.state}
                        </div>
                        <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                          <span>Fl {room.floor}</span>
                          <span>{room.isOccupied ? 'Occupied' : 'Vacant'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Database className="h-4 w-4 text-primary" /> Event Projections & Integrity
                </CardTitle>
                <CardDescription className="text-xs">
                  Aggregate version out-of-order sequencer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-2.5 rounded bg-muted/30 border space-y-1.5">
                  <div className="flex justify-between font-medium">
                    <span>Sequencing Policy:</span>
                    <Badge variant="outline" className="text-[10px]">Per-Aggregate Monotonic</Badge>
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    Events arriving out-of-order are held in a sequence gap buffer and replayed in strict version order.
                  </p>
                </div>

                <div className="p-2.5 rounded bg-muted/30 border space-y-1.5">
                  <div className="flex justify-between font-medium">
                    <span>Temporal Snapshot As-Of:</span>
                    <span className="font-mono text-primary text-[11px]">{overview.businessDate}</span>
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    Zero future data leakage; simulations and evaluations reconstruct historical snapshots as of query time.
                  </p>
                </div>

                <div className="p-2.5 rounded bg-muted/30 border space-y-1.5">
                  <div className="flex justify-between font-medium">
                    <span>Active In-House Guests:</span>
                    <span className="font-semibold text-foreground">94 Guests</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Arrivals Expected:</span>
                    <span className="font-semibold text-foreground">{overview.counts.arrivalsCount}</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Departures Scheduled:</span>
                    <span className="font-semibold text-foreground">{overview.counts.departuresCount}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: Simulation Lab 2.0 */}
        <TabsContent value="simulation" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Brain className="h-4 w-4 text-purple-400" /> Counterfactual Simulation Lab 2.0
                    </CardTitle>
                    <Badge variant="destructive" className="font-mono text-[10px] tracking-wider">
                      SIMULATION — NOT APPLIED
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    Compares live baseline against Scenario Branches A, B, and C with mathematical isolation
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => runSimulationComparison()}
                  disabled={isSimulating}
                  className="gap-1.5"
                >
                  <RefreshCw className={`h-4 w-4 ${isSimulating ? 'animate-spin' : ''}`} /> Run Comparison
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {simulationComparison ? (
                <>
                  <div className="p-3 rounded-lg border border-purple-500/30 bg-purple-950/10 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-purple-300">Recommendation:</span>
                      <p className="text-xs text-muted-foreground mt-0.5">{simulationComparison.riskRewardSummary}</p>
                    </div>
                    <Badge variant="outline" className="border-purple-400 text-purple-300">
                      Best: {simulationComparison.recommendedBranch}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    {/* Baseline */}
                    <div className="p-3 rounded-lg border bg-card/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">BASELINE (Status Quo)</span>
                        <Badge variant="outline" className="text-[10px]">Actuals</Badge>
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Occupancy:</span>
                          <span className="font-mono text-foreground font-semibold">{simulationComparison.baseline.metrics.projectedOccupancyPct}%</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>ADR:</span>
                          <span className="font-mono text-foreground font-semibold">${simulationComparison.baseline.metrics.projectedAdr}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>RevPAR:</span>
                          <span className="font-mono text-foreground font-semibold">${simulationComparison.baseline.metrics.projectedRevPar}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Projected NOI:</span>
                          <span className="font-mono text-emerald-400 font-semibold">${simulationComparison.baseline.metrics.projectedNetOperatingIncome.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Wait Times:</span>
                          <span className="font-mono text-foreground">{simulationComparison.baseline.metrics.averageCheckInWaitMinutes}m</span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>GSS Score:</span>
                          <span className="font-mono text-foreground">{simulationComparison.baseline.metrics.guestSatisfactionScore}/100</span>
                        </div>
                      </div>
                    </div>

                    {/* Branches A, B, C */}
                    {simulationComparison.branches.map((b) => {
                      const isRecommended = b.branchId === simulationComparison.recommendedBranch;
                      return (
                        <div
                          key={b.branchId}
                          className={`p-3 rounded-lg border space-y-2 ${
                            isRecommended ? 'border-primary bg-primary/5' : 'bg-card/60'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs">{b.branchId}</span>
                            <Badge variant={isRecommended ? 'default' : 'outline'} className="text-[10px]">
                              {b.scenarioConfig.name}
                            </Badge>
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between text-muted-foreground">
                              <span>Occupancy:</span>
                              <span className="font-mono text-foreground font-semibold">{b.metrics.projectedOccupancyPct}%</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>ADR:</span>
                              <span className="font-mono text-foreground font-semibold">${b.metrics.projectedAdr}</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>RevPAR:</span>
                              <span className="font-mono text-foreground font-semibold">${b.metrics.projectedRevPar}</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>Projected NOI:</span>
                              <span className="font-mono text-emerald-400 font-semibold">${b.metrics.projectedNetOperatingIncome.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>Wait Times:</span>
                              <span className="font-mono text-foreground">{b.metrics.averageCheckInWaitMinutes}m</span>
                            </div>
                            <div className="flex justify-between text-muted-foreground">
                              <span>GSS Score:</span>
                              <span className="font-mono text-foreground">{b.metrics.guestSatisfactionScore}/100</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  Click 'Run Comparison' to compute counterfactual branches A, B, and C.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: CP-SAT Constraint Optimizer */}
        <TabsContent value="optimizer" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-primary" /> CP-SAT Constraint Scheduling Engine
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Deterministic shift boundaries, mandatory meal breaks, skill certification, and travel minimization
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => runOptimization()}
                  disabled={isOptimizing}
                  className="gap-1.5"
                >
                  <Play className={`h-4 w-4 ${isOptimizing ? 'animate-spin' : ''}`} /> Solve Schedule
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {optimizationResult ? (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="p-2.5 rounded border bg-muted/20">
                      <span className="text-[11px] text-muted-foreground">Solver Status:</span>
                      <p className="text-sm font-bold text-emerald-400">{optimizationResult.status}</p>
                    </div>
                    <div className="p-2.5 rounded border bg-muted/20">
                      <span className="text-[11px] text-muted-foreground">Tasks Scheduled:</span>
                      <p className="text-sm font-bold text-foreground">{optimizationResult.metrics.totalTasksScheduled}</p>
                    </div>
                    <div className="p-2.5 rounded border bg-muted/20">
                      <span className="text-[11px] text-muted-foreground">Fairness Variance:</span>
                      <p className="text-sm font-bold text-blue-400">{optimizationResult.metrics.fairnessVarianceScore}</p>
                    </div>
                    <div className="p-2.5 rounded border bg-muted/20">
                      <span className="text-[11px] text-muted-foreground">VIP Deadlines Met:</span>
                      <p className="text-sm font-bold text-emerald-400">{optimizationResult.metrics.vipDeadlinesMetPct}%</p>
                    </div>
                    <div className="p-2.5 rounded border bg-muted/20">
                      <span className="text-[11px] text-muted-foreground">Solver Duration:</span>
                      <p className="text-sm font-mono text-muted-foreground">{optimizationResult.solverDurationMs}ms</p>
                    </div>
                  </div>

                  {optimizationResult.hardConstraintViolations.length > 0 && (
                    <div className="p-3 rounded border border-rose-500/40 bg-rose-950/20 text-xs text-rose-300 space-y-1">
                      <div className="font-semibold flex items-center gap-1.5">
                        <ShieldAlert className="h-4 w-4" /> Safety Invariant Triggered:
                      </div>
                      {optimizationResult.hardConstraintViolations.map((v, i) => (
                        <p key={i}>• {v}</p>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Assigned Room Turnarounds
                    </h4>
                    <div className="border rounded-md divide-y text-xs">
                      {optimizationResult.assignments.map((asg) => (
                        <div key={asg.taskId} className="p-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono">Room {asg.roomNumber}</Badge>
                            <span className="font-medium text-foreground">Floor {asg.floor}</span>
                            <span className="text-muted-foreground">→ Assigned: {asg.workerName}</span>
                          </div>
                          <div className="flex items-center gap-3 text-muted-foreground font-mono">
                            <span>{Math.floor(asg.startMinutes / 60)}:{(asg.startMinutes % 60).toString().padStart(2, '0')} - {Math.floor(asg.endMinutes / 60)}:{(asg.endMinutes % 60).toString().padStart(2, '0')}</span>
                            <Badge variant="secondary" className="text-[10px]">Transit: {asg.transitMinutesFromPrevious}m</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-6 text-sm text-muted-foreground">
                  Click 'Solve Schedule' to execute the CP-SAT housekeeping allocator.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: Operational Risk Radar & Decision Memory */}
        <TabsContent value="radar" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-400" /> Operational Risk Radar Signals
                </CardTitle>
                <CardDescription className="text-xs">
                  Continuous scanning for SLA breaches, recurring maintenance, and life safety anomalies
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {overview.activeSignals.map((sig: RiskSignalV2) => (
                  <div key={sig.signalId} className="p-3 rounded border border-rose-500/30 bg-card/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant={sig.severity === 'CRITICAL' ? 'destructive' : 'outline'} className="text-[10px]">
                          {sig.severity}
                        </Badge>
                        <span className="font-bold text-foreground">{sig.title}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground">{new Date(sig.detectedAt).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-muted-foreground">{sig.description}</p>
                    {sig.recommendedAction && (
                      <div className="p-2 rounded bg-muted/30 text-[11px] text-foreground">
                        <span className="font-semibold text-primary">Action:</span> {sig.recommendedAction}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Database className="h-4 w-4 text-blue-400" /> Operational Decision Memory
                </CardTitle>
                <CardDescription className="text-xs">
                  Historical organizational playbooks & evaluated outcomes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={memoryQuery}
                    onChange={(e) => setMemoryQuery(e.target.value)}
                    placeholder="Search past decision memory..."
                    className="flex-1 px-3 py-1.5 text-xs bg-muted/30 border rounded"
                  />
                  <Button size="sm" onClick={() => searchMemory()} disabled={isSearchingMemory} className="gap-1 text-xs">
                    <Search className="h-3.5 w-3.5" /> Search
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {memoryResults && memoryResults.map((dec: DecisionMemoryEntryV2) => (
                    <div key={dec.decisionId} className="p-3 rounded border bg-card/60 text-xs space-y-1.5">
                      <div className="flex items-center justify-between font-semibold">
                        <span>{dec.problemDescription}</span>
                        <Badge variant="outline" className="text-[10px]">{dec.category}</Badge>
                      </div>
                      <p className="text-muted-foreground"><span className="font-medium text-foreground">Action Taken:</span> {dec.actionTaken}</p>
                      {dec.evaluatedOutcome && (
                        <div className="p-1.5 rounded bg-emerald-950/20 text-emerald-300 text-[11px] flex justify-between">
                          <span>Result: {dec.evaluatedOutcome.wasSuccessful ? 'Successful' : 'Unresolved'}</span>
                          <span>Cost: ${dec.evaluatedOutcome.costIncurred} · SLA Restored: {dec.evaluatedOutcome.slaRestoredMinutes}m</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 5: Human Approval Center */}
        <TabsContent value="approvals" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-purple-400" /> Human Approval & Action Dispatcher
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Formal proposal lifecycle with Two-Person Rule verification, evidence binding, and optimistic concurrency check
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">Reviewer User:</span>
                  <input
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    className="px-2 py-1 bg-muted/30 border rounded text-xs"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {overview.proposals.map((prop: ActionProposalV2) => (
                <div key={prop.proposalId} className="p-4 rounded-lg border bg-card/60 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant={prop.riskTier === 'HIGH' || prop.riskTier === 'CRITICAL' ? 'destructive' : 'outline'}>
                        {prop.riskTier} RISK
                      </Badge>
                      <span className="text-sm font-bold text-foreground">{prop.title}</span>
                      <span className="text-muted-foreground font-mono text-[11px]">({prop.proposalId})</span>
                    </div>
                    <Badge variant="secondary" className="font-mono">
                      {prop.status}
                    </Badge>
                  </div>

                  <p className="text-muted-foreground">{prop.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2.5 rounded bg-muted/20 border text-[11px]">
                    <div>
                      <span className="font-semibold text-foreground">Initiator:</span> {prop.createdByUser}
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">Target Aggregate:</span> {prop.targetAggregateId} (v{prop.targetAggregateVersion})
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">Confidence:</span> {Math.round(prop.evidencePackage.confidenceScore * 100)}%
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="text-[11px] text-muted-foreground">
                      Expires: {new Date(prop.expiresAt).toLocaleTimeString()}
                    </div>

                    <div className="flex items-center gap-2">
                      {prop.status === 'SUBMITTED' && (
                        <>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => rejectMutation.mutate({ proposalId: prop.proposalId, reason: 'Rejected by supervisor' })}
                            className="gap-1 h-7 text-xs"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => approveMutation.mutate(prop.proposalId)}
                            className="gap-1 h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve (Two-Person Check)
                          </Button>
                        </>
                      )}

                      {prop.status === 'APPROVED' && (
                        <Button
                          size="sm"
                          onClick={() => executeMutation.mutate(prop.proposalId)}
                          className="gap-1 h-7 text-xs"
                        >
                          <Play className="h-3.5 w-3.5" /> Dispatch Canonical Execution
                        </Button>
                      )}

                      {prop.status === 'EXECUTED' && (
                        <Badge variant="outline" className="border-emerald-500 text-emerald-400">
                          Dispatched & Applied
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: Autonomy & Safety Control Plane */}
        <TabsContent value="control" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Autonomy Mode & Policy Control
                </CardTitle>
                <CardDescription className="text-xs">
                  Operational autonomy tiers (0 to 4) and safety budgets
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="p-3 rounded border bg-card/60 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-foreground">Autonomy Tier:</span>
                    <Badge variant="outline">Level {overview.policy.autonomyLevel}: Human-Confirmed</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-foreground">Shadow Mode:</span>
                    <Badge variant={overview.policy.shadowModeEnabled ? 'secondary' : 'outline'}>
                      {overview.policy.shadowModeEnabled ? 'ACTIVE (Zero Live Writes)' : 'OFF'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-foreground">Max Auto-Spend:</span>
                    <span className="font-mono">${overview.policy.maxAutoExecuteSpendUsd}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-foreground">Two-Person Rule:</span>
                    <span className="text-emerald-400 font-semibold">Enforced for High/Critical</span>
                  </div>
                </div>

                <div className="p-3 rounded border border-rose-500/30 bg-rose-950/10 space-y-2">
                  <span className="font-bold text-rose-300 flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4" /> Scoped Emergency Stop Controller
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={stopScope}
                      onChange={(e) => setStopScope(e.target.value as any)}
                      className="px-2 py-1 bg-muted/40 border rounded text-xs"
                    >
                      <option value="PROPERTY">Property Scope</option>
                      <option value="ORGANIZATION">Organization Scope</option>
                      <option value="AGENT">Agent Scope</option>
                      <option value="TOOL_CATEGORY">Tool Scope</option>
                      <option value="GLOBAL">Global Halt</option>
                    </select>
                    <input
                      type="text"
                      value={stopReason}
                      onChange={(e) => setStopReason(e.target.value)}
                      placeholder="Reason for stop"
                      className="px-2 py-1 bg-muted/40 border rounded text-xs"
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => triggerEmergencyStopMutation.mutate()}
                    className="w-full text-xs"
                  >
                    Activate Emergency Stop (&lt;100ms Halt)
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Bot className="h-4 w-4 text-purple-400" /> 11-Agent Registry & Model Observability
                </CardTitle>
                <CardDescription className="text-xs">
                  Zero raw SQL privileges · Non-escalating delegation · Rollback support
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {overview.agents.map((ag: AgentDescriptorV2) => (
                    <div key={ag.role} className="p-2 rounded border bg-card/60 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-foreground">{ag.role}</span>
                        <div className="text-[10px] text-muted-foreground truncate max-w-xs">{ag.description}</div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="text-[10px] font-mono">${ag.maxDailyBudgetUsd}/day</Badge>
                        <div className="text-[10px] text-muted-foreground">{ag.maxCallsPerMinute} calls/m</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-3 space-y-2">
                  <span className="font-semibold text-foreground text-xs">ML Model Registry:</span>
                  {overview.models.map((mod: ModelRegistryEntryV2) => (
                    <div key={mod.modelId} className="p-2 rounded border bg-muted/20 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold">{mod.modelName}</span>
                        <span className="text-[10px] text-muted-foreground ml-1.5 font-mono">v{mod.version}</span>
                        <div className="text-[10px] text-muted-foreground">MAE: {mod.accuracyMetrics.mae} · RMSE: {mod.accuracyMetrics.rmse}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px]">{mod.stage}</Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => rollbackModelMutation.mutate(mod.modelId)}
                          className="h-6 text-[10px] gap-1"
                        >
                          <RotateCcw className="h-3 w-3" /> Rollback
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
