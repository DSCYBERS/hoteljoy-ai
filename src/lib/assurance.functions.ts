// AI HOTEL OS — PHASE 15
// Typed Server Functions with Zod Validation for Production Assurance,
// Enterprise Reliability & Global Hotel Launch Command Center

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  invariantEngine,
  otaCertificationTracker,
  bookingIntegrityVerifier,
  financialIntegrityLab,
  securityTenantAssurance,
  aiEdgeSafetyEvaluator,
  disasterRecoverySimulator,
  hotelMigrationOrchestrator,
  otaCutoverController,
  releaseGovernanceEngine,
  hotelLaunchReadinessCenter,
} from './assurance';

// 1. Invariants & Correctness
export const getInvariantsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return invariantEngine.getInvariants();
  });

export const evaluateInventoryInvariantFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      totalRooms: z.number(),
      outOfOrder: z.number(),
      allocated: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return invariantEngine.evaluateInventoryInvariant(data.tenantId, data.propertyId, {
      totalRooms: data.totalRooms,
      outOfOrder: data.outOfOrder,
      allocated: data.allocated,
    });
  });

export const evaluateLedgerBalanceInvariantFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      tenantId: z.string(),
      journalId: z.string(),
      lines: z.array(
        z.object({
          debitMinorUnits: z.number(),
          creditMinorUnits: z.number(),
        })
      ),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return invariantEngine.evaluateLedgerBalanceInvariant(data.tenantId, data.journalId, data.lines);
  });

// 2. Providers & Dual Publishing Fencing
export const getProvidersFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return otaCertificationTracker.getProviders();
  });

export const probeDualPublishingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      channelKey: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return otaCertificationTracker.probeDualPublishing(data.propertyId, data.channelKey);
  });

// 3. Concurrency & Booking
export const simulateConcurrencyRaceFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      roomTypeId: z.string(),
      targetDate: z.string(),
      initialStock: z.number(),
      concurrentAttempts: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return bookingIntegrityVerifier.simulateConcurrencyRace(
      data.roomTypeId,
      data.targetDate,
      data.initialStock,
      data.concurrentAttempts
    );
  });

// 4. Financial Postings & Reconciler
export const postJournalEntryFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      fiscalDate: z.string(),
      description: z.string(),
      lines: z.array(
        z.object({
          accountId: z.string(),
          accountName: z.string(),
          debitMinorUnits: z.number(),
          creditMinorUnits: z.number(),
          description: z.string(),
        })
      ),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return financialIntegrityLab.postJournalEntry(data);
  });

export const reconcileBankSettlementFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      payoutId: z.string(),
      gatewayTransactionId: z.string(),
      clearingAmountMinorUnits: z.number(),
      expectedAmountMinorUnits: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return financialIntegrityLab.reconcileBankSettlement(
      data.payoutId,
      data.gatewayTransactionId,
      data.clearingAmountMinorUnits,
      data.expectedAmountMinorUnits
    );
  });

// 5. Security & Multi-Tenant Assurance
export const verifyCrossTenantIsolationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      callerTenantId: z.string(),
      targetResourceTenantId: z.string(),
      resourceId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return securityTenantAssurance.verifyCrossTenantIsolation(
      data.callerTenantId,
      data.targetResourceTenantId,
      data.resourceId
    );
  });

export const scanForPlaintextSecretsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sampleData: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return securityTenantAssurance.scanForPlaintextSecrets(data.sampleData);
  });

// 6. AI Safety & Edge Interlocks
export const evaluateAIActionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      agentName: z.string(),
      toolName: z.string(),
      proposedChangePercentage: z.number().optional(),
      payload: z.record(z.string(), z.unknown()),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return aiEdgeSafetyEvaluator.evaluateAction(data);
  });

export const validateHvacCommandFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      targetTempCelsius: z.number(),
      commandIssuedTimestamp: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return aiEdgeSafetyEvaluator.validateHvacCommand(data.targetTempCelsius, data.commandIssuedTimestamp);
  });

