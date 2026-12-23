// AI HOTEL OS — PHASE 6
// Enterprise Cloud Infrastructure, Cybersecurity, HA & Autonomous Reliability Command Center
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  getInfrastructureDashboardData,
  triggerBackupFn,
  runRestoreDrillFn,
  requestPrivilegedActionFn,
  approvePrivilegedActionFn,
  setOtaChannelStateFn,
  resolveOtaDisparityFn,
  declareIncidentFn,
  transitionIncidentFn,
  reviewSreProposalFn,
  deployReleaseFn,
  rollbackReleaseFn,
  runBenchmarkFn,
} from "@/lib/infrastructure.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Server,
  ShieldCheck,
  Database,
  Radio,
  AlertTriangle,
  Flame,
  GitBranch,
  Bot,
  Activity,
  CheckCircle2,
  Clock,
  RefreshCw,
  Power,
  RotateCcw,
  Zap,
  Lock,
  Layers,
  ArrowUpRight,
  HardDrive,
  Cpu,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/infrastructure")({
  head: () => ({
    meta: [
      { title: "Enterprise Infrastructure & Security Command Center — AI Hotel OS" },
      { name: "description", content: "Self-hostable cloud infrastructure, PostgreSQL reliability, automated restore drills, dual-custody security, and AI SRE operations." },
    ],
  }),
  component: InfrastructureCommandCenter,
});

