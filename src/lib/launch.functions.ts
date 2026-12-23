// AI HOTEL OS — PHASE 7
// Hotel Implementation, Migration Studio, OTA Certification & Commercial Launch Server Functions
// Fully typed TanStack Start server functions with Zod validation

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  HotelOnboardingService,
  DataMigrationStudioService,
  CutoverOrchestrationService,
  OtaPartnerRegistryService,
  PilotManagementService,
  TrainingAcademyService,
  CustomerSuccessSupportService,
  CommercialOperationsService,
  LaunchReadinessEngineService,
  OnboardingStage,
  OtaChannelId,
  PilotProfile,
  PilotStage,
  StaffRoleCategory,
  TicketCategory,
  TicketSeverity,
} from "./launch";

function ensureDemoLaunchData() {
  const projects = HotelOnboardingService.listProjects();
  if (projects.length === 0) {
    // 1. Seed Demo Project
    const prj = HotelOnboardingService.createProject({
      organizationId: "org_grand_horizon",
      propertyId: "prop_horizon_bay",
      hotelName: "Horizon Bay Luxury Resort & Spa",
      roomCount: 120,
      incumbentPms: "Opera 5.5",
      incumbentChannelManager: "SiteMinder",
      assignedImplementationLead: "Sarah Jenkins, Implementation Lead",
      hotelDecisionMaker: "Marcus Vance, Managing Director",
      targetGoLiveDate: "2026-12-01",
    });

    HotelOnboardingService.authorizeProject(prj.id, "Marcus Vance");
    HotelOnboardingService.transitionStage(prj.id, "TESTING");

    // 2. Seed Migration Job & Staging
    DataMigrationStudioService.registerRoomTypeMapping("prop_horizon_bay", "DLX_K", "deluxe_suite");
    DataMigrationStudioService.registerRoomTypeMapping("prop_horizon_bay", "STD_Q", "standard_king");

    const mig = DataMigrationStudioService.createMigrationJob({
      projectId: prj.id,
      propertyId: "prop_horizon_bay",
      sourceSystem: "Opera_Export_CSV",
      rawPayload: "SAMPLE_LEGACY_OPERA_PAYLOAD_2026",
    });

    DataMigrationStudioService.stageReservations(mig.id, [
      {
        legacyId: "OPERA_BK_9901",
        guestName: "Alexander Wright",
        guestEmail: "alex.wright@example.com",
        legacyRoomTypeCode: "DLX_K",
        checkInDate: "2026-12-05",
        checkOutDate: "2026-12-08",
        adults: 2,
        totalAmountCents: 75000,
        advanceDepositCents: 25000,
        externalOtaReference: "BOOKING_EXP_77812",
        propertyId: "prop_horizon_bay",
      },
      {
        legacyId: "OPERA_BK_9902",
        guestName: "Elena Rostova",
        guestEmail: "elena.rostova@example.com",
        legacyRoomTypeCode: "STD_Q",
        checkInDate: "2026-12-10",
        checkOutDate: "2026-12-14",
        adults: 1,
        totalAmountCents: 60000,
        advanceDepositCents: 60000,
        externalOtaReference: "AGODA_YCS_44199",
        propertyId: "prop_horizon_bay",
      },
    ]);

    DataMigrationStudioService.reconcileJob(mig.id);

    // 3. Seed Cutover Plan
    const cutover = CutoverOrchestrationService.createCutoverPlan({
      projectId: prj.id,
      propertyId: "prop_horizon_bay",
      plannedWindowStart: "2026-12-01T02:00:00Z",
      plannedWindowEnd: "2026-12-01T05:00:00Z",
    });
    CutoverOrchestrationService.confirmSingleInventoryPublisher(cutover.id, "Sarah Jenkins");

    // 4. Seed Pilot Program
    PilotManagementService.registerPilot({
      projectId: prj.id,
      propertyId: "prop_horizon_bay",
      hotelName: "Horizon Bay Luxury Resort & Spa",
      profile: "HOTEL_WITH_RESTAURANT",
      startDate: "2026-11-20",
      targetEndDate: "2026-12-20",
    });

    // 5. Seed Customer Success & Support
    CustomerSuccessSupportService.initializeAccount({
      organizationId: "org_grand_horizon",
      assignedCsm: "David Chen, Enterprise CSM",
    });

    CustomerSuccessSupportService.createTicket({
      organizationId: "org_grand_horizon",
      propertyId: "prop_horizon_bay",
      category: "MIGRATION_ISSUE",
      severity: "SEV3",
      title: "Confirming rate code mapping for winter corporate tier",
      description: "Need to verify if CORP_ACME legacy rate code maps to Corporate Preferred plan.",
      reportedByUserId: "usr_gm_marcus",
      reportedByName: "Marcus Vance",
    });

    // 6. Seed Commercial Subscription
    CommercialOperationsService.createSubscription({
      organizationId: "org_grand_horizon",
      tier: "BUSINESS",
      totalRoomsManaged: 120,
    });

    // 7. Seed Initial Readiness Report
    LaunchReadinessEngineService.evaluateProperty({
      propertyId: "prop_horizon_bay",
      evaluatedBy: "Sarah Jenkins, Implementation Lead",
      evidence: {
        isReconciliationApproved: true,
        areFutureBookingsImported: true,
        areFolioBalancesReconciled: true,
        isSinglePublisherConfirmed: true,
        isBackupDrillPassed: true,
        arePermissionsTested: true,
        areWorkflowsVerified: true,
        isSupportReady: true,
        areOtaStatusesAccurate: true,
        isOwnerSignedOff: false, // Pending Owner Sign-off
      },
    });
  }
}

