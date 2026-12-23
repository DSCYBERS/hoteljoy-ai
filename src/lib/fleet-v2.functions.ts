// AI HOTEL OS — PHASE 16 V2
// Typed Server Functions with Zod Validation for Global Hospitality Fleet Reliability,
// Autonomous Operations & Enterprise Customer Trust Cloud

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  tenantProvisioningSagaEngine,
  onboardingDependencyGraphEngine,
  propertyCapabilityReadinessEngine,
  businessIntegrityProbesEngine,
  fleetDigitalTwinEngine,
  otaFleetOperationsEngine,
  financeIntegrationHealthEngine,
  sliSloEngineV2,
  incidentCommandAutomationEngine,
  zeroTrustSupportSessionsEngine,
  supportAIMultiAgentNetwork,
  recoverySafetyKernel,
  fleetReleaseOrchestrator,
  customerTrustPortalEngine,
  operationsEvidenceRegistry,
} from './fleet-v2';

// 1. SAGA Provisioning
export const initiateProvisioningSagaFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      tenantName: z.string(),
      tier: z.enum(['STANDARD', 'PREMIUM', 'ENTERPRISE']),
      targetRegion: z.string(),
      roomQuotaRequested: z.number(),
      idempotencyKey: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return tenantProvisioningSagaEngine.initiateSaga(data);
  });

export const reconcileProvisioningSagaFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sagaId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return tenantProvisioningSagaEngine.reconcileSaga(data.sagaId);
  });

// 2. Onboarding Dependency Graph
export const satisfyOnboardingNodeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      nodeCode: z.string(),
      actorId: z.string(),
      evidenceNotes: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return onboardingDependencyGraphEngine.satisfyNode(data);
  });

// 3. Capability Readiness
export const updateCapabilityReadinessFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      capability: z.enum([
        'PMS', 'DIRECT_BOOKING', 'OTA_ARI', 'OTA_RESERVATIONS', 'PAYMENTS',
        'POS', 'FINANCE', 'GUEST_PORTAL', 'DIGITAL_KEYS', 'WORKFORCE',
        'AI_AGENTS', 'SMART_PROPERTY', 'ENTERPRISE_ANALYTICS',
      ]),
      toStatus: z.enum([
        'NOT_CONFIGURED', 'CONFIGURING', 'TESTING', 'EXTERNAL_APPROVAL_PENDING',
        'PHASE15_BLOCKED', 'PILOT_READY', 'PILOT_ACTIVE', 'PRODUCTION_APPROVED',
        'PRODUCTION_ACTIVE', 'SUSPENDED', 'UNKNOWN',
      ]),
      phase15GateToken: z.string().optional(),
      notes: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return propertyCapabilityReadinessEngine.updateStatus(data);
  });

// 4. Business Integrity Probes
export const runBusinessIntegrityProbeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      probeFamily: z.enum([
        'DIRECT_BOOKING_READINESS', 'PMS_RESERVATION_PATH', 'OTA_INBOX_PROCESSING',
        'ARI_QUEUE_PROGRESS', 'PAYMENT_PROVIDER_STATUS', 'FINANCIAL_POSTING_PIPELINE',
      ]),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return businessIntegrityProbesEngine.runProbe(data);
  });

// 5. Fleet Digital Operations Twin
export const queryFleetDigitalTwinFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      callerOrgId: z.string(),
      callerRegion: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return fleetDigitalTwinEngine.queryTwinWithAuth(data);
  });

// 6. SLI / SLO Engine 2.0
export const evaluateSLIFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sliName: z.string(),
      goodEvents: z.number(),
      totalEvents: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return sliSloEngineV2.evaluateSLI(data);
  });

export const calculateErrorBudgetFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sliName: z.string(),
      goodEvents: z.number(),
      totalEvents: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return sliSloEngineV2.calculateErrorBudget(data);
  });

// 7. Incident Command Automation
export const createIncidentV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      title: z.string(),
      severity: z.enum(['SEV1_CRITICAL', 'SEV2_MAJOR', 'SEV3_STANDARD']),
      affectedProperties: z.array(z.string()),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return incidentCommandAutomationEngine.createIncident(data);
  });

export const closeIncidentV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      incidentId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return incidentCommandAutomationEngine.closeIncident(data.incidentId);
  });

// 8. Zero-Trust Support Sessions
export const requestZeroTrustSessionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      caseId: z.string(),
      organizationId: z.string(),
      propertyId: z.string().optional(),
      engineerId: z.string(),
      supervisorId: z.string(),
      requiresCustomerApproval: z.boolean().optional(),
      durationMinutes: z.number().optional(),
      stepUpCompleted: z.boolean().optional(),
      isBreakGlass: z.boolean().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return zeroTrustSupportSessionsEngine.requestSession(data);
  });

export const revokeZeroTrustSessionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sessionId: z.string(),
      reason: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return zeroTrustSupportSessionsEngine.revokeSession(data.sessionId, data.reason);
  });

// 9. Autonomous Recovery Safety Kernel
export const simulateRecoveryRunbookFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      runbookCode: z.string(),
      propertyId: z.string(),
      riskClass: z.enum(['R0', 'R1', 'R2', 'R3', 'R4']),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return recoverySafetyKernel.simulateRunbook(data);
  });

export const executeRecoveryLiveFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      executionId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return recoverySafetyKernel.executeLive(data);
  });

export const engageRecoveryKillSwitchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      scope: z.enum(['GLOBAL', 'REGION', 'TENANT', 'PROPERTY', 'SERVICE', 'RUNBOOK']),
      target: z.string(),
      reason: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return recoverySafetyKernel.engageKillSwitch(data);
  });

// 10. Customer Trust Portal
export const getCustomerTrustViewFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      requestedOrgId: z.string(),
      authenticatedOrgId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return customerTrustPortalEngine.getCustomerTrustView(data);
  });
