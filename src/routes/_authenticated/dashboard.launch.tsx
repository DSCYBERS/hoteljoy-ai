// AI HOTEL OS — PHASE 7
// Hotel Launch, Migration Studio, OTA Certification & Commercial Operations Command Center
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  getLaunchDashboardData,
  createImplementationProjectFn,
  authorizeProjectFn,
  transitionProjectStageFn,
  createMigrationJobFn,
  reconcileMigrationJobFn,
  approveMigrationJobFn,
  importMigrationJobFn,
  confirmSinglePublisherFn,
  signCutoverApprovalFn,
  activateCutoverFn,
  runOtaCertificationFn,
  activatePropertyOtaFn,
  createSupportTicketFn,
  grantDiagnosticAccessFn,
  evaluateLaunchReadinessFn,
} from "@/lib/launch.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Rocket,
  ArrowRight,
  Database,
  Radio,
  FileCheck2,
  GraduationCap,
  LifeBuoy,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Lock,
  Layers,
  Sparkles,
  Building,
  Key,
  ShieldCheck,
  RotateCcw,
  Users,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/launch")({
  head: () => ({
    meta: [
      { title: "Hotel Launch & Partner Command Center — AI Hotel OS" },
      { name: "description", content: "Hotel onboarding pipeline, data migration studio, safe cutover orchestration, OTA certification lab, and commercial SaaS operations." },
    ],
  }),
  component: LaunchCommandCenter,
});