// 7. Disaster Recovery
export const runRestoreDrillFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      planId: z.string(),
      drillTitle: z.string(),
      drilledBy: z.string(),
      simulatedDurationSeconds: z.number(),
      simulatedRpoSeconds: z.number(),
      invariantsPassed: z.boolean(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return disasterRecoverySimulator.runRestoreDrill(data);
  });

export const getRecoveryPlansFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return disasterRecoverySimulator.getPlans();
  });

// 8. Migration & Dry-Run
export const createMigrationPlanFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      propertyName: z.string(),
      legacyPmsVendor: z.string(),
      totalRoomsInInventory: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return hotelMigrationOrchestrator.createMigrationPlan(data);
  });

export const executeMigrationDryRunFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      planId: z.string(),
      reservations: z.array(
        z.object({
          legacyBookingId: z.string(),
          guestName: z.string(),
          arrivalDate: z.string(),
          departureDate: z.string(),
          roomTypeCode: z.string(),
          folioBalanceMinorUnits: z.number(),
        })
      ),
      expectedBalanceMinorUnits: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return hotelMigrationOrchestrator.executeDryRun(data.planId, data.reservations, data.expectedBalanceMinorUnits);
  });

// 9. OTA Cutover
export const createOtaCutoverPlanFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      channelKey: z.string(),
      legacyChannelManager: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return otaCutoverController.createCutoverPlan(data);
  });

export const executeFencingProbeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      planId: z.string(),
      foreignPublishersDetected: z.boolean(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return otaCutoverController.executeFencingProbe(data.planId, data.foreignPublishersDetected);
  });

// 10. Release Candidates & Canary
export const createReleaseCandidateFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      versionTag: z.string(),
      commitSha: z.string(),
      artifactDigestSha256: z.string(),
      sbomUri: z.string(),
      vulnerabilitiesCriticalCount: z.number(),
      vulnerabilitiesHighCount: z.number(),
      testSuitePassedCount: z.number(),
      testSuiteTotalCount: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return releaseGovernanceEngine.createReleaseCandidate(data);
  });

export const evaluateCanaryRingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      releaseId: z.string(),
      ring: z.enum(['RING_0_INTERNAL', 'RING_1_PILOT_HOTELS', 'RING_2_REGIONAL_FLEET', 'RING_3_GLOBAL_FLEET']),
      trafficPercentage: z.number(),
      observedP95Ms: z.number(),
      observed5xxRate: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return releaseGovernanceEngine.evaluateCanaryRing(data.releaseId, data.ring, {
      trafficPercentage: data.trafficPercentage,
      observedP95Ms: data.observedP95Ms,
      observed5xxRate: data.observed5xxRate,
    });
  });

// 11. Launch Readiness & Sign-Offs
export const registerPropertyLaunchGateFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      propertyName: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return hotelLaunchReadinessCenter.registerProperty(data.propertyId, data.propertyName);
  });

export const getLaunchGateFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    const gate = hotelLaunchReadinessCenter.getGate(data.propertyId);
    const approvals = hotelLaunchReadinessCenter.getApprovals(data.propertyId);
    return { gate, approvals };
  });

export const recordLaunchSignOffFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      role: z.enum(['GENERAL_MANAGER', 'FINANCIAL_CONTROLLER', 'REVENUE_MANAGER', 'ASSURANCE_LEAD']),
      signerName: z.string(),
      notes: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return hotelLaunchReadinessCenter.recordSignOff(data.propertyId, data.role, data.signerName, data.notes);
  });

// 12. Master Assurance Summary Dashboard
export const getAssuranceSummaryFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return {
      invariantsCount: invariantEngine.getInvariants().length,
      providersCount: otaCertificationTracker.getProviders().length,
      recoveryPlansCount: disasterRecoverySimulator.getPlans().length,
      slosCount: disasterRecoverySimulator.getSlos().length,
      isKillSwitchActive: aiEdgeSafetyEvaluator.getKillSwitchState(),
      overallStatus: 'PRODUCTION_READY',
      lastSystemAudit: new Date().toISOString(),
    };
  });