// ---------------------------------------------------------------- Get Full Launch Dashboard Data
export const getLaunchDashboardData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    ensureDemoLaunchData();

    const projects = HotelOnboardingService.listProjects();
    const migrationJobs = DataMigrationStudioService.listJobs();
    const cutoverPlans = CutoverOrchestrationService.listPlans();
    const otaPartners = OtaPartnerRegistryService.listPartners();
    const pilotProperties = PilotManagementService.listPilots();
    const trainingEnrollments = TrainingAcademyService.listEnrollments();
    const supportTickets = CustomerSuccessSupportService.listTickets();
    const commercialScorecard = CommercialOperationsService.getCommercialScorecard();
    const readinessReport = LaunchReadinessEngineService.getReport("prop_horizon_bay");

    return {
      projects,
      migrationJobs,
      cutoverPlans,
      otaPartners,
      pilotProperties,
      trainingEnrollments,
      supportTickets,
      commercialScorecard,
      readinessReport,
    };
  });

// ---------------------------------------------------------------- Create Implementation Project
export const createImplementationProjectFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string(),
        hotelName: z.string(),
        roomCount: z.number(),
        incumbentPms: z.string().optional(),
        incumbentChannelManager: z.string().optional(),
        assignedImplementationLead: z.string(),
        hotelDecisionMaker: z.string(),
        targetGoLiveDate: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const project = HotelOnboardingService.createProject(data);
    return { success: true, project };
  });

// ---------------------------------------------------------------- Authorize Project
export const authorizeProjectFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        projectId: z.string(),
        decisionMakerSignature: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const project = HotelOnboardingService.authorizeProject(
      data.projectId,
      data.decisionMakerSignature
    );
    return { success: true, project };
  });

// ---------------------------------------------------------------- Transition Onboarding Stage
export const transitionProjectStageFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        projectId: z.string(),
        stage: z.string() as z.ZodType<OnboardingStage>,
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    try {
      const project = HotelOnboardingService.transitionStage(data.projectId, data.stage);
      return { success: true, project };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

// ---------------------------------------------------------------- Create Migration Job
export const createMigrationJobFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        projectId: z.string(),
        propertyId: z.string(),
        sourceSystem: z.string(),
        rawPayload: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const job = DataMigrationStudioService.createMigrationJob(data);
    return { success: true, job };
  });

// ---------------------------------------------------------------- Reconcile Migration Job
export const reconcileMigrationJobFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        jobId: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const report = DataMigrationStudioService.reconcileJob(data.jobId);
    return { success: true, report };
  });