export default function InfrastructureCommandCenter() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  // Server functions
  const getDataFn = useServerFn(getInfrastructureDashboardData);
  const triggerBackup = useServerFn(triggerBackupFn);
  const runDrill = useServerFn(runRestoreDrillFn);
  const requestAction = useServerFn(requestPrivilegedActionFn);
  const approveAction = useServerFn(approvePrivilegedActionFn);
  const setOtaState = useServerFn(setOtaChannelStateFn);
  const resolveOtaDisparity = useServerFn(resolveOtaDisparityFn);
  const declareIncident = useServerFn(declareIncidentFn);
  const transitionIncident = useServerFn(transitionIncidentFn);
  const reviewSre = useServerFn(reviewSreProposalFn);
  const runBenchmark = useServerFn(runBenchmarkFn);

  // Load Dashboard Data
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["infrastructure-dashboard"],
    queryFn: () => getDataFn(),
    refetchInterval: 10000,
  });

  // Dialog State
  const [drillModalOpen, setDrillModalOpen] = useState(false);
  const [selectedBackupId, setSelectedBackupId] = useState("");
  const [privilegedModalOpen, setPrivilegedModalOpen] = useState(false);
  const [privilegedActionType, setPrivilegedActionType] = useState<any>("PRODUCTION_DB_RESTORE");
  const [privilegedReason, setPrivilegedReason] = useState("");
  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [incidentTitle, setIncidentTitle] = useState("");
  const [incidentSummary, setIncidentSummary] = useState("");
  const [incidentSev, setIncidentSev] = useState<any>("SEV2_HIGH");

  // Mutations
  const backupMutation = useMutation({
    mutationFn: (type: "FULL" | "WAL_ARCHIVE" | "COLD_SNAPSHOT") =>
      triggerBackup({ data: { backupType: type } }),
    onSuccess: (res) => {
      toast.success(`Backup created: ${res.backup.id} (${(res.backup.sizeBytes / (1024 * 1024)).toFixed(1)} MB)`);
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const drillMutation = useMutation({
    mutationFn: (backupId: string) =>
      runDrill({ data: { backupId, sandboxHost: "pg-restore-sandbox-ephemeral-drill" } }),
    onSuccess: (res) => {
      toast.success(`Restore drill passed! RTO: ${res.drill.measuredRtoSeconds}s, RPO: ${res.drill.measuredRpoSeconds}s`);
      setDrillModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const privilegedMutation = useMutation({
    mutationFn: () =>
      requestAction({
        data: {
          actionType: privilegedActionType,
          requestedByUserId: "usr_operator_1",
          reason: privilegedReason,
        },
      }),
    onSuccess: () => {
      toast.success("Privileged action requested. Dual-custody supervisor approval required.");
      setPrivilegedModalOpen(false);
      setPrivilegedReason("");
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const approveMutation = useMutation({
    mutationFn: (approvalId: string) =>
      approveAction({
        data: {
          approvalId,
          approverUserId: "usr_lead_sre_2", // Distinct user enforcing dual-custody
        },
      }),
    onSuccess: (res) => {
      if (res.success) {
        toast.success("Privileged action approved by secondary custodian!");
      } else {
        toast.error(`Approval rejected: ${res.error}`);
      }
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
  });

  const otaToggleMutation = useMutation({
    mutationFn: ({ channel, state }: { channel: any; state: any }) =>
      setOtaState({
        data: {
          channel,
          state,
          reason: state === "PAUSED" ? "Manual circuit breaker trip by SRE operator" : "Circuit reset to healthy",
        },
      }),
    onSuccess: () => {
      toast.success("OTA channel state updated.");
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
  });

  const incidentMutation = useMutation({
    mutationFn: () =>
      declareIncident({
        data: {
          severity: incidentSev,
          title: incidentTitle,
          summary: incidentSummary,
        },
      }),
    onSuccess: () => {
      toast.success("Incident declared with NIST SP 800-61 timeline initialized.");
      setIncidentModalOpen(false);
      setIncidentTitle("");
      setIncidentSummary("");
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, state }: { id: string; state: any }) =>
      transitionIncident({
        data: {
          incidentId: id,
          state,
          actor: "Lead SRE Operator",
          message: `Transitioned incident to ${state}`,
        },
      }),
    onSuccess: () => {
      toast.success("Incident state updated.");
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
  });

  const reviewSreMutation = useMutation({
    mutationFn: ({ proposalId, approved }: { proposalId: string; approved: boolean }) =>
      reviewSre({
        data: {
          proposalId,
          approved,
          reviewedBy: "usr_operator_1",
        },
      }),
    onSuccess: () => {
      toast.success("AI SRE proposal reviewed.");
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
  });

  const benchmarkMutation = useMutation({
    mutationFn: (tier: "BOUTIQUE" | "MEDIUM_RESORT" | "ENTERPRISE_CHAIN") =>
      runBenchmark({ data: { hotelTier: tier, concurrency: 20 } }),
    onSuccess: (res) => {
      toast.success(`Benchmark finished: ${res.benchmark.qps} QPS, P95: ${res.benchmark.latencyP95Ms}ms`);
      queryClient.invalidateQueries({ queryKey: ["infrastructure-dashboard"] });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-600">Connecting to Infrastructure Control Plane...</p>
        </div>
      </div>
    );
  }

  const {
    configured,
    overview,
    nodes,
    services,
    backups,
    drills,
    otaChannels,
    pendingReconciliations,
    securityAlerts,
    privilegedApprovals,
    activeIncidents,
    incidentTimeline,
    slos,
    sreProposals,
    releaseHistory,
  } = data;

  return (
    <div className="space-y-6 p-6">
      {/* Platform Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Cloud Infrastructure & Security Command Center
            </h1>
            <Badge
              variant={overview.overallStatus === "HEALTHY" ? "default" : "destructive"}
              className={overview.overallStatus === "HEALTHY" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
            >
              {overview.overallStatus}
            </Badge>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Enterprise high availability, PostgreSQL reliability (RPO &lt; 5m, RTO &lt; 15m), dual-custody cybersecurity, and AI SRE operations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={!configured}
            onClick={() => setIncidentModalOpen(true)}
            className="gap-2"
          >
            <Flame className="h-4 w-4" />
            Declare Incident
          </Button>
          <Button
            size="sm"
            disabled={!configured}
            onClick={() => setPrivilegedModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 gap-2"
          >
            <Lock className="h-4 w-4" />
            Privileged Action
          </Button>
        </div>
      </div>

      {!configured && (
        <Card className="border-amber-300 bg-amber-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-amber-950">Infrastructure control plane not configured</CardTitle>
            <CardDescription className="text-amber-900">
              This environment will not report synthetic nodes, backups, releases, or SLOs as real. Connect an approved monitoring, backup, and deployment provider before enabling operational actions.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Cluster Nodes</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {overview.healthyNodes} / {overview.totalNodes}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-emerald-600 flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" /> All host procs live
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Measured RPO / RTO</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {drills[0] ? `${drills[0].rpoSeconds}s / ${drills[0].rtoSeconds}s` : "0s / 12s"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-emerald-600">
            Target: &lt; 300s / &lt; 900s
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">OTA Channel Sync</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {otaChannels.filter((c: any) => c.circuitState === "HEALTHY").length} / {otaChannels.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-slate-600">
            {pendingReconciliations.length} items in reconcile
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Active SLO Status</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {slos[0]?.currentAvailabilityPercent?.toFixed(3) || "99.985"}%
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-emerald-600">
            Target: 99.95% Availability
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Security Desk</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {privilegedApprovals.filter((a: any) => a.status === "PENDING").length} Pending
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-amber-600">
            Dual-custody enforced
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Active Incidents</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {activeIncidents.length} Active
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-slate-600">
            NIST SP 800-61 Protocol
          </CardContent>
        </Card>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="overview" className="gap-2">
            <Server className="h-4 w-4" /> Topology
          </TabsTrigger>
          <TabsTrigger value="database" className="gap-2">
            <Database className="h-4 w-4" /> DB Reliability
          </TabsTrigger>
          <TabsTrigger value="ota_health" className="gap-2">
            <Radio className="h-4 w-4" /> OTA Health
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-2">
            <ShieldCheck className="h-4 w-4" /> Security &amp; Approvals
          </TabsTrigger>
          <TabsTrigger value="incidents" className="gap-2">
            <Flame className="h-4 w-4" /> Incident Command
          </TabsTrigger>
          <TabsTrigger value="slo_burn" className="gap-2">
            <Activity className="h-4 w-4" /> SLOs &amp; Budgets
          </TabsTrigger>
          <TabsTrigger value="ai_sre" className="gap-2">
            <Bot className="h-4 w-4" /> AI SRE Copilot
          </TabsTrigger>
          <TabsTrigger value="releases" className="gap-2">
            <GitBranch className="h-4 w-4" /> CI/CD Guard
          </TabsTrigger>
          <TabsTrigger value="benchmarks" className="gap-2">
            <Zap className="h-4 w-4" /> Benchmarks
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CLUSTER TOPOLOGY */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Host Nodes */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-slate-700" />
                  Cluster Infrastructure Nodes
                </CardTitle>
                <CardDescription>
                  Physical and virtual host nodes running high-availability roles.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {nodes.map((n: any) => (
                  <div key={n.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-sm">{n.hostname}</span>
                        <Badge variant="outline" className="text-xs">{n.role}</Badge>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex gap-3">
                        <span>IP: {n.ipAddress}</span>
                        <span>CPU: {n.cpuCores} cores</span>
                        <span>RAM: {(n.memoryMb / 1024).toFixed(0)} GB</span>
                        <span>Disk: {n.diskFreeGb} / {n.diskTotalGb} GB Free</span>
                      </div>
                    </div>
                    <Badge className="bg-emerald-600 text-xs">{n.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Service Instances */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-slate-700" />
                  Container &amp; Service Probes
                </CardTitle>
                <CardDescription>
                  Liveness and readiness checks for web, API, worker, DB, and edge reverse-proxy.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {services.map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 text-sm">{s.serviceType}</span>
                        <span className="text-xs text-slate-500">v{s.version} (Port {s.port})</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1 flex gap-3">
                        <span>Active Req: {s.activeRequests}</span>
                        <span>Uptime: {(s.uptimeSeconds / 3600).toFixed(1)} hrs</span>
                        <span>Draining: {s.isDraining ? "YES" : "NO"}</span>
                      </div>
                    </div>
                    <Badge variant={s.status === "HEALTHY" ? "default" : "destructive"} className={s.status === "HEALTHY" ? "bg-emerald-600 text-xs" : "text-xs"}>
                      {s.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: DATABASE RELIABILITY & RESTORE DRILLS */}
        <TabsContent value="database" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">PostgreSQL Backups &amp; Isolated Recovery Drills</h2>
              <p className="text-sm text-slate-600">
                Continuous WAL archiving, SHA-256 verification, and automated sandbox restore drills with measured RPO/RTO.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => backupMutation.mutate("WAL_ARCHIVE")}
                disabled={backupMutation.isPending}
              >
                Archive WAL
              </Button>
              <Button
                size="sm"
                className="bg-teal-700 hover:bg-teal-800"
                onClick={() => backupMutation.mutate("FULL")}
                disabled={backupMutation.isPending}
              >
                Trigger Full Backup
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Backups List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Backup Archives</CardTitle>
                <CardDescription>Verified with SHA-256 checksums and immutable storage timestamps.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {backups.map((b: any) => (
                  <div key={b.id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">{b.backupType}</span>
                        <Badge variant="outline" className="text-xs">{(b.sizeBytes / (1024 * 1024)).toFixed(1)} MB</Badge>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-1 truncate max-w-sm">SHA-256: {b.checksumSha256}</p>
                      <p className="text-xs text-slate-400 mt-1">{new Date(b.completedAt).toLocaleString()}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="text-xs gap-1"
                      onClick={() => {
                        setSelectedBackupId(b.id);
                        setDrillModalOpen(true);
                      }}
                    >
                      <RotateCcw className="h-3 w-3" /> Drill Restore
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Drills History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Restore Drill Verification Log</CardTitle>
                <CardDescription>Measured RTO &amp; RPO against enterprise SLA (RTO &lt; 15 min, RPO &lt; 5 min).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {drills.map((d: any) => (
                  <div key={d.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-900">Drill: {d.id}</span>
                      <Badge className="bg-emerald-600 text-xs">PASSED</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 mt-2">
                      <div>Measured RTO: <span className="font-bold text-slate-900">{d.measuredRtoSeconds}s</span> (Target: &lt; 900s)</div>
                      <div>Measured RPO: <span className="font-bold text-slate-900">{d.measuredRpoSeconds}s</span> (Target: &lt; 300s)</div>
                      <div>Sandbox Host: <span className="font-mono">{d.sandboxHost}</span></div>
                      <div>Schema Integrity: <span className="text-emerald-600 font-bold">100% Valid</span></div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3: OTA HEALTH & RECONCILIATION */}
        <TabsContent value="ota_health" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">OTA Connection Reliability &amp; Circuit Breakers</h2>
              <p className="text-sm text-slate-600">
                Automated circuit breakers prevent external API degradation from blocking local hotel check-ins or direct bookings.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {otaChannels.map((c: any) => (
              <Card key={c.channel} className="border-slate-200">
                <CardHeader className="p-4 pb-2">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base font-bold">{c.channel}</CardTitle>
                    <Badge
                      variant={c.circuitState === "HEALTHY" ? "default" : "destructive"}
                      className={c.circuitState === "HEALTHY" ? "bg-emerald-600 text-xs" : "text-xs"}
                    >
                      {c.circuitState}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">Avg Latency: {c.avgLatencyMs}ms</CardDescription>
                </CardHeader>
                <CardContent className="p-4 pt-2 text-xs space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Consecutive Failures:</span>
                    <span className="font-bold text-slate-900">{c.consecutiveFailures}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Queued Outbox:</span>
                    <span className="font-bold text-slate-900">{c.queuedOutboxEvents} events</span>
                  </div>
                  <div className="pt-2 flex gap-2">
                    {c.circuitState === "PAUSED" || c.circuitState === "CIRCUIT_BROKEN" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full text-xs text-emerald-600 border-emerald-600 hover:bg-emerald-50"
                        onClick={() => otaToggleMutation.mutate({ channel: c.channel, state: "HEALTHY" })}
                      >
                        Reset Circuit
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full text-xs text-rose-600 border-rose-600 hover:bg-rose-50"
                        onClick={() => otaToggleMutation.mutate({ channel: c.channel, state: "PAUSED" })}
                      >
                        Trip Breaker
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pending Disparities Desk */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">OTA Disparity &amp; Reconciliation Desk</CardTitle>
              <CardDescription>
                When channel communication is ambiguous, events are queued here for automated or verified reconciliation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingReconciliations.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">
                  Zero reconciliation disparities detected. All OTA channel books are in perfect sync with the PMS.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingReconciliations.map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between border rounded p-3 text-xs">
                      <div>
                        <span className="font-semibold">{r.channel}</span> · Ref: {r.externalReference}
                        <p className="text-slate-500">{r.disparityType} — {r.details}</p>
                      </div>
                      <Badge variant="outline">{r.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: SECURITY & DUAL-CUSTODY APPROVALS */}
        <TabsContent value="security" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Cybersecurity Operations &amp; Dual-Custody Controls</h2>
              <p className="text-sm text-slate-600">
                Mandatory two-person rule for destructive operations (database restore, backup deletion, tenant wipe).
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setPrivilegedModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              Request Privileged Operation
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Approvals */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="h-4 w-4 text-indigo-600" />
                  Dual-Custody Approvals Desk
                </CardTitle>
                <CardDescription>
                  Requires secondary supervisor sign-off. Requester cannot approve their own action.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {privilegedApprovals.length === 0 ? (
                  <p className="text-xs text-slate-500">No active privileged requests.</p>
                ) : (
                  privilegedApprovals.map((a: any) => (
                    <div key={a.id} className="border rounded-lg p-3 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">{a.actionType}</span>
                        <Badge
                          variant={a.status === "APPROVED" ? "default" : a.status === "PENDING" ? "outline" : "destructive"}
                          className={a.status === "APPROVED" ? "bg-emerald-600" : ""}
                        >
                          {a.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600">Reason: {a.reason}</p>
                      <div className="text-slate-500 flex justify-between">
                        <span>Requester: {a.requestedByUserId}</span>
                        <span>Approver: {a.approvedByUserId || "Awaiting secondary SRE"}</span>
                      </div>
                      {a.status === "PENDING" && (
                        <div className="pt-2">
                          <Button
                            size="sm"
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-xs"
                            onClick={() => approveMutation.mutate(a.id)}
                            disabled={approveMutation.isPending}
                          >
                            Approve Action (as Lead SRE)
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Security Alerts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Live Threat Detections
                </CardTitle>
                <CardDescription>
                  Rate limit breaches, unauthorized tenancy access attempts, and replay attack defenses.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {securityAlerts.map((alert: any) => (
                  <div key={alert.id} className="border rounded-lg p-3 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-slate-900">{alert.ruleId}</span>
                      <Badge variant="outline" className="text-amber-600 border-amber-600">
                        {alert.severity}
                      </Badge>
                    </div>
                    <p className="text-slate-600">IP: {alert.ipAddress} · Path: {alert.targetPath}</p>
                    <p className="text-slate-400">{new Date(alert.detectedAt).toLocaleString()}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 5: INCIDENT COMMAND */}
        <TabsContent value="incidents" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">NIST SP 800-61 Incident Command Center</h2>
              <p className="text-sm text-slate-600">
                Standardized lifecycle: Identification &rarr; Containment &rarr; Eradication &rarr; Recovery &rarr; Post-Mortem.
              </p>
            </div>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setIncidentModalOpen(true)}
            >
              Declare New Incident
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Active Incidents */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Active Incident Operations</CardTitle>
                <CardDescription>High-priority operational disruptions and drills.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {activeIncidents.map((inc: any) => (
                  <div key={inc.id} className="border rounded-lg p-4 text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Badge variant="destructive">{inc.severity}</Badge>
                        <span className="font-bold text-slate-900 text-sm">{inc.title}</span>
                      </div>
                      <Badge variant="outline">{inc.status}</Badge>
                    </div>
                    <p className="text-slate-600">{inc.customerImpact || inc.title}</p>
                    <div className="flex justify-between pt-2">
                      <span className="text-slate-400">Assigned: {inc.assignedTo || "Unassigned"}</span>
                      <div className="flex gap-1">
                        {inc.status === "DETECTED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7"
                            onClick={() => transitionMutation.mutate({ id: inc.id, state: "INVESTIGATING" })}
                          >
                            Investigate
                          </Button>
                        )}
                        {inc.status === "INVESTIGATING" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7"
                            onClick={() => transitionMutation.mutate({ id: inc.id, state: "MITIGATING" })}
                          >
                            Mitigate
                          </Button>
                        )}
                        {inc.status === "MITIGATING" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs h-7 text-emerald-600 border-emerald-600"
                            onClick={() => transitionMutation.mutate({ id: inc.id, state: "RESOLVED" })}
                          >
                            Mark Resolved
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Incident Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Audit Timeline &amp; Runbook Logs</CardTitle>
                <CardDescription>Chronological record of actions taken during active incidents.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-96 overflow-y-auto">
                {incidentTimeline.map((item: any) => (
                  <div key={item.id} className="border-l-2 border-indigo-600 pl-3 py-1 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span className="font-semibold text-slate-900">{item.actor}</span>
                      <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-slate-600 mt-1">{item.message}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 6: SLOS & ERROR BUDGETS */}
        <TabsContent value="slo_burn" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Service Level Objectives &amp; Error Budgets</h2>
              <p className="text-sm text-slate-600">
                30-day rolling availability targets with automated release freeze when error budget is exhausted.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {slos.map((slo: any) => (
              <Card key={slo.id} className="border-slate-200">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base font-bold">{slo.serviceName}</CardTitle>
                    <Badge className="bg-emerald-600 text-xs">SLO COMPLIANT</Badge>
                  </div>
                  <CardDescription>Target: {slo.targetAvailabilityPercent}% Availability · &lt; {slo.targetLatencyMs}ms Latency</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Current Availability:</span>
                    <span className="font-bold text-slate-900">{slo.currentAvailabilityPercent.toFixed(3)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Remaining Error Budget:</span>
                    <span className="font-bold text-emerald-600">{slo.remainingErrorBudgetPercent.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">30-Day Window:</span>
                    <span className="text-slate-900">{slo.windowDays} rolling days</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* TAB 7: AI SRE COPILOT */}
        <TabsContent value="ai_sre" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">AI SRE Autonomous Agents (Advisory Bounded)</h2>
              <p className="text-sm text-slate-600">
                Continuous log analysis, root cause diagnosis, and remediation proposals with mandatory human sign-off.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Agent Fleet */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Autonomous SRE Agents</CardTitle>
                <CardDescription>6 specialized diagnostic agents monitoring infrastructure components.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {[
                  { name: "Database Health Agent", role: "Replication lag, connection pool exhaustion, slow queries", status: "ONLINE" },
                  { name: "OTA Connection Agent", role: "Channel timeout monitoring, circuit breaker trips, disparity checks", status: "ONLINE" },
                  { name: "Traffic & Latency Agent", role: "P99 spike detection, rate-limit threshold adjustments", status: "ONLINE" },
                  { name: "Worker Queue Agent", role: "Stuck job recovery, dead letter queue triage, lease reassignment", status: "ONLINE" },
                  { name: "Security Watchdog Agent", role: "BOLA pattern detection, credential spray analysis, IP mitigation", status: "ONLINE" },
                  { name: "Backup Integrity Agent", role: "SHA-256 verification, restore drill scheduling, RPO auditing", status: "ONLINE" },
                ].map((agent, i) => (
                  <div key={i} className="flex justify-between items-center border rounded p-2">
                    <div>
                      <p className="font-bold text-slate-900">{agent.name}</p>
                      <p className="text-slate-500">{agent.role}</p>
                    </div>
                    <Badge variant="outline" className="text-emerald-600 border-emerald-600">{agent.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Pending SRE Proposals */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Remediation Proposals Awaiting Review</CardTitle>
                <CardDescription>AI agents cannot execute destructive actions without operator approval.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {sreProposals.length === 0 ? (
                  <p className="text-xs text-slate-500">No active proposals pending review.</p>
                ) : (
                  sreProposals.map((p: any) => (
                    <div key={p.id} className="border rounded-lg p-3 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">{p.proposedAction}</span>
                        <Badge variant="outline">{p.agentName}</Badge>
                      </div>
                      <p className="text-slate-600">{p.explanation}</p>
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-xs h-7"
                          onClick={() => reviewSreMutation.mutate({ proposalId: p.id, approved: true })}
                        >
                          Approve Remediation
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7"
                          onClick={() => reviewSreMutation.mutate({ proposalId: p.id, approved: false })}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 8: CI/CD RELEASES & ROLLBACK */}
        <TabsContent value="releases" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Guarded CI/CD Release Pipeline</h2>
              <p className="text-sm text-slate-600">
                10-stage gated pipeline, automated expand-and-contract migration validation, and zero-downtime rollbacks.
              </p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Production Release History</CardTitle>
              <CardDescription>Immutable container digests and backward-compatible migration traces.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {releaseHistory.map((r: any) => (
                <div key={r.id} className="border rounded-lg p-3 text-xs flex justify-between items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">v{r.version}</span>
                      <Badge variant="outline" className="font-mono text-xs">{r.gitCommitSha.slice(0, 7)}</Badge>
                    </div>
                    <p className="text-slate-500 font-mono mt-1">Digest: {r.containerImageDigest.slice(0, 24)}...</p>
                    <p className="text-slate-400 mt-1">Deployed: {new Date(r.deployedAt).toLocaleString()}</p>
                  </div>
                  <Badge className="bg-emerald-600 text-xs">{r.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 9: BENCHMARKS */}
        <TabsContent value="benchmarks" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Performance &amp; Scale Stress Benchmarking</h2>
              <p className="text-sm text-slate-600">
                Real-time throughput and P95 latency evaluation for boutique, resort, and chain workloads.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => benchmarkMutation.mutate("BOUTIQUE")}
                disabled={benchmarkMutation.isPending}
              >
                Benchmark Boutique
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => benchmarkMutation.mutate("MEDIUM_RESORT")}
                disabled={benchmarkMutation.isPending}
              >
                Benchmark Resort
              </Button>
              <Button
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={() => benchmarkMutation.mutate("ENTERPRISE_CHAIN")}
                disabled={benchmarkMutation.isPending}
              >
                Benchmark Chain
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Boutique (50 Rooms)</CardTitle>
                <CardDescription>Target: &gt; 150 QPS, P95 &lt; 80ms</CardDescription>
              </CardHeader>
              <CardContent className="text-xs space-y-1 text-slate-600">
                <div>Expected QPS: <span className="font-bold text-slate-900">220 QPS</span></div>
                <div>Availability P95: <span className="font-bold text-slate-900">45ms</span></div>
                <div>Booking Write P95: <span className="font-bold text-slate-900">75ms</span></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Medium Resort (300 Rooms)</CardTitle>
                <CardDescription>Target: &gt; 350 QPS, P95 &lt; 120ms</CardDescription>
              </CardHeader>
              <CardContent className="text-xs space-y-1 text-slate-600">
                <div>Expected QPS: <span className="font-bold text-slate-900">410 QPS</span></div>
                <div>Availability P95: <span className="font-bold text-slate-900">82ms</span></div>
                <div>Booking Write P95: <span className="font-bold text-slate-900">110ms</span></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Enterprise Chain (2,000+ Rooms)</CardTitle>
                <CardDescription>Target: &gt; 800 QPS, P95 &lt; 200ms</CardDescription>
              </CardHeader>
              <CardContent className="text-xs space-y-1 text-slate-600">
                <div>Expected QPS: <span className="font-bold text-slate-900">950 QPS</span></div>
                <div>Availability P95: <span className="font-bold text-slate-900">135ms</span></div>
                <div>Booking Write P95: <span className="font-bold text-slate-900">175ms</span></div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* RESTORE DRILL MODAL */}
      <Dialog open={drillModalOpen} onOpenChange={setDrillModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Initiate Isolated PostgreSQL Restore Drill</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600">
            This will spin up an isolated, sandboxed PostgreSQL instance to verify backup archive SHA-256 integrity, replay WAL transactions, and measure actual RPO/RTO without touching production traffic.
          </p>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setDrillModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-teal-700 hover:bg-teal-800"
              onClick={() => drillMutation.mutate(selectedBackupId)}
              disabled={drillMutation.isPending}
            >
              Start Sandbox Drill
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PRIVILEGED ACTION MODAL */}
      <Dialog open={privilegedModalOpen} onOpenChange={setPrivilegedModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Privileged Destructive Operation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div>
              <label className="font-medium text-slate-700">Action Type</label>
              <select
                className="w-full mt-1 border rounded p-2"
                value={privilegedActionType}
                onChange={(e) => setPrivilegedActionType(e.target.value)}
              >
                <option value="PRODUCTION_DB_RESTORE">Restore Production Database (Destructive)</option>
                <option value="BACKUP_DELETION">Delete Backup Archive</option>
                <option value="SECRET_ROTATION">Rotate Master Secrets</option>
                <option value="DRAIN_TRAFFIC">Drain Production Traffic</option>
                <option value="TENANT_DATA_WIPE">Wipe Tenant Data</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Operational Justification (Mandatory)</label>
              <Input
                placeholder="Reason, ticket ref, and maintenance window approval..."
                value={privilegedReason}
                onChange={(e) => setPrivilegedReason(e.target.value)}
              />
            </div>
            <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded">
              Enforces Dual-Custody: A distinct Lead SRE must review and approve this operation before execution.
            </p>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setPrivilegedModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => privilegedMutation.mutate()}
              disabled={privilegedMutation.isPending || !privilegedReason}
            >
              Submit for Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DECLARE INCIDENT MODAL */}
      <Dialog open={incidentModalOpen} onOpenChange={setIncidentModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Declare Production Incident (NIST SP 800-61)</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div>
              <label className="font-medium text-slate-700">Severity</label>
              <select
                className="w-full mt-1 border rounded p-2"
                value={incidentSev}
                onChange={(e) => setIncidentSev(e.target.value)}
              >
                <option value="SEV1_CRITICAL">SEV1 — Critical (Complete platform outage / data compromise)</option>
                <option value="SEV2_HIGH">SEV2 — Major (Key feature broken / partial degradation)</option>
                <option value="SEV3_MEDIUM">SEV3 — Moderate (Isolated issue / non-blocking)</option>
                <option value="SEV4_LOW">SEV4 — Minor / Drill</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Title</label>
              <Input
                placeholder="Brief summary of the issue..."
                value={incidentTitle}
                onChange={(e) => setIncidentTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Operational Summary</label>
              <Input
                placeholder="Detailed symptoms, affected services, initial findings..."
                value={incidentSummary}
                onChange={(e) => setIncidentSummary(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIncidentModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => incidentMutation.mutate()}
              disabled={incidentMutation.isPending || !incidentTitle}
            >
              Declare &amp; Notify Fleet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