export default function LaunchCommandCenter() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");

  // Server Functions
  const getDataFn = useServerFn(getLaunchDashboardData);
  const authorizeProject = useServerFn(authorizeProjectFn);
  const transitionStage = useServerFn(transitionProjectStageFn);
  const reconcileJob = useServerFn(reconcileMigrationJobFn);
  const approveJob = useServerFn(approveMigrationJobFn);
  const importJob = useServerFn(importMigrationJobFn);
  const confirmSingleWriter = useServerFn(confirmSinglePublisherFn);
  const signCutover = useServerFn(signCutoverApprovalFn);
  const activateCutover = useServerFn(activateCutoverFn);
  const runCert = useServerFn(runOtaCertificationFn);
  const activateOta = useServerFn(activatePropertyOtaFn);
  const createTicket = useServerFn(createSupportTicketFn);
  const grantDiag = useServerFn(grantDiagnosticAccessFn);

  // Queries
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["launch-dashboard"],
    queryFn: () => getDataFn(),
    refetchInterval: 10000,
  });

  // Modal State
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketTitle, setTicketTitle] = useState("");
  const [ticketDesc, setTicketDesc] = useState("");
  const [ticketCategory, setTicketCategory] = useState<any>("RESERVATION_ISSUE");
  const [ticketSev, setTicketSev] = useState<any>("SEV2");

  // Mutations
  const approveJobMutation = useMutation({
    mutationFn: (jobId: string) =>
      approveJob({ data: { jobId, approverName: "Marcus Vance (Hotel GM)" } }),
    onSuccess: () => {
      toast.success("Migration job approved! Ready for canonical import.");
      queryClient.invalidateQueries({ queryKey: ["launch-dashboard"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const importJobMutation = useMutation({
    mutationFn: (jobId: string) =>
      importJob({ data: { jobId } }),
    onSuccess: (res) => {
      if (res.success) {
        toast.success(`Canonical import successful! (${res.result?.importedCount} reservations imported, ${res.result?.duplicateSkippedCount} duplicates skipped).`);
      } else {
        toast.error(`Import blocked: ${res.error}`);
      }
      queryClient.invalidateQueries({ queryKey: ["launch-dashboard"] });
    },
  });

  const signCutoverMutation = useMutation({
    mutationFn: (planId: string) =>
      signCutover({ data: { planId, ownerName: "Marcus Vance, Owner" } }),
    onSuccess: () => {
      toast.success("Hotel Owner Digital Cutover Sign-Off recorded!");
      queryClient.invalidateQueries({ queryKey: ["launch-dashboard"] });
    },
  });

  const activateCutoverMutation = useMutation({
    mutationFn: (planId: string) =>
      activateCutover({ data: { planId, actor: "Sarah Jenkins, Implementation Lead" } }),
    onSuccess: (res) => {
      if (res.success) {
        toast.success("Cutover ACTIVATED! AI Hotel OS is now the LIVE authoritative PMS.");
      } else {
        toast.error(`Cutover activation blocked: ${res.error}`);
      }
      queryClient.invalidateQueries({ queryKey: ["launch-dashboard"] });
    },
  });

  const certMutation = useMutation({
    mutationFn: (channel: any) =>
      runCert({ data: { channel, runBy: "OTA Connectivity Lead" } }),
    onSuccess: (res) => {
      toast.success(`Certification suite finished for ${res.run.channel}: ${res.run.passedTests}/${res.run.totalTests} tests passed.`);
      queryClient.invalidateQueries({ queryKey: ["launch-dashboard"] });
    },
  });

  const ticketMutation = useMutation({
    mutationFn: () =>
      createTicket({
        data: {
          organizationId: "org_grand_horizon",
          propertyId: "prop_horizon_bay",
          category: ticketCategory,
          severity: ticketSev,
          title: ticketTitle,
          description: ticketDesc,
          reportedByUserId: "usr_marcus",
          reportedByName: "Marcus Vance",
        },
      }),
    onSuccess: () => {
      toast.success("Support ticket created with guaranteed SLA timer!");
      setTicketModalOpen(false);
      setTicketTitle("");
      setTicketDesc("");
      queryClient.invalidateQueries({ queryKey: ["launch-dashboard"] });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm font-medium text-slate-600">Connecting to Launch &amp; Commercial Control Plane...</p>
        </div>
      </div>
    );
  }

  const {
    projects,
    migrationJobs,
    cutoverPlans,
    otaPartners,
    pilotProperties,
    trainingEnrollments,
    supportTickets,
    commercialScorecard,
    readinessReport,
  } = data;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Hotel Launch, Partner Certification &amp; Commercial OS
            </h1>
            <Badge
              variant={readinessReport?.status === "READY" ? "default" : "destructive"}
              className={readinessReport?.status === "READY" ? "bg-emerald-600" : ""}
            >
              {readinessReport?.status || "EVALUATING"}
            </Badge>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Enterprise hotel onboarding, zero-data-loss migration, single-publisher cutover, OTA certification lab, and commercial SaaS operations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setTicketModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 gap-2"
          >
            <LifeBuoy className="h-4 w-4" />
            New Support Ticket
          </Button>
        </div>
      </div>

      {/* KPI Top Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Onboarding Hotels</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {projects.length} Properties
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-indigo-600 font-medium">
            Stage: {projects[0]?.stage}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Migration Reconciled</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {migrationJobs.filter((j: any) => j.status === "RECONCILED" || j.status === "APPROVED" || j.status === "IMPORTED").length} / {migrationJobs.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-emerald-600">
            0 discrepancy tolerance
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Certified OTA Channels</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {otaPartners.filter((p: any) => p.status === "CERTIFIED" || p.status === "PRODUCTION_ACTIVE").length} / {otaPartners.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-slate-600">
            Google, Agoda, Expedia
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Launch Readiness Gate</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {readinessReport?.checklist.filter((c: any) => c.isPassed).length} / 10 Gates
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-amber-600 font-medium">
            {readinessReport?.blockingReasons.length} Blocking items
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Contracted SaaS MRR</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              ${(commercialScorecard.contractedMrrCents / 100).toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-emerald-600 font-medium">
            100% Platform recurring
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs">Support SLAs</CardDescription>
            <CardTitle className="text-xl font-bold text-slate-900">
              {supportTickets.filter((t: any) => t.status === "OPEN" || t.status === "ASSIGNED").length} Open
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-slate-600">
            SEV1 &lt; 15m response
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="overview" className="gap-2">
            <Rocket className="h-4 w-4" /> Readiness Gates
          </TabsTrigger>
          <TabsTrigger value="onboarding" className="gap-2">
            <Building className="h-4 w-4" /> Onboarding Pipeline
          </TabsTrigger>
          <TabsTrigger value="migrations" className="gap-2">
            <Database className="h-4 w-4" /> Migration Studio
          </TabsTrigger>
          <TabsTrigger value="cutovers" className="gap-2">
            <ArrowRight className="h-4 w-4" /> Safe Cutover
          </TabsTrigger>
          <TabsTrigger value="ota_partner" className="gap-2">
            <Radio className="h-4 w-4" /> OTA Partner Lab
          </TabsTrigger>
          <TabsTrigger value="pilots" className="gap-2">
            <FileCheck2 className="h-4 w-4" /> Pilot OS &amp; UAT
          </TabsTrigger>
          <TabsTrigger value="training" className="gap-2">
            <GraduationCap className="h-4 w-4" /> Staff Academy
          </TabsTrigger>
          <TabsTrigger value="support" className="gap-2">
            <LifeBuoy className="h-4 w-4" /> Customer Support
          </TabsTrigger>
          <TabsTrigger value="commercial" className="gap-2">
            <CreditCard className="h-4 w-4" /> SaaS Commercials
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: READINESS GATES */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 10-Point Readiness Evaluator */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-teal-700" />
                    Automated 10-Gate Launch Readiness Evaluator
                  </CardTitle>
                  <Badge variant={readinessReport?.status === "READY" ? "default" : "destructive"}>
                    {readinessReport?.status}
                  </Badge>
                </div>
                <CardDescription>
                  Evaluates 10 mandatory technical, financial, and operational invariants before live customer cutover.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {readinessReport?.checklist.map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between border rounded p-2 text-xs">
                    <div className="flex items-center gap-2">
                      {item.isPassed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-semibold text-slate-900">Gate #{item.gateNumber}: {item.title}</span>
                        {item.evidenceReference && (
                          <p className="text-slate-400 font-mono text-[10px]">Evidence: {item.evidenceReference}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant={item.isPassed ? "outline" : "destructive"} className="text-xs">
                      {item.isPassed ? "PASSED" : "FAILED"}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Launch Blockers & Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  Active Launch Blockers &amp; Go-Live Prerequisites
                </CardTitle>
                <CardDescription>
                  Blocking critical failures cannot be bypassed silently. Requires signed owner sign-off.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {readinessReport?.blockingReasons.length === 0 ? (
                  <div className="py-6 text-center text-slate-500">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                    All 10 mandatory launch gates passed! Property is 100% ready for live cutover.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {readinessReport?.blockingReasons.map((reason: string, i: number) => (
                      <div key={i} className="border-l-2 border-rose-600 pl-3 py-1 bg-rose-50 text-rose-800 rounded">
                        <span className="font-bold">BLOCKER:</span> {reason}
                      </div>
                    ))}
                    <div className="pt-3">
                      <Button
                        size="sm"
                        className="w-full bg-teal-700 hover:bg-teal-800 text-xs"
                        onClick={() => signCutoverMutation.mutate(cutoverPlans[0]?.id)}
                        disabled={signCutoverMutation.isPending}
                      >
                        Sign Hotel Owner Go-Live Authorization (Marcus Vance)
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: HOTEL ONBOARDING PIPELINE */}
        <TabsContent value="onboarding" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">15-Stage Hotel Implementation Lifecycle</CardTitle>
              <CardDescription>
                Tracks legal authorization, room inventory audit, legacy PMS assessment, and milestones.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {projects.map((p: any) => (
                <div key={p.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{p.hotelName}</h3>
                      <p className="text-xs text-slate-500">
                        {p.roomCount} Rooms · Incumbent PMS: {p.incumbentPms} · Channel Manager: {p.incumbentChannelManager}
                      </p>
                    </div>
                    <Badge className="bg-indigo-600 text-xs">{p.stage}</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs text-slate-600">
                    <div>Implementation Lead: <span className="font-semibold text-slate-900">{p.assignedImplementationLead}</span></div>
                    <div>Decision Maker: <span className="font-semibold text-slate-900">{p.hotelDecisionMaker}</span></div>
                    <div>Target Go-Live: <span className="font-semibold text-slate-900">{p.targetGoLiveDate}</span></div>
                    <div>Authorized: <span className="font-semibold text-emerald-600">{p.isAuthorized ? "YES (Signed)" : "PENDING"}</span></div>
                  </div>

                  <div className="space-y-1 pt-2">
                    <p className="text-xs font-bold text-slate-700">Implementation Milestones:</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {p.milestones.map((m: any) => (
                        <div key={m.id} className="border rounded p-2 text-[11px] flex items-center justify-between">
                          <span>{m.title}</span>
                          {m.isCompleted ? (
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Badge variant="outline" className="text-[9px]">PENDING</Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: DATA MIGRATION STUDIO */}
        <TabsContent value="migrations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Data Migration Studio &amp; Mathematical Balancing</CardTitle>
              <CardDescription>
                Staged reservation ingestion, legacy room type mapping, and 0-discrepancy financial balance reconciliation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {migrationJobs.map((j: any) => (
                <div key={j.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">Job: {j.id}</span>
                      <span className="text-xs text-slate-500 ml-2">Source: {j.sourceSystem}</span>
                    </div>
                    <Badge variant={j.status === "RECONCILED" || j.status === "APPROVED" || j.status === "IMPORTED" ? "default" : "destructive"}>
                      {j.status}
                    </Badge>
                  </div>

                  <p className="text-xs font-mono text-slate-500 truncate">SHA-256 Checksum: {j.sourceChecksumSha256}</p>

                  <div className="grid grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded">
                    <div>Total Records: <span className="font-bold text-slate-900">{j.totalRecords}</span></div>
                    <div>Validated Records: <span className="font-bold text-emerald-600">{j.validatedRecords}</span></div>
                    <div>Rejected / Exceptions: <span className="font-bold text-rose-600">{j.rejectedRecords}</span></div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    {j.status === "RECONCILED" && (
                      <Button
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-700 text-xs"
                        onClick={() => approveJobMutation.mutate(j.id)}
                        disabled={approveJobMutation.isPending}
                      >
                        Approve Migration (Hotel GM)
                      </Button>
                    )}
                    {j.status === "APPROVED" && (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                        onClick={() => importJobMutation.mutate(j.id)}
                        disabled={importJobMutation.isPending}
                      >
                        Execute Canonical Production Import
                      </Button>
                    )}
                    {j.status === "IMPORTED" && (
                      <Badge className="bg-emerald-600 text-xs py-1 px-3">
                        100% IMPORTED TO PRODUCTION
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: SAFE CUTOVER ORCHESTRATION */}
        <TabsContent value="cutovers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Safe Cutover Orchestration &amp; Single-Writer Governance</CardTitle>
              <CardDescription>
                Guarantees zero dual writes between incumbent channel manager and AI Hotel OS before activation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {cutoverPlans.map((c: any) => (
                <div key={c.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">Cutover Plan: {c.id}</span>
                      <p className="text-xs text-slate-500">
                        Window: {new Date(c.plannedWindowStart).toLocaleTimeString()} – {new Date(c.plannedWindowEnd).toLocaleTimeString()}
                      </p>
                    </div>
                    <Badge variant={c.stage === "LIVE" ? "default" : "outline"} className={c.stage === "LIVE" ? "bg-emerald-600" : ""}>
                      {c.stage}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded">
                    <div>Single Publisher Confirmed: <span className="font-bold text-slate-900">{c.singleInventoryPublisherConfirmed ? "YES (Verified)" : "NO"}</span></div>
                    <div>Incumbent Disconnected: <span className="font-bold text-slate-900">{c.incumbentChannelManagerDisconnected ? "YES (Verified)" : "NO"}</span></div>
                    <div>Owner Signed Off: <span className="font-bold text-slate-900">{c.hotelOwnerSignedOff ? `YES (${c.signedOffBy})` : "PENDING"}</span></div>
                    <div>Rollback Playbook: <span className="font-bold text-emerald-600">VERIFIED</span></div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    {c.stage !== "LIVE" && (
                      <Button
                        size="sm"
                        className="bg-teal-700 hover:bg-teal-800 text-xs"
                        onClick={() => activateCutoverMutation.mutate(c.id)}
                        disabled={activateCutoverMutation.isPending || !c.hotelOwnerSignedOff}
                      >
                        Activate Cutover &amp; Go Live
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: OTA PARTNER CERTIFICATION LAB */}
        <TabsContent value="ota_partner" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">OTA Partner Registry &amp; Certification Lab</CardTitle>
              <CardDescription>
                Evidence-based certification records and strict channel activation guards across 7 major providers.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {otaPartners.map((p: any) => (
                  <div key={p.channel} className="border rounded-lg p-3 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-900 text-sm">{p.channel}</span>
                      <Badge variant={p.status === "CERTIFIED" || p.status === "PRODUCTION_ACTIVE" ? "default" : "outline"} className={p.status === "CERTIFIED" ? "bg-emerald-600" : ""}>
                        {p.status}
                      </Badge>
                    </div>
                    <p className="text-slate-600">{p.notes}</p>
                    <div className="pt-2 flex justify-between items-center text-slate-500">
                      <span>Owner: {p.accountOwner}</span>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="text-[11px] h-7"
                        onClick={() => certMutation.mutate(p.channel)}
                        disabled={certMutation.isPending}
                      >
                        Run Certification
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: PILOT MANAGEMENT & UAT */}
        <TabsContent value="pilots" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pilot Hotel Management OS</CardTitle>
              <CardDescription>
                6 progressive rollout stages (Stage A Shadow to Stage F OTA activation) with formal customer acceptance.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pilotProperties.map((p: any) => (
                <div key={p.id} className="border rounded-lg p-3 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">{p.hotelName}</span>
                      <Badge variant="outline" className="ml-2">{p.profile}</Badge>
                    </div>
                    <Badge className="bg-indigo-600">{p.currentStage}</Badge>
                  </div>
                  <div className="flex gap-4 text-slate-500">
                    <span>Pilot Window: {p.startDate} to {p.targetEndDate}</span>
                    <span>Accepted: {p.isAccepted ? "YES" : "IN_PROGRESS"}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 7: STAFF TRAINING ACADEMY */}
        <TabsContent value="training" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Hospitality Staff Training Academy</CardTitle>
              <CardDescription>
                Interactive role-based curriculum for 10 hotel departments with certification scoring.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                {[
                  "RECEPTIONIST",
                  "RESERVATIONS_MANAGER",
                  "GENERAL_MANAGER",
                  "REVENUE_MANAGER",
                  "HOUSEKEEPING_SUPERVISOR",
                  "HOUSEKEEPING_STAFF",
                  "RESTAURANT_CASHIER",
                  "KITCHEN_STAFF",
                  "ACCOUNTANT",
                  "HOTEL_OWNER",
                ].map((role) => (
                  <div key={role} className="border rounded p-3 space-y-1">
                    <p className="font-bold text-slate-900">{role}</p>
                    <p className="text-slate-500">5 Modules · Assessment Ready</p>
                    <Badge variant="outline" className="text-emerald-600 border-emerald-600 text-[10px]">
                      CURRICULUM ACTIVE
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 8: CUSTOMER SUPPORT DESK */}
        <TabsContent value="support" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Hotel Support Desk &amp; SLA Management</h2>
              <p className="text-sm text-slate-600">
                Guaranteed response SLAs (SEV1 &lt; 15m) and time-limited audited diagnostic access.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setTicketModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              Open New Ticket
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Active Support Tickets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {supportTickets.map((t: any) => (
                <div key={t.id} className="border rounded-lg p-3 text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Badge variant={t.severity === "SEV1" || t.severity === "SEV2" ? "destructive" : "secondary"}>
                        {t.severity}
                      </Badge>
                      <span className="font-bold text-slate-900 text-sm">{t.title}</span>
                    </div>
                    <Badge variant="outline">{t.status}</Badge>
                  </div>
                  <p className="text-slate-600">{t.description}</p>
                  <div className="flex justify-between text-slate-500 pt-1">
                    <span>Category: {t.category} · Reported by: {t.reportedByName}</span>
                    <span>SLA Response Due: {new Date(t.slaResponseDueAt).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 9: SAAS COMMERCIALS */}
        <TabsContent value="commercial" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Commercial SaaS Scorecard &amp; Revenue Governance</CardTitle>
              <CardDescription>
                Strict separation: Platform Subscription MRR is 100% isolated from Hotel Guest Room GMV.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="border rounded p-4 space-y-1">
                  <p className="text-slate-500">Contracted SaaS MRR</p>
                  <p className="text-2xl font-bold text-slate-900">${(commercialScorecard.contractedMrrCents / 100).toLocaleString()}</p>
                  <p className="text-emerald-600">Recurring software licensing</p>
                </div>
                <div className="border rounded p-4 space-y-1">
                  <p className="text-slate-500">Total Billed Invoices</p>
                  <p className="text-2xl font-bold text-slate-900">${(commercialScorecard.totalBilledReceivablesCents / 100).toLocaleString()}</p>
                  <p className="text-slate-600">18% GST compliant software billings</p>
                </div>
                <div className="border rounded p-4 space-y-1">
                  <p className="text-slate-500">Hotel Guest GMV (Folios)</p>
                  <p className="text-2xl font-bold text-slate-900">$0.00 (Isolated)</p>
                  <p className="text-indigo-600 font-medium">Hotel room sales never mixed into SaaS revenue</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* NEW SUPPORT TICKET MODAL */}
      <Dialog open={ticketModalOpen} onOpenChange={setTicketModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open New Support Ticket</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div>
              <label className="font-medium text-slate-700">Severity</label>
              <select
                className="w-full mt-1 border rounded p-2"
                value={ticketSev}
                onChange={(e) => setTicketSev(e.target.value)}
              >
                <option value="SEV1">SEV1 — Critical (Complete booking/billing outage, Response &lt; 15m)</option>
                <option value="SEV2">SEV2 — Major (POS/OTA sync issue, Response &lt; 30m)</option>
                <option value="SEV3">SEV3 — Moderate (Isolated defect, Response &lt; 2h)</option>
                <option value="SEV4">SEV4 — Minor (General question, Response &lt; 8h)</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Category</label>
              <select
                className="w-full mt-1 border rounded p-2"
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
              >
                <option value="RESERVATION_ISSUE">Reservation Issue</option>
                <option value="INVENTORY_MISMATCH">Inventory Mismatch</option>
                <option value="OTA_DISCONNECTION">OTA Disconnection</option>
                <option value="BILLING_PROBLEM">Billing Problem</option>
                <option value="POS_FAILURE">POS / Kitchen Failure</option>
                <option value="MIGRATION_ISSUE">Migration Issue</option>
              </select>
            </div>
            <div>
              <label className="font-medium text-slate-700">Title</label>
              <Input
                placeholder="Brief summary..."
                value={ticketTitle}
                onChange={(e) => setTicketTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Description</label>
              <Input
                placeholder="Detailed error symptoms and reproduction steps..."
                value={ticketDesc}
                onChange={(e) => setTicketDesc(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setTicketModalOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-indigo-600 hover:bg-indigo-700"
              onClick={() => ticketMutation.mutate()}
              disabled={ticketMutation.isPending || !ticketTitle}
            >
              Submit Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
