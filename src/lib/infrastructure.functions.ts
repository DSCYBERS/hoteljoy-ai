// AI HOTEL OS â€” PHASE 6
// Enterprise Cloud Infrastructure, Cybersecurity, HA & Autonomous Reliability Server Functions
// Fully typed TanStack Start server functions with Zod validation

import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  HealthMonitorService,
  DatabaseBackupRecoveryService,
  DurableWorkerPoolService,
  OtaReliabilityCenterService,
  ObservabilityTelemetryService,
  SloErrorBudgetService,
  SecurityOperationsService,
  IncidentCommandService,
  AiSreAgentService,
  CicdReleaseGuardService,
  PerformanceBenchmarkService,
  PrivilegedActionType,
  IncidentSeverity,
  IncidentLifecycleState,
} from "./infrastructure";

const requireInfrastructureOperator = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);

    if (error) throw new Error("Unable to verify infrastructure operator permissions");

    const roles = new Set((data ?? []).map((row: { role: string | null }) => String(row.role)));
    const allowed = ["super_admin", "hotel_owner", "general_manager", "manager"].some((role) =>
      roles.has(role),
    );
    if (!allowed) throw new Error("Forbidden: infrastructure operator permission required");

    return next();
  },
);

// ---------------------------------------------------------------- Get Full Infrastructure Dashboard Data
export const getInfrastructureDashboardData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .handler(async () => {
    const overview = HealthMonitorService.getSystemOverview();
    const nodes = HealthMonitorService.listNodes();
    const services = HealthMonitorService.listServices();
    const backups = DatabaseBackupRecoveryService.listBackups();
    const drills = DatabaseBackupRecoveryService.listDrills();
    const otaChannels = OtaReliabilityCenterService.listAllChannels();
    const pendingReconciliations = OtaReliabilityCenterService.listReconciliations();
    const securityAlerts = SecurityOperationsService.listAlerts();
    const privilegedApprovals = SecurityOperationsService.listApprovals();
    const activeIncidents = IncidentCommandService.listIncidents();
    const incidentTimeline = activeIncidents.flatMap((i) =>
      i.timeline.map((t) => ({ ...t, id: `${i.id}_${t.timestamp}` })),
    );
    const slos: Array<{ currentAvailabilityPercent?: number }> = [];
    const sreProposals = AiSreAgentService.listProposals();
    const releaseHistory: Array<{
      id: string;
      version: string;
      status: string;
      deployedAt: string;
    }> = [];

    return {
      configured: false,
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
    };
  });

// ---------------------------------------------------------------- Trigger Manual Database Backup
export const triggerBackupFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        backupType: z.enum(["FULL", "WAL_ARCHIVE", "COLD_SNAPSHOT"]),
        storageLocation: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const loc =
      data.storageLocation ||
      `s3://hoteljoy-backups/prod/manual_${data.backupType.toLowerCase()}_${Date.now()}.tar.gz`;
    const record = DatabaseBackupRecoveryService.createBackup({
      backupType: data.backupType,
      storageLocation: loc,
    });
    return { success: true, backup: record };
  });

// ---------------------------------------------------------------- Run Isolated Restore Drill
export const runRestoreDrillFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        backupId: z.string(),
        sandboxHost: z.string().default("pg-restore-sandbox-ephemeral-drill"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const drill = DatabaseBackupRecoveryService.runIsolatedRestoreDrill({
      backupId: data.backupId,
      testEnvironmentId: data.sandboxHost,
      verifiedBy: "Lead SRE Operator",
    });
    return {
      success: true,
      drill: {
        ...drill,
        measuredRtoSeconds: drill.rtoSeconds,
        measuredRpoSeconds: drill.rpoSeconds,
        sandboxHost: drill.testEnvironmentId,
      },
    };
  });

// ---------------------------------------------------------------- Request Privileged Action (Dual-Custody)
export const requestPrivilegedActionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        actionType: z.enum([
          "PRODUCTION_DB_RESTORE",
          "BACKUP_DELETION",
          "TENANT_DATA_WIPE",
          "SECRET_ROTATION",
          "OTA_CREDENTIAL_CHANGE",
        ] as [PrivilegedActionType, ...PrivilegedActionType[]]),
        reason: z.string().min(10),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const approval = SecurityOperationsService.requestPrivilegedAction({
      actionType: data.actionType,
      requestedBy: context.userId,
      reason: data.reason,
    });
    return { success: true, approval };
  });

// ---------------------------------------------------------------- Approve Privileged Action
export const approvePrivilegedActionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        approvalId: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    try {
      const approval = SecurityOperationsService.approvePrivilegedAction(
        data.approvalId,
        context.userId,
      );
      return { success: true, approval };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Approval failed",
      };
    }
  });

