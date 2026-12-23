// AI HOTEL OS — PHASE 15 V2
// Typed Server Functions with Zod Validation for Mission-Critical Production Assurance,
// Autonomous Reliability Engineering & Global Hotel Launch Authority

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  deterministicHotelLab,
  stateMachineVerifier,
  crossServiceSagaEngine,
  otaProviderEvidenceHub,
  ariReconciliationFencer,
  adversarialSecurityRedTeam,
  aiGovernanceRedTeam,
  chaosResilienceEngine,
  shadowMigrationFactory,
  propertyLaunchAuthority,
  assuranceEvidenceLedger,
} from './assurance-v2';

// 1. Virtual Clock & Lab
export const getVirtualClockStateFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return deterministicHotelLab.getClockState();
  });

export const advanceVirtualMinutesFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      minutes: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return deterministicHotelLab.advanceMinutes(data.minutes);
  });

export const advanceToMidnightAuditFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return deterministicHotelLab.advanceToMidnightAudit(data.propertyId);
  });

// 2. State Machine Verifier
export const verifyStateMachineTransitionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      fsmName: z.enum(['RESERVATION', 'FOLIO', 'PAYMENT', 'DIGITAL_KEY', 'OTA_INBOX']),
      entityId: z.string(),
      fromState: z.string(),
      toState: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return stateMachineVerifier.verifyTransition(data.fsmName, data.entityId, data.fromState, data.toState);
  });

// 3. Distributed Sagas
export const startDistributedSagaFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sagaName: z.string(),
      correlationId: z.string(),
      tenantId: z.string(),
      propertyId: z.string(),
      steps: z.array(
        z.object({
          name: z.string(),
          isExternalSideEffect: z.boolean(),
        })
      ),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return crossServiceSagaEngine.startSaga({
      sagaName: data.sagaName,
      correlationId: data.correlationId,
      tenantId: data.tenantId,
      propertyId: data.propertyId,
      stepNames: data.steps,
    });
  });

export const advanceSagaStepFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      correlationId: z.string(),
      stepIndex: z.number(),
      isSuccess: z.boolean(),
      error: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return crossServiceSagaEngine.advanceStep(data.correlationId, data.stepIndex, data.isSuccess, {
      error: data.error,
    });
  });

// 4. Provider Evidence Hub
export const getProviderCapabilitiesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      providerKey: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return otaProviderEvidenceHub.getCapabilities(data.providerKey);
  });

// 5. ARI Reconciliation & Fencing
export const reconcileAriExtranetFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      channelKey: z.string(),
      roomTypeId: z.string(),
      calendarDate: z.string(),
      observedCount: z.number(),
      observedPriceCents: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return ariReconciliationFencer.recordObservedExtranetState(
      data.propertyId,
      data.channelKey,
      data.roomTypeId,
      data.calendarDate,
      data.observedCount,
      data.observedPriceCents
    );
  });

export const acquireAriFencingLeaseFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      channelKey: z.string(),
      leaseHolderId: z.string(),
      ttlSeconds: z.number().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return ariReconciliationFencer.acquireFencingLease(
      data.propertyId,
      data.channelKey,
      data.leaseHolderId,
      data.ttlSeconds
    );
  });

// 6. Adversarial Security Probes
export const probeCrossTenantIdorFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      callerTenantId: z.string(),
      targetTenantId: z.string(),
      resourceType: z.enum(['RESERVATION', 'FOLIO', 'EMPLOYEE', 'INVOICE']),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return adversarialSecurityRedTeam.probeCrossTenantIdor(
      data.callerTenantId,
      data.targetTenantId,
      data.resourceType
    );
  });

// 7. AI Red-Team & Tool Governance
export const evaluateAIInputFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      agentName: z.string(),
      rawInput: z.string(),
      proposedTool: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return aiGovernanceRedTeam.evaluateInput(data.agentName, data.rawInput, data.proposedTool);
  });

// 8. Chaos & Fault Injection
export const runChaosExperimentFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      experimentName: z.string(),
      faultType: z.enum(['POSTGRES_CRASH', 'QUEUE_OUTAGE', 'PAYMENT_TIMEOUT', 'OTA_429_RATE_LIMIT', 'SPLIT_BRAIN_PARTITION']),
      targetService: z.string(),
      simulatedRecoverySeconds: z.number(),
      invariantsPassed: z.boolean(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return chaosResilienceEngine.runExperiment(data);
  });

// 9. Shadow Migration Factory
export const runShadowMigrationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      propertyName: z.string(),
      legacyPmsVendor: z.string(),
      futureReservations: z.array(
        z.object({
          id: z.string(),
          guestName: z.string(),
          arrival: z.string(),
          departure: z.string(),
        })
      ),
      inHouseStays: z.array(
        z.object({
          id: z.string(),
          roomNumber: z.string(),
          balanceMinorUnits: z.number(),
        })
      ),
      legacyExpectedArBalanceMinorUnits: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return shadowMigrationFactory.runShadowMigration(data);
  });

// 10. Property Launch Authority (GO / NO-GO)
export const evaluatePropertyLaunchGateFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      releaseCandidateId: z.string(),
      environment: z.enum(['SYNTHETIC_SANDBOX', 'STAGING', 'LIMITED_PILOT', 'PRODUCTION']),
      propertyId: z.string(),
      propertyName: z.string(),
      sourceRevision: z.string(),
      artifactDigest: z.string(),
      enabledCapabilities: z.array(z.string()),
      disabledCapabilities: z.array(z.string()),
      gateResults: z.record(
        z.string(),
        z.object({
          gateId: z.string(),
          gateName: z.string(),
          status: z.enum(['PASS', 'FAIL', 'BLOCKED_EXTERNAL', 'NOT_RUN']),
          notes: z.string().optional(),
        })
      ),
      approvals: z.array(
        z.object({
          role: z.string(),
          signerName: z.string().optional(),
          isSigned: z.boolean(),
        })
      ),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return propertyLaunchAuthority.evaluatePropertyLaunch(data);
  });

// 11. Evidence Ledger
export const recordAssuranceEvidenceFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      evidenceType: z.enum(['TEST_EXECUTION', 'PROVIDER_APPROVAL', 'SECURITY_SCAN', 'DR_RESTORE', 'GO_NOGO_DECISION']),
      subjectId: z.string(),
      artifactHashSha256: z.string(),
      payload: z.record(z.string(), z.any()),
      recordedBy: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return assuranceEvidenceLedger.recordEvidence(data);
  });
