// AI HOTEL OS — PHASE 20
// Typed Server Functions with Zod Validation for Global Hospitality Network Intelligence & Optimization Cloud

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  networkOrganizationGraph,
  networkTrustGateway,
  federatedAnalyticsEngine,
  networkDigitalTwin,
  groupAICouncil,
  portfolioOptimizationEngine,
  competitionComplianceFirewall,
  guestReaccommodationCoordinator,
  crossPropertyWorkforce,
  sharedResourcesProcurement,
  networkDecisionContract,
  networkWorkflowCoordinator,
  setupSyntheticFiveHotelNetwork,
} from './network';

// Ensure standard synthetic network is populated on startup
let isInitialized = false;
function ensureNetworkInitialized() {
  if (!isInitialized) {
    setupSyntheticFiveHotelNetwork();
    isInitialized = true;
  }
}
ensureNetworkInitialized();

/**
 * 1. List Network Groups and Participating Properties
 */
export const listNetworkGroupsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        networkId: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    const net = data.networkId
      ? networkOrganizationGraph.getNetwork(data.networkId)
      : Array.from([networkOrganizationGraph.getNetwork('net_apex_luxury_collection')])[0];

    const participations = data.networkId ? networkOrganizationGraph.listParticipations(data.networkId) : [];

    return {
      success: true,
      network: net,
      participations,
    };
  });

/**
 * 2. Get Network Digital Twin State for Properties
 */
export const getNetworkDigitalTwinFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        networkId: z.string(),
        propertyIds: z.array(z.string()),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    const projections = data.propertyIds.map((id) => networkDigitalTwin.getPropertyState(id));
    const activeIncidents = networkDigitalTwin.listActiveIncidents(data.networkId);
    const correlations = networkDigitalTwin.correlateSharedIncidents(data.networkId);

    return {
      success: true,
      projections,
      activeIncidents,
      correlations,
    };
  });

/**
 * 3. Evaluate Cross-Property Access Permissions via Trust Gateway
 */
export const evaluateNetworkPermissionsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        requestId: z.string(),
        networkId: z.string(),
        requestingOrganizationId: z.string(),
        requestingPrincipalId: z.string(),
        sourcePropertyIds: z.array(z.string()),
        destinationPropertyId: z.string().optional(),
        businessPurpose: z.enum([
          'PORTFOLIO_REPORTING',
          'INTERNAL_OPERATIONS',
          'GUEST_REACCOMMODATION',
          'WORKFORCE_COORDINATION',
          'GROUP_PROCUREMENT_REVIEW',
          'ASSET_COORDINATION',
          'APPROVED_FINANCIAL_REPORTING',
          'SERVICE_CONTINUITY',
          'INCIDENT_COORDINATION',
        ]),
        dataClassification: z.enum([
          'NON_SENSITIVE_METADATA',
          'PROPERTY_OPERATIONAL_AGGREGATE',
          'GROUP_FINANCIAL_AGGREGATE',
          'RESTRICTED_COMMERCIAL_INFORMATION',
          'GUEST_PERSONAL_DATA',
          'EMPLOYEE_PERSONAL_DATA',
          'FINANCIAL_TRANSACTION_DATA',
          'ACCESS_CREDENTIALS',
          'DEVICE_SECURITY_DATA',
        ]),
        requestedFields: z.array(z.string()),
        processingRegion: z.string().optional(),
        cohortSize: z.number().optional(),
        hasGuestConsent: z.boolean().optional(),
        hasEmployeeConsent: z.boolean().optional(),
        hasManagerApproval: z.boolean().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    const evaluation = networkTrustGateway.evaluateRequest(data);
    return {
      success: evaluation.decision !== 'DENY',
      evaluation,
    };
  });

/**
 * 4. Query Federated Analytics Metrics
 */
export const queryFederatedAnalyticsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        networkId: z.string(),
        requestingPrincipal: z.string(),
        requestingOrganizationId: z.string(),
        sourcePropertyIds: z.array(z.string()),
        requestedMetricIds: z.array(z.string()),
        period: z.object({ start: z.string(), end: z.string() }),
        expectedMetricVersion: z.number().optional(),
        targetCurrency: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    const accessReq = {
      requestId: `req_${Date.now()}`,
      networkId: data.networkId,
      requestingOrganizationId: data.requestingOrganizationId,
      requestingPrincipalId: data.requestingPrincipal,
      sourcePropertyIds: data.sourcePropertyIds,
      businessPurpose: 'PORTFOLIO_REPORTING' as const,
      dataClassification: 'PROPERTY_OPERATIONAL_AGGREGATE' as const,
      requestedFields: data.requestedMetricIds,
    };

    const results = federatedAnalyticsEngine.queryPortfolioMetrics(
      {
        networkId: data.networkId,
        requestingPrincipal: data.requestingPrincipal,
        requestedMetricIds: data.requestedMetricIds,
        period: data.period,
        expectedMetricVersion: data.expectedMetricVersion,
        targetCurrency: data.targetCurrency,
      },
      accessReq
    );

    return {
      success: true,
      results,
    };
  });

/**
 * 5. Request AI Council Specialist Analysis
 */
export const requestAICouncilAnalysisFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        networkId: z.string(),
        role: z.enum([
          'GroupPerformanceAnalyst',
          'RegionalOperationsAnalyst',
          'RevenueRiskAnalyst',
          'WorkforceCoverageAnalyst',
          'AssetAvailabilityAnalyst',
          'GuestDisruptionAnalyst',
          'EnergyEfficiencyAnalyst',
          'ProcurementOpportunityAnalyst',
          'NetworkRiskAnalyst',
          'ScenarioEvaluationAgent',
        ]),
        topic: z.string(),
        contextData: z.record(z.string(), z.unknown()),
        permittedScopes: z.array(z.string()),
        maxToolBudget: z.number().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    const finding = groupAICouncil.conductAnalysis(data);
    return {
      success: true,
      finding,
    };
  });

/**
 * 6. Solve Portfolio Optimization Scenario
 */
export const solveOptimizationScenarioFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        networkId: z.string(),
        scenarioType: z.string(),
        sourcePropertyId: z.string(),
        candidatePropertyIds: z.array(z.string()),
        demandUnits: z.number(),
        budgetLimitUSD: z.number(),
        estimatedCostUSD: z.number(),
        availableCapacityUnits: z.number(),
        hasIntercompanyAgreement: z.boolean(),
        workerHasRequiredQualifications: z.boolean().optional(),
        workerRestHoursBetweenShifts: z.number().optional(),
        guestConsentProvided: z.boolean().optional(),
        transitDistanceKm: z.number().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    const solution = portfolioOptimizationEngine.solve(data);
    return {
      success: solution.outcome === 'FEASIBLE',
      solution,
    };
  });

/**
 * 7. Guest Re-accommodation Workflow Actions
 */
export const coordinateGuestReaccommodationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        action: z.enum(['CREATE_CASE', 'GIVE_CONSENT', 'RECEIVING_ACCEPT', 'FINALIZE']),
        networkId: z.string(),
        caseId: z.string().optional(),
        sourcePropertyId: z.string().optional(),
        sourceReservationId: z.string().optional(),
        guestId: z.string().optional(),
        incidentId: z.string().optional(),
        isOtaReservation: z.boolean().optional(),
        otaProviderName: z.string().optional(),
        idempotencyKey: z.string().optional(),
        consentToken: z.string().optional(),
        receivingPropertyId: z.string().optional(),
        availableSellableRooms: z.number().optional(),
        approverRole: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    if (data.action === 'CREATE_CASE') {
      const c = guestReaccommodationCoordinator.createCase({
        networkId: data.networkId,
        sourcePropertyId: data.sourcePropertyId!,
        sourceReservationId: data.sourceReservationId!,
        guestId: data.guestId!,
        incidentId: data.incidentId,
        isOtaReservation: data.isOtaReservation,
        otaProviderName: data.otaProviderName,
        idempotencyKey: data.idempotencyKey || `idemp_${Date.now()}`,
      });
      return { success: true, case: c };
    }

    if (data.action === 'GIVE_CONSENT') {
      const c = guestReaccommodationCoordinator.recordGuestConsent(data.caseId!, data.consentToken!);
      return { success: true, case: c };
    }

    if (data.action === 'RECEIVING_ACCEPT') {
      const c = guestReaccommodationCoordinator.recordReceivingHotelAcceptance(
        data.caseId!,
        data.receivingPropertyId!,
        data.availableSellableRooms || 0
      );
      return { success: true, case: c };
    }

    if (data.action === 'FINALIZE') {
      const c = guestReaccommodationCoordinator.finalizeReaccommodation(
        data.caseId!,
        data.approverRole || 'GeneralManager'
      );
      return { success: true, case: c };
    }

    throw new Error('Unsupported action');
  });

/**
 * 8. Network Decision Proposal & Signature Resolution
 */
export const decideNetworkProposalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        action: z.enum(['PROPOSE', 'SIGN']),
        networkId: z.string(),
        decisionId: z.string().optional(),
        title: z.string().optional(),
        businessPurpose: z.string().optional(),
        proposedPayload: z.record(z.string(), z.unknown()).optional(),
        expectedResourceVersions: z.record(z.string(), z.number()).optional(),
        requiredApproverRoles: z.array(z.string()).optional(),
        approverId: z.string().optional(),
        approverRole: z.string().optional(),
        currentResourceVersions: z.record(z.string(), z.number()).optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    ensureNetworkInitialized();
    if (data.action === 'PROPOSE') {
      const prop = networkDecisionContract.createProposal({
        networkId: data.networkId,
        title: data.title!,
        businessPurpose: data.businessPurpose!,
        proposedPayload: data.proposedPayload!,
        expectedResourceVersions: data.expectedResourceVersions || {},
        requiredApproverRoles: data.requiredApproverRoles || [],
      });
      return { success: true, proposal: prop };
    }

    if (data.action === 'SIGN') {
      const prop = networkDecisionContract.submitApproval({
        decisionId: data.decisionId!,
        approverId: data.approverId!,
        approverRole: data.approverRole!,
        payloadVerification: data.proposedPayload || {},
        currentResourceVersions: data.currentResourceVersions || {},
      });
      return { success: true, proposal: prop };
    }

    throw new Error('Unsupported action');
  });
