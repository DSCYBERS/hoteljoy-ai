// AI HOTEL OS — PHASE 16
// Typed Server Functions with Zod Validation for Global Hotel Fleet Operations,
// AI Customer Success & Autonomous Support Cloud

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  tenantProvisioningOrchestrator,
  propertyOnboardingFactory,
  fleetHealthMonitor,
  integrationOperationsCenter,
  supportCaseEngine,
  aiSupportCopilot,
  selfHealingOrchestrator,
  slaEscalationClock,
  customerSuccessIntelligence,
  commercialSubscriptionOps,
  featureFlagController,
  justInTimeSupportAccess,
  customerOffboardingManager,
  finOpsCapacityPlanner,
} from './fleet';

// 1. Tenant Lifecycle & Provisioning
export const createTenantLifecycleFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      tenantName: z.string(),
      tier: z.enum(['STANDARD', 'PREMIUM', 'ENTERPRISE']).optional(),
      primaryContact: z.object({
        name: z.string(),
        email: z.string().email(),
        phone: z.string().optional(),
      }),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return tenantProvisioningOrchestrator.createTenant(data);
  });

export const transitionTenantLifecycleFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      toState: z.enum([
        'LEAD_PROSPECT', 'EVALUATION_TRIAL', 'CONTRACT_NEGOTIATION',
        'PROVISIONING_QUEUED', 'PROVISIONING_ACTIVE', 'ONBOARDING_IN_PROGRESS',
        'PHASE15_GATE_VERIFYING', 'LIVE_OPERATIONAL', 'ACTIVE_HEALTHY',
        'UNDER_SUPERVISION', 'PAYMENT_DELINQUENT', 'SUSPENDED_GRACE',
        'FROZEN_RESTRICTED', 'OFFBOARDING_SCHEDULED', 'TERMINATED_ARCHIVED',
      ]),
      actorId: z.string(),
      reason: z.string(),
      bypassChecks: z.boolean().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return tenantProvisioningOrchestrator.transitionState(data);
  });

export const submitProvisioningRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      requestedBy: z.string(),
      tier: z.enum(['STANDARD', 'PREMIUM', 'ENTERPRISE']),
      targetRegion: z.string().optional(),
      idempotencyKey: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return tenantProvisioningOrchestrator.submitProvisioningRequest(data);
  });

export const executeProvisioningFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      requestId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return tenantProvisioningOrchestrator.executeProvisioning(data.requestId);
  });

// 2. Property Onboarding Factory
export const createOnboardingProjectFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      propertyId: z.string(),
      propertyName: z.string(),
      templateName: z.enum(['BOUTIQUE_HOTEL', 'LUXURY_RESORT', 'AIRPORT_TRANSIT', 'EXTENDED_STAY']),
      targetGoLive: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return propertyOnboardingFactory.createOnboardingProject(data);
  });

export const completeOnboardingCheckpointFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      checkpointCode: z.string(),
      completedBy: z.string(),
      evidenceNotes: z.string(),
      status: z.enum(['PENDING', 'IN_REVIEW', 'PASSED', 'REJECTED', 'WAIVED']).optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return propertyOnboardingFactory.completeCheckpoint(data);
  });

export const recordPhase15GateVerificationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      verificationToken: z.string(),
      passed: z.boolean(),
      verificationReportSummary: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return propertyOnboardingFactory.recordPhase15GateVerification(data);
  });

export const activatePropertyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      actorId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return propertyOnboardingFactory.activateProperty(data);
  });

// 3. Fleet Health Monitor
export const ingestFleetTelemetryFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      propertyId: z.string(),
      latencyP95Ms: z.number(),
      errorRatePct: z.number(),
      syncLagSec: z.number(),
      edgeConnectivityPct: z.number(),
      timestamp: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return fleetHealthMonitor.ingestTelemetry(data);
  });

export const getFleetOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return fleetHealthMonitor.getFleetOverview();
  });

// 4. Integration Operations Center
export const updateIntegrationConnectorFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      category: z.enum(['OTA', 'PAYMENT', 'LOCK', 'GATEWAY', 'ERP']),
      providerName: z.string(),
      isSuccess: z.boolean(),
      errorDetail: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return integrationOperationsCenter.registerOrUpdateConnector(data);
  });

export const tripCircuitBreakerFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      category: z.enum(['OTA', 'PAYMENT', 'LOCK', 'GATEWAY', 'ERP']),
      providerName: z.string(),
      reason: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return integrationOperationsCenter.tripCircuitBreaker(data);
  });

