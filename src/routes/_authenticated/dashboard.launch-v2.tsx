// AI HOTEL OS — PHASE 7 V2
// Enterprise Hotel Implementation, Migration Studio, Zero-Loss Cutover & Command Center V2
import { createFileRoute } from '@tanstack/react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  getLaunchV2Overview,
  reviewAiMapping,
  advanceWarRoomCheckpoint,
} from '@/lib/launch-v2.functions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Rocket,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Lock,
  Layers,
  Sparkles,
  Building,
  Key,
  Database,
  Radio,
  FileCheck2,
  LifeBuoy,
  CreditCard,
  Cpu,
} from 'lucide-react';

export const Route = createFileRoute('/_authenticated/dashboard/launch-v2')({
  component: LaunchV2CommandCenterPage,
});

function LaunchV2CommandCenterPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('war-room');

  const fetchOverviewFn = useServerFn(getLaunchV2Overview);
  const reviewAiMappingFn = useServerFn(reviewAiMapping);
  const advanceWarRoomCheckpointFn = useServerFn(advanceWarRoomCheckpoint);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['launch-v2-overview'],
    queryFn: () => fetchOverviewFn(),
  });

  const reviewMappingMutation = useMutation({
    mutationFn: (args: { suggestionId: string; action: 'ACCEPT' | 'REJECT' | 'OVERRIDE' }) =>
      reviewAiMappingFn({
        data: {
          ...args,
          reviewerName: 'Lead Systems Architect',
          reviewerRole: 'OPERATIONS_ENGINEER',
        },
      }),
    onSuccess: () => {
      toast.success('Mapping review applied');
      queryClient.invalidateQueries({ queryKey: ['launch-v2-overview'] });
    },
  });

  const advanceWarRoomMutation = useMutation({
    mutationFn: (propertyId: string) =>
      advanceWarRoomCheckpointFn({
        data: { propertyId },
      }),
    onSuccess: () => {
      toast.success('Advanced War Room checkpoint');
      queryClient.invalidateQueries({ queryKey: ['launch-v2-overview'] });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-96 items-center justify-center space-x-2 text-muted-foreground">
        <RefreshCw className="h-6 w-6 animate-spin text-primary" />
        <span>Loading Enterprise Launch Command Center V2...</span>
      </div>
    );
  }

  const {
    propertyId,
    assessment,
    mappings,
    inventoryAudits,
    takeover,
    certSuite,
    gatekeeper,
    warRoom,
    recommendations,
    tickets,
    auditTrail,
  } = data;

  return (
    <div className="space-y-6 p-6">
      {/* Top Banner */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-extrabold tracking-tight">Enterprise Launch Command Center V2</h1>
            <Badge variant="outline" className="border-primary/50 text-primary">
              Phase 7 V2 Ultimate
            </Badge>
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              Zero-Loss Cutover Ready
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Multi-Pass Delta Migration · Per-Stay-Date Inventory Balancing · Single-Writer Distribution Takeover · 9 AI Advisory Supervisors
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            size="sm"
            className="gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-700 hover:to-teal-700"
            onClick={() => advanceWarRoomMutation.mutate(propertyId)}
            disabled={advanceWarRoomMutation.isPending || warRoom?.isCompleted}
          >
            <Rocket className="h-4 w-4" />
            {warRoom?.isCompleted ? 'Cutover Complete' : 'Advance War Room Checkpoint'}
          </Button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 h-auto gap-2 bg-muted/60 p-1">
          <TabsTrigger value="war-room" className="gap-2">
            <Rocket className="h-4 w-4" /> War Room Live
          </TabsTrigger>
          <TabsTrigger value="assessment" className="gap-2">
            <Building className="h-4 w-4" /> Assessment
          </TabsTrigger>
          <TabsTrigger value="migration" className="gap-2">
            <Database className="h-4 w-4" /> AI Mapping
          </TabsTrigger>
          <TabsTrigger value="inventory" className="gap-2">
            <Layers className="h-4 w-4" /> Equilibrium
          </TabsTrigger>
          <TabsTrigger value="takeover" className="gap-2">
            <Radio className="h-4 w-4" /> Takeover
          </TabsTrigger>
          <TabsTrigger value="gatekeeper" className="gap-2">
            <ShieldCheck className="h-4 w-4" /> 13 Gates
          </TabsTrigger>
          <TabsTrigger value="ai-supervisor" className="gap-2">
            <Cpu className="h-4 w-4" /> AI Supervisors
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: War Room Live */}
        <TabsContent value="war-room" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">Cutover State Machine & Checkpoints</CardTitle>
                    <CardDescription>
                      Commander: {warRoom?.commander || 'Lead Engineer'} · Phase: <Badge>{warRoom?.currentPhase}</Badge>
                    </CardDescription>
                  </div>
                  {warRoom?.isCompleted ? (
                    <Badge className="bg-emerald-600 text-white">LIVE ACTIVATION COMPLETE</Badge>
                  ) : (
                    <Badge variant="outline" className="border-amber-500 text-amber-500">IN FLIGHT</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {warRoom?.checkpoints.map((cp) => (
                    <div
                      key={cp.stepIndex}
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        cp.status === 'COMPLETED'
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : cp.status === 'RUNNING'
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-border/40 bg-muted/20 opacity-60'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            cp.status === 'COMPLETED'
                              ? 'bg-emerald-500 text-white'
                              : cp.status === 'RUNNING'
                              ? 'bg-primary text-primary-foreground animate-pulse'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {cp.stepIndex}
                        </div>
                        <div>
                          <div className="font-semibold text-sm">{cp.name}</div>
                          <div className="text-xs text-muted-foreground">Phase: {cp.phase}</div>
                        </div>
                      </div>
                      <Badge
                        variant={
                          cp.status === 'COMPLETED'
                            ? 'default'
                            : cp.status === 'RUNNING'
                            ? 'secondary'
                            : 'outline'
                        }
                      >
                        {cp.status}
                      </Badge>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                    War Room Live Event Stream
                  </h4>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 p-3 rounded-md bg-black/40 font-mono text-xs text-muted-foreground">
                    {warRoom?.logs.map((log, i) => (
                      <div key={i} className="flex space-x-2">
                        <span className="text-primary/70">{log.timestamp.slice(11, 19)}</span>
                        <span
                          className={
                            log.level === 'ERROR'
                              ? 'text-rose-400 font-bold'
                              : log.level === 'WARN'
                              ? 'text-amber-400'
                              : 'text-foreground'
                          }
                        >
                          [{log.level}] {log.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="h-4 w-4 text-emerald-500" />
                  Cutover Safety Guarantees
                </CardTitle>
                <CardDescription>Zero-loss invariants in effect</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="p-2.5 rounded bg-muted/40 border space-y-1">
                  <div className="font-bold text-foreground">Single-Writer Publisher Lock</div>
                  <div className="text-muted-foreground">
                    SiteMinder disconnected before AI Hotel OS ARI activation. Dual publishing impossible.
                  </div>
                </div>
                <div className="p-2.5 rounded bg-muted/40 border space-y-1">
                  <div className="font-bold text-foreground">Financial Opening Balances Isolated</div>
                  <div className="text-muted-foreground">
                    Historical stays set to read-only archive ($0 debits). No guest double charges.
                  </div>
                </div>
                <div className="p-2.5 rounded bg-muted/40 border space-y-1">
                  <div className="font-bold text-foreground">Post-Cutover Live Booking Protection</div>
                  <div className="text-muted-foreground">
                    {warRoom?.confirmedPostCutoverBookings.length || 0} post-cutover bookings tracked with rollback immunity.
                  </div>
                </div>
                <div className="p-2.5 rounded bg-muted/40 border space-y-1">
                  <div className="font-bold text-foreground">Recovery Decision Engine</div>
                  <div className="text-muted-foreground">
                    Controlled rollback or Forward-Fix governed by Lead Architect sign-off.
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: Implementation Assessment */}
        <TabsContent value="assessment" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Technical Assessment & Hardware Feasibility</CardTitle>
              <CardDescription>
                Property: {propertyId} · Current PMS: {assessment?.currentPms} · Current Channel Manager: {assessment?.currentChannelManager}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 border rounded bg-card">
                  <div className="text-xs text-muted-foreground">Room Count</div>
                  <div className="text-2xl font-bold">{assessment?.roomCount || 150}</div>
                </div>
                <div className="p-3 border rounded bg-card">
                  <div className="text-xs text-muted-foreground">Floors / Outlets</div>
                  <div className="text-2xl font-bold">{assessment?.floorCount} Floors / {assessment?.fnbOutletsCount} F&B</div>
                </div>
                <div className="p-3 border rounded bg-card">
                  <div className="text-xs text-muted-foreground">Network Bandwidth</div>
                  <div className="text-2xl font-bold">{assessment?.networkBandwidthMbps} Mbps</div>
                </div>
                <div className="p-3 border rounded bg-card">
                  <div className="text-xs text-muted-foreground">Assessed By</div>
                  <div className="text-sm font-semibold truncate">{assessment?.assessedBy}</div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-2">Requirement Classifications</h4>
                <div className="space-y-2">
                  {assessment?.requirements.map((req, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded bg-muted/20">
                      <div>
                        <div className="font-medium text-sm">{req.title}</div>
                        <div className="text-xs text-muted-foreground">Category: {req.category}</div>
                      </div>
                      <Badge
                        variant={
                          req.classification === 'SUPPORTED'
                            ? 'default'
                            : req.classification === 'UNSUPPORTED'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {req.classification}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: AI Mapping Studio */}
        <TabsContent value="migration" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI Entity Mapping Advisor & Prompt Injection Guard</CardTitle>
              <CardDescription>
                Advisory entity suggestions with confidence scores. Requires human verification before execution.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {mappings?.map((m) => (
                <div key={m.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg bg-card gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold bg-muted px-2 py-0.5 rounded">{m.sourceValue}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="font-mono text-sm font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {m.suggestedTargetValue}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {Math.round(m.confidenceScore * 100)}% Confidence
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">{m.reasoning}</div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Badge
                      variant={
                        m.status === 'ACCEPTED'
                          ? 'default'
                          : m.status === 'REJECTED'
                          ? 'destructive'
                          : 'outline'
                      }
                    >
                      {m.status}
                    </Badge>
                    {m.status === 'PENDING_REVIEW' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8"
                          onClick={() => reviewMappingMutation.mutate({ suggestionId: m.id, action: 'ACCEPT' })}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-rose-500"
                          onClick={() => reviewMappingMutation.mutate({ suggestionId: m.id, action: 'REJECT' })}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: Per-Stay-Date Inventory Equilibrium */}
        <TabsContent value="inventory" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Per-Stay-Date Inventory Equilibrium Audit</CardTitle>
              <CardDescription>
                Audits physical capacity vs confirmed reservations for every individual stay date.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {inventoryAudits?.map((aud, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded bg-card text-sm">
                    <div className="flex items-center space-x-3">
                      <div className="font-mono font-semibold">{aud.date}</div>
                      <Badge variant="outline">{aud.roomType}</Badge>
                      <div className="text-xs text-muted-foreground">
                        Cap: {aud.physicalCapacity} · Active: {aud.activeReservationsCount} · Avail: {aud.remainingAvailable}
                      </div>
                    </div>
                    <div>
                      {aud.isBalanced ? (
                        <Badge className="bg-emerald-600 text-white gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Balanced
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="gap-1">
                          <AlertTriangle className="h-3 w-3" /> Overbooked ({aud.delta})
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: Takeover Center */}
        <TabsContent value="takeover" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Single-Writer Distribution Takeover Center</CardTitle>
              <CardDescription>
                Channel: {takeover?.channelId} · Current Authoritative Owner: <Badge>{takeover?.currentOwner}</Badge>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 border rounded bg-muted/20 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Incumbent Legacy Manager:</span>
                  <span className="font-medium">{takeover?.incumbentManagerName}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Legacy Access Revoked:</span>
                  <span className="font-medium text-emerald-600">
                    {takeover?.revocationConfirmedByLegacy ? 'CONFIRMED' : 'PENDING'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Handover Completed At:</span>
                  <span className="font-mono text-xs">{takeover?.handoverCompletedAt || 'In progress'}</span>
                </div>
              </div>

              <div className="p-4 border rounded bg-card space-y-2">
                <h4 className="text-sm font-semibold">OTA Certification Status ({certSuite?.provider})</h4>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">
                    Contract Tests Passed: {certSuite?.passedTests} / {certSuite?.totalContractTests}
                  </div>
                  <Badge className="bg-emerald-600 text-white">{certSuite?.state}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: 13 Gates */}
        <TabsContent value="gatekeeper" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>13-Dimension Launch Readiness Gatekeeper</CardTitle>
                  <CardDescription>
                    Signed Off By: {gatekeeper?.signedOffBy || 'Pending'} · Status: <Badge>{gatekeeper?.overallReadiness}</Badge>
                  </CardDescription>
                </div>
                {gatekeeper?.overallReadiness === 'READY' && (
                  <Badge className="bg-emerald-600 text-white">ALL 13 GATES PASSED</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {gatekeeper?.dimensions.map((d) => (
                  <div key={d.id} className="flex items-center justify-between p-3 border rounded bg-card text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-muted-foreground">{d.id}</span>
                      <span className="font-medium">{d.name}</span>
                    </div>
                    <Badge variant={d.status === 'PASSED' ? 'default' : 'destructive'}>{d.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 7: AI Supervisors */}
        <TabsContent value="ai-supervisor" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>AI Implementation Supervisor & Bounded Advisory Fleet</CardTitle>
              <CardDescription>
                9 specialized autonomous advisors. Bounded authority: advisory only, cannot execute cutover or imports.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {recommendations?.map((r) => (
                <div key={r.id} className="p-4 border rounded-lg bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="font-mono text-xs">
                        {r.agentRole}
                      </Badge>
                      <h4 className="font-bold text-sm">{r.title}</h4>
                    </div>
                    <Badge variant={r.riskLevel === 'HIGH' ? 'destructive' : 'secondary'}>
                      {r.riskLevel} RISK
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.assessment}</p>
                  <div className="text-xs font-semibold text-primary">
                    Suggested Action: {r.suggestedAction}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