// ---------------------------------------------------------------- Pause / Resume OTA Channel Circuit Breaker
export const setOtaChannelStateFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        channel: z.enum(["BOOKING_COM", "EXPEDIA", "AGODA", "AIRBNB"]),
        state: z.enum(["HEALTHY", "DEGRADED", "CIRCUIT_BROKEN", "PAUSED"]),
        reason: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (data.state === "HEALTHY") {
      OtaReliabilityCenterService.resumeChannel(data.channel, "prop_horizon_bay");
    } else {
      OtaReliabilityCenterService.recordSyncFailure(
        data.channel,
        "prop_horizon_bay",
        "MANUAL_TRIP",
        data.reason,
      );
      OtaReliabilityCenterService.recordSyncFailure(
        data.channel,
        "prop_horizon_bay",
        "MANUAL_TRIP",
        data.reason,
      );
      OtaReliabilityCenterService.recordSyncFailure(
        data.channel,
        "prop_horizon_bay",
        "MANUAL_TRIP",
        data.reason,
      );
    }
    return { success: true, channel: data.channel, state: data.state };
  });

// ---------------------------------------------------------------- Resolve OTA Reconciliation Record
export const resolveOtaDisparityFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        reconciliationId: z.string(),
        resolutionAction: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const success = OtaReliabilityCenterService.resolveReconciliation(data.reconciliationId);
    return { success, reconciliationId: data.reconciliationId };
  });

// ---------------------------------------------------------------- Create Platform Incident
export const declareIncidentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        severity: z.enum(["SEV1_CRITICAL", "SEV2_HIGH", "SEV3_MEDIUM", "SEV4_LOW"] as [
          IncidentSeverity,
          ...IncidentSeverity[],
        ]),
        title: z.string(),
        summary: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const incident = IncidentCommandService.createIncident({
      title: data.title,
      severity: data.severity,
      detectionSource: "Incident Command Console",
      customerImpact: data.summary,
    });
    return { success: true, incident };
  });

// ---------------------------------------------------------------- Transition Incident Lifecycle State
export const transitionIncidentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        incidentId: z.string(),
        state: z.enum([
          "DETECTED",
          "TRIAGED",
          "INVESTIGATING",
          "MITIGATING",
          "MONITORING",
          "RESOLVED",
          "POSTMORTEM_COMPLETE",
        ] as [IncidentLifecycleState, ...IncidentLifecycleState[]]),
        message: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const incident = IncidentCommandService.transitionIncidentState(
      data.incidentId,
      data.state,
      data.message,
      context.userId,
    );
    return { success: true, incident };
  });

// ---------------------------------------------------------------- Review AI SRE Remediation Proposal
export const reviewSreProposalFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        proposalId: z.string(),
        approved: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const proposal = AiSreAgentService.reviewProposal(
      data.proposalId,
      data.approved ? "APPROVED" : "REJECTED",
    );
    return { success: true, proposal };
  });

// ---------------------------------------------------------------- Deploy New Release via Guarded Pipeline
export const deployReleaseFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        version: z.string(),
        gitCommitSha: z.string(),
        containerImageDigest: z.string(),
        migrationSql: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const safety = CicdReleaseGuardService.validateMigrationSafety([data.migrationSql]);
    if (!safety.isSafe) {
      return { success: false, error: safety.violationReason };
    }
    const release = CicdReleaseGuardService.createRelease({
      version: data.version,
      commitHash: data.gitCommitSha,
    });
    const approved = CicdReleaseGuardService.approveRelease(release.id, context.userId);
    return { success: true, release: approved };
  });

// ---------------------------------------------------------------- Rollback Release
export const rollbackReleaseFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        releaseId: z.string(),
        reason: z.string(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const release = CicdReleaseGuardService.rollbackRelease(data.releaseId);
    return { success: true, release };
  });

// ---------------------------------------------------------------- Run Performance Benchmark
export const runBenchmarkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth, requireInfrastructureOperator])
  .validator((d) =>
    z
      .object({
        hotelTier: z.enum(["BOUTIQUE", "MEDIUM_RESORT", "ENTERPRISE_CHAIN"]),
        concurrency: z.number().default(20),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const profile =
      data.hotelTier === "BOUTIQUE"
        ? "SMALL_50_ROOMS"
        : data.hotelTier === "MEDIUM_RESORT"
          ? "MEDIUM_200_ROOMS"
          : "LARGE_500_ROOMS";

    const benchmark = PerformanceBenchmarkService.runAvailabilitySearchBenchmark(profile);
    return {
      success: true,
      benchmark: {
        qps: benchmark.throughputPerSecond,
        latencyP95Ms: benchmark.latencyP95Ms,
        latencyP99Ms: benchmark.latencyP99Ms,
      },
    };
  });