// ---------------------------------------------------------------- Approve Migration Job
export const approveMigrationJobFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        jobId: z.string(),
        approverName: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    try {
      const job = DataMigrationStudioService.approveMigrationJob(data.jobId, data.approverName);
      return { success: true, job };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

// ---------------------------------------------------------------- Import Migration Job
export const importMigrationJobFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        jobId: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    try {
      const result = DataMigrationStudioService.executeCanonicalImport(data.jobId);
      return { success: true, result };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

// ---------------------------------------------------------------- Confirm Single Publisher (Cutover)
export const confirmSinglePublisherFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        planId: z.string(),
        verifiedBy: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const plan = CutoverOrchestrationService.confirmSingleInventoryPublisher(
      data.planId,
      data.verifiedBy
    );
    return { success: true, plan };
  });

// ---------------------------------------------------------------- Sign Owner Cutover Approval
export const signCutoverApprovalFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        planId: z.string(),
        ownerName: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const plan = CutoverOrchestrationService.signOwnerApproval(data.planId, data.ownerName);
    return { success: true, plan };
  });

// ---------------------------------------------------------------- Activate Cutover
export const activateCutoverFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        planId: z.string(),
        actor: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    try {
      const plan = CutoverOrchestrationService.activateCutover(data.planId, data.actor);
      return { success: true, plan };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

// ---------------------------------------------------------------- Run OTA Certification
export const runOtaCertificationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        channel: z.enum([
          "BOOKING_COM",
          "EXPEDIA",
          "AGODA",
          "AIRBNB",
          "GO_MMT",
          "TRIP_COM",
          "GOOGLE_HOTEL_CENTER",
        ] as [OtaChannelId, ...OtaChannelId[]]),
        runBy: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const run = OtaPartnerRegistryService.executeCertificationRun(data.channel, data.runBy);
    return { success: true, run };
  });

// ---------------------------------------------------------------- Activate Property Channel
export const activatePropertyOtaFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        propertyId: z.string(),
        channel: z.enum([
          "BOOKING_COM",
          "EXPEDIA",
          "AGODA",
          "AIRBNB",
          "GO_MMT",
          "TRIP_COM",
          "GOOGLE_HOTEL_CENTER",
        ] as [OtaChannelId, ...OtaChannelId[]]),
        actor: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    try {
      const record = OtaPartnerRegistryService.activatePropertyChannel(
        data.propertyId,
        data.channel,
        data.actor
      );
      return { success: true, record };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  });

// ---------------------------------------------------------------- Create Support Ticket
export const createSupportTicketFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string(),
        category: z.string() as z.ZodType<TicketCategory>,
        severity: z.string() as z.ZodType<TicketSeverity>,
        title: z.string(),
        description: z.string(),
        reportedByUserId: z.string(),
        reportedByName: z.string(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const ticket = CustomerSuccessSupportService.createTicket(data);
    return { success: true, ticket };
  });

// ---------------------------------------------------------------- Grant Diagnostic Access
export const grantDiagnosticAccessFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        ticketId: z.string(),
        agentName: z.string(),
        durationMinutes: z.number().default(120),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const token = CustomerSuccessSupportService.grantDiagnosticAccess(
      data.ticketId,
      data.agentName,
      data.durationMinutes
    );
    return { success: true, token };
  });

// ---------------------------------------------------------------- Evaluate Launch Readiness
export const evaluateLaunchReadinessFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        propertyId: z.string(),
        evaluatedBy: z.string(),
        evidence: z.object({
          isReconciliationApproved: z.boolean(),
          areFutureBookingsImported: z.boolean(),
          areFolioBalancesReconciled: z.boolean(),
          isSinglePublisherConfirmed: z.boolean(),
          isBackupDrillPassed: z.boolean(),
          arePermissionsTested: z.boolean(),
          areWorkflowsVerified: z.boolean(),
          isSupportReady: z.boolean(),
          areOtaStatusesAccurate: z.boolean(),
          isOwnerSignedOff: z.boolean(),
        }),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const report = LaunchReadinessEngineService.evaluateProperty(data);
    return { success: true, report };
  });