export const resetCircuitBreakerFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      propertyId: z.string(),
      category: z.enum(['OTA', 'PAYMENT', 'LOCK', 'GATEWAY', 'ERP']),
      providerName: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return integrationOperationsCenter.resetCircuitBreaker(data);
  });

// 5. Support Command Center
export const createSupportCaseFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      propertyId: z.string().optional(),
      title: z.string(),
      description: z.string(),
      category: z.string(),
      priority: z.enum(['P1_CRITICAL', 'P2_MAJOR', 'P3_STANDARD', 'P4_LOW']),
      actorId: z.string(),
      actorRole: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    const sc = supportCaseEngine.createCase(data);
    slaEscalationClock.startClock({
      caseId: sc.id,
      tier: 'ENTERPRISE',
      priority: sc.priority,
      createdAt: sc.createdAt,
    });
    return sc;
  });

export const assignSupportCaseFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      caseId: z.string(),
      assigneeId: z.string(),
      actorId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return supportCaseEngine.assignCase(data);
  });

// 6. AI Support Copilot
export const diagnoseSupportCaseAIFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      caseId: z.string(),
      organizationId: z.string(),
      propertyId: z.string().optional(),
      title: z.string(),
      description: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return aiSupportCopilot.diagnoseCase(data);
  });

// 7. Self-Healing Remediation
export const simulateRemediationRunbookFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      runbookCode: z.string(),
      propertyId: z.string(),
      caseId: z.string().optional(),
      triggeredBy: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return selfHealingOrchestrator.simulateRunbook(data);
  });

export const approveRemediationExecutionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      executionId: z.string(),
      supervisorId: z.string(),
      secondApproverId: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return selfHealingOrchestrator.approveExecution(data);
  });

export const executeRemediationRunbookFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      executionId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return selfHealingOrchestrator.executeRemediation(data.executionId);
  });

// 8. Just-in-Time (JIT) Support Access
export const requestJITAccessGrantFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      propertyId: z.string().optional(),
      supportEngineerId: z.string(),
      supervisorId: z.string(),
      justificationTicketId: z.string(),
      reason: z.string(),
      requestedRoles: z.array(z.string()),
      durationMinutes: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return justInTimeSupportAccess.requestGrant(data);
  });

export const revokeJITAccessGrantFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      grantId: z.string(),
      revokedBy: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return justInTimeSupportAccess.revokeGrant(data.grantId, data.revokedBy);
  });

// 9. Customer Success Intelligence
export const evaluateCustomerHealthFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      dailyActiveStaff: z.number(),
      reservationsHandled: z.number(),
      p1IncidentsCount: z.number(),
      csatAverage: z.number(),
      daysOverdueInvoices: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return customerSuccessIntelligence.evaluateCustomerHealth(data);
  });

// 10. Commercial Subscriptions
export const reconcileSubscriptionBillingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      billingCycle: z.string(),
      actualActiveRooms: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return commercialSubscriptionOps.reconcileBillingCycle(data);
  });

export const checkEntitlementFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      featureKey: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return commercialSubscriptionOps.checkEntitlement(data);
  });

// 11. OpenFeature Flags
export const evaluateFeatureFlagFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      flagKey: z.string(),
      context: z.object({
        organizationId: z.string(),
        propertyId: z.string(),
        tier: z.enum(['STANDARD', 'PREMIUM', 'ENTERPRISE']).optional(),
        region: z.string().optional(),
        propertyHealthScore: z.number().optional(),
      }),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return featureFlagController.evaluateBooleanFlag(data.flagKey, data.context);
  });

// 12. FinOps Capacity Planning
export const recordFinOpsUsageFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      propertyId: z.string(),
      billingPeriod: z.string(),
      apiRequestsCount: z.number(),
      dbStorageGb: z.number(),
      queueMessagesCount: z.number(),
      aiTokensTotal: z.number(),
      currency: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return finOpsCapacityPlanner.recordUsageAndAttributeCost(data);
  });

export const forecastFleetCapacityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      horizonDays: z.number(),
      currentActiveProperties: z.number(),
      currentFleetP95Rps: z.number(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return finOpsCapacityPlanner.forecastCapacity(data);
  });

// 13. Offboarding & Portability
export const requestDataExportArchiveFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
      requestedBy: z.string(),
      exportType: z.enum(['FULL_ARCHIVE', 'GDPR_COMPLIANCE', 'FINANCIAL_AUDIT']),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return customerOffboardingManager.requestDataExport(data);
  });

export const executeOffboardingStepsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      organizationId: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return customerOffboardingManager.executeOffboardingSteps(data.organizationId);
  });
