// AI HOTEL OS — PHASES 14 & 14 V2 ULTIMATE
// Typed Server Functions with Zod Validation for Global Hospitality Intelligence Fabric,
// Data Trust Firewall & Autonomous Executive Decision Cloud

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  dataFabricService,
  semanticKpiEngineService,
  dataQualityEngineService,
  dataLineageEngineService,
  crossSystemReconciliationService,
  portfolioBenchmarkingService,
  aiExecutiveAnalystService,
  decisionIntelligenceService,
  governanceRiskControlsService,
  privacyDataResidencyService,
  aiModelGovernanceService,
  executiveReportingStudioService,
  businessContinuityService,
  sourceRegistryService,
  // Phase 14 V2 Additions
  masterDataMappingService,
  dataContractsEngineService,
  temporalIntelligenceService,
  dataTrustFirewallService,
  reconciliationEngineV2Service,
  executiveAiGatewayService,
  executiveDecisionMemoryService,
  portfolioComparabilityEngineService,
  reportFactoryV2Service,
  analyticsReliabilityCostService,
} from './intelligence';

function seedDemoExecutiveData(tenantId = 'tenant_grand_horizon') {
  const today = '2026-11-18';
  const yesterday = '2026-11-17';

  // Seed profiles if not present
  if (portfolioBenchmarkingService.listProperties(tenantId).length === 0) {
    portfolioBenchmarkingService.registerProperty({
      propertyId: 'prop_horizon_bay',
      tenantId,
      propertyName: 'Grand Horizon Bay Resort',
      roomCount: 120,
      tier: 'LUXURY',
      region: 'North America East',
    });
    portfolioBenchmarkingService.registerProperty({
      propertyId: 'prop_horizon_palace',
      tenantId,
      propertyName: 'Horizon Palace & Spa',
      roomCount: 150,
      tier: 'LUXURY',
      region: 'North America East',
    });
  }

  // Seed snapshots if not present
  if (!dataFabricService.getAnalyticalSnapshot(tenantId, 'prop_horizon_bay', today)) {
    dataFabricService.recordAnalyticalSnapshot({
      id: 'snap-bay-today',
      tenantId,
      propertyId: 'prop_horizon_bay',
      businessDate: today,
      roomsAvailable: 120,
      roomsSold: 98,
      roomsOutOfOrder: 2,
      totalRevenueMinorUnits: 3450000,
      roomRevenueMinorUnits: 2450000,
      fnbRevenueMinorUnits: 800000,
      otherRevenueMinorUnits: 200000,
      grossOperatingProfitMinorUnits: 1420000,
      laborCostMinorUnits: 820000,
      energyKwh: 3100,
      guestSatisfactionScore: 94,
      otaCommissionMinorUnits: 220000,
      overtimeHours: 24,
      updatedAt: new Date().toISOString(),
    });

    dataFabricService.recordAnalyticalSnapshot({
      id: 'snap-bay-yesterday',
      tenantId,
      propertyId: 'prop_horizon_bay',
      businessDate: yesterday,
      roomsAvailable: 120,
      roomsSold: 85,
      roomsOutOfOrder: 2,
      totalRevenueMinorUnits: 2950000,
      roomRevenueMinorUnits: 2040000,
      fnbRevenueMinorUnits: 720000,
      otherRevenueMinorUnits: 190000,
      grossOperatingProfitMinorUnits: 1180000,
      laborCostMinorUnits: 790000,
      energyKwh: 3050,
      guestSatisfactionScore: 92,
      otaCommissionMinorUnits: 260000,
      overtimeHours: 18,
      updatedAt: new Date().toISOString(),
    });
  }

  // Seed demo decision if none
  if (decisionIntelligenceService.listDecisions(tenantId).length === 0) {
    decisionIntelligenceService.createDecision({
      id: 'dec-2026-q4-pricing',
      tenantId,
      title: 'Dynamic Midweek Rate Yield Elevation',
      description: 'Implement AI-guided midweek rate adjustments to capture corporate and premium leisure bookings.',
      category: 'REVENUE_PRICING',
      ownerId: 'usr-cfo-elena',
      targetKpiCode: 'REVPAR',
      baselineValue: 17000,
      targetDelta: 1500,
    });
  }
}

/**
 * 1. Executive Suite Overview: Key Portfolio Metrics & Health
 */
export const getExecutiveOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    seedDemoExecutiveData(tenantId);
    const today = '2026-11-18';
    const yesterday = '2026-11-17';

    const snapToday = dataFabricService.getAnalyticalSnapshot(tenantId, 'prop_horizon_bay', today);
    const snapYesterday = dataFabricService.getAnalyticalSnapshot(tenantId, 'prop_horizon_bay', yesterday);

    const snapshots = dataFabricService.listSnapshots(tenantId, undefined, today, today);
    const portfolioSummary = semanticKpiEngineService.computePortfolioSummary(
      tenantId,
      snapshots.length > 0 ? snapshots : snapToday ? [snapToday] : [],
      today
    );

    const isFinanceDegraded = dataQualityEngineService.isDashboardDegraded(tenantId, 'FINANCE');
    const grcScorecard = governanceRiskControlsService.getComplianceScorecard(tenantId);
    const continuityStatus = businessContinuityService.getContinuityStatus();

    return {
      portfolioSummary,
      snapToday,
      snapYesterday,
      isFinanceDegraded,
      grcScorecard,
      continuityStatus,
    };
  });

/**
 * 2. Semantic Metric Catalog
 */
export const getSemanticMetricsCatalogFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return semanticKpiEngineService.listMetrics();
  });

/**
 * 3. Calculate Semantic Metric with Audit Trail
 */
export const calculateSemanticMetricFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      metricCode: z.string(),
      inputs: z.record(z.string(), z.number()),
    })
  )
  .handler(async ({ data }) => {
    return semanticKpiEngineService.calculateMetric(data.metricCode, data.inputs);
  });

/**
 * 4. Data Quality Findings & Dashboard Degradation
 */
export const getDataQualityFindingsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    const findings = dataQualityEngineService.listFindings(tenantId);
    const isDegraded = dataQualityEngineService.isDashboardDegraded(tenantId, 'FINANCE');
    return { findings, isDegraded };
  });

/**
 * 5. Verify Trial Balance Equality Check
 */
export const verifyTrialBalanceFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      totalDebitsMinorUnits: z.number(),
      totalCreditsMinorUnits: z.number(),
      contextInfo: z.string().optional(),
    })
  )
  .handler(async ({ data }) => {
    return dataQualityEngineService.verifyTrialBalance(
      data.tenantId,
      data.totalDebitsMinorUnits,
      data.totalCreditsMinorUnits,
      data.contextInfo
    );
  });

/**
 * 6. Resolve Data Quality Finding
 */
export const resolveQualityFindingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      findingId: z.string(),
      note: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return dataQualityEngineService.resolveFinding(data.findingId, data.note);
  });

/**
 * 7. OpenLineage Lineage Graph & Metric Origin
 */
export const getDataLineageFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ targetId: z.string().optional(), metricCode: z.string().optional() }))
  .handler(async ({ data }) => {
    if (data.metricCode) {
      const trace = dataLineageEngineService.traceMetricOrigin(data.metricCode);
      return { trace };
    }
    const target = data.targetId || 'dash.executive_overview';
    const upstream = dataLineageEngineService.getUpstreamLineage(target);
    return { upstream };
  });

/**
 * 8. Cross-System Reconciliations
 */
export const getReconciliationsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    return crossSystemReconciliationService.listRuns(tenantId);
  });

/**
 * 9. Run Cross-System Reconciliation
 */
export const runReconciliationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string(),
      tenantId: z.string(),
      reconciliationType: z.enum([
        'PMS_ROOM_NIGHTS_VS_REPORTING',
        'POS_SALES_VS_GL_REVENUE',
        'OTA_HUB_VS_PMS_RESERVATIONS',
        'WORKFORCE_PUNCH_VS_PAYROLL',
      ]),
      sourceValue: z.number(),
      targetValue: z.number(),
      thresholdPercentage: z.number().optional(),
    })
  )
  .handler(async ({ data }) => {
    return crossSystemReconciliationService.runReconciliation(data);
  });

/**
 * 10. Portfolio Benchmarking & Rankings
 */
export const getPortfolioBenchmarksFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ tenantId: z.string(), metricCode: z.string() }))
  .handler(async ({ data }) => {
    seedDemoExecutiveData(data.tenantId);
    const properties = portfolioBenchmarkingService.listProperties(data.tenantId);
    const propertyMetrics = properties.map((p) => ({
      propertyId: p.propertyId,
      value: p.propertyId === 'prop_horizon_bay' ? 204.16 : 198.5,
    }));

    const rankings = portfolioBenchmarkingService.rankPortfolioProperties(data.tenantId, propertyMetrics);
    const target = properties[0];
    const benchmarkIndex = target
      ? portfolioBenchmarkingService.calculateBenchmarkIndex({
          tenantId: data.tenantId,
          propertyId: target.propertyId,
          metricCode: data.metricCode,
          propertyValue: 204.16,
          peerValues: propertyMetrics,
        })
      : null;

    return { properties, rankings, benchmarkIndex };
  });

/**
 * 11. Grounded AI Executive Analyst Query
 */
export const queryExecutiveAiAnalystFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      query: z.string(),
    })
  )
  .handler(async ({ data }) => {
    seedDemoExecutiveData(data.tenantId);
    const today = '2026-11-18';
    const yesterday = '2026-11-17';
    const current = dataFabricService.getAnalyticalSnapshot(data.tenantId, 'prop_horizon_bay', today);
    const previous = dataFabricService.getAnalyticalSnapshot(data.tenantId, 'prop_horizon_bay', yesterday);

    return aiExecutiveAnalystService.analyzeExecutiveQuery({
      tenantId: data.tenantId,
      query: data.query,
      currentSnapshot: current,
      previousSnapshot: previous,
    });
  });

/**
 * 12. Decision Intelligence & Initiative Lifecycle
 */
export const getDecisionsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    seedDemoExecutiveData(tenantId);
    return decisionIntelligenceService.listDecisions(tenantId);
  });

export const createDecisionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string(),
      tenantId: z.string(),
      title: z.string(),
      description: z.string(),
      category: z.enum([
        'REVENUE_PRICING',
        'CAPITAL_EXPENDITURE',
        'OPERATIONAL_EFFICIENCY',
        'MARKETING_ACQUISITION',
        'RISK_MITIGATION',
      ]),
      ownerId: z.string(),
      targetKpiCode: z.string(),
      baselineValue: z.number(),
      targetDelta: z.number(),
    })
  )
  .handler(async ({ data }) => {
    return decisionIntelligenceService.createDecision(data);
  });

export const transitionDecisionStateFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      decisionId: z.string(),
      nextState: z.enum([
        'DRAFT',
        'UNDER_ANALYSIS',
        'PROPOSED',
        'STAKEHOLDER_REVIEW',
        'APPROVED',
        'IMPLEMENTATION_PLANNED',
        'IN_EXECUTION',
        'MONITORING',
        'TARGET_MET',
        'TARGET_MISSED',
        'AMENDED',
        'CLOSED',
      ]),
      actorId: z.string(),
      note: z.string().optional(),
    })
  )
  .handler(async ({ data }) => {
    return decisionIntelligenceService.transitionState(data.decisionId, data.nextState, data.actorId, data.note);
  });

/**
 * 13. GRC Continuous Control Scorecard & Controls
 */
export const getGrcScorecardFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    const scorecard = governanceRiskControlsService.getComplianceScorecard(tenantId);
    const risks = governanceRiskControlsService.listRisks(tenantId);
    return { scorecard, risks };
  });

/**
 * 14. Data Privacy & Legal Hold Protected Erasure
 */
export const processPrivacyErasureFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      subjectId: z.string(),
      requestActorId: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return privacyDataResidencyService.processErasureRequest(data.tenantId, data.subjectId, data.requestActorId);
  });

/**
 * 15. AI Model Governance & Emergency Suspension Kill-Switch
 */
export const getGovernedAiModelsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return aiModelGovernanceService.listModels();
  });

export const emergencySuspendAiModelFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      modelId: z.string(),
      reason: z.string(),
      actorId: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return aiModelGovernanceService.emergencySuspendModel(data.modelId, data.reason, data.actorId);
  });

export const reinstateAiModelFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      modelId: z.string(),
      actorId: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return aiModelGovernanceService.reinstateModel(data.modelId, data.actorId);
  });

/**
 * 16. Executive Reports & Publication
 */
export const getExecutiveReportsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    return executiveReportingStudioService.listReports(tenantId);
  });

export const publishExecutiveReportFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ reportId: z.string() }))
  .handler(async ({ data }) => {
    return executiveReportingStudioService.publishReport(data.reportId);
  });

/**
 * 17. Business Continuity Status
 */
export const getBusinessContinuityStatusFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const status = businessContinuityService.getContinuityStatus();
    const services = businessContinuityService.listServices();
    return { status, services };
  });

// ============================================================================
// PHASE 14 V2 ULTIMATE EXTENSIONS
// ============================================================================

/**
 * 18. Master Data Mapping & Conflict Resolver
 */
export const getMasterDataMappingsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ tenantId: z.string(), entityType: z.string().optional() }))
  .handler(async ({ data }) => {
    return masterDataMappingService.listMappings(data.tenantId, data.entityType as any);
  });

/**
 * 19. Data Product Contract Laboratory Testing
 */
export const testDataContractLabFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      contractId: z.string(),
      version: z.number(),
      ownerTeam: z.string(),
      sourceSystem: z.string(),
      datasetId: z.string(),
      requiredFields: z.array(z.string()),
      primaryKeys: z.array(z.string()),
      tenantField: z.string(),
      currencyFields: z.array(z.string()),
      freshnessSLASeconds: z.number(),
      dataClassification: z.enum(['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED', 'HIGHLY_RESTRICTED']),
      residencyRules: z.array(z.string()),
      permittedConsumers: z.array(z.string()),
      samplePayload: z.record(z.string(), z.unknown()),
    })
  )
  .handler(async ({ data }) => {
    const draft = dataContractsEngineService.registerContractDraft(data);
    return dataContractsEngineService.runContractLaboratoryTest(draft, data.samplePayload);
  });

/**
 * 20. Temporal As-Of Cutoff & Restatement Comparison
 */
export const compareHistoricalReportViewFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      propertyBusinessDate: z.string(),
      historicalCutoff: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return temporalIntelligenceService.compareHistoricalVsCurrentView(
      data.tenantId,
      data.propertyId,
      data.propertyBusinessDate,
      data.historicalCutoff
    );
  });

/**
 * 21. Data Trust Firewall Pipeline Evaluation
 */
export const evaluateDataTrustPipelineFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      evaluationId: z.string(),
      tenantId: z.string(),
      datasetId: z.string(),
      businessDate: z.string(),
      isSchemaValid: z.boolean(),
      isFresh: z.boolean(),
      isTrialBalanceEqual: z.boolean(),
      hasCrossSystemDiscrepancy: z.boolean(),
      isClassificationApproved: z.boolean(),
      isCalculationValid: z.boolean(),
    })
  )
  .handler(async ({ data }) => {
    return dataTrustFirewallService.evaluatePipeline(data);
  });

/**
 * 22. Cross-System Reconciliation 2.0
 */
export const getReconciliationRunsV2Fn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    return reconciliationEngineV2Service.listRuns(tenantId);
  });

/**
 * 23. Executive AI Gateway (Typed Tool Execution)
 */
export const queryExecutiveAiGatewayFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      analysisId: z.string(),
      tenantId: z.string(),
      query: z.string(),
      requestedTools: z.array(z.object({ name: z.string(), args: z.record(z.string(), z.unknown()) })),
      hasCompleteData: z.boolean(),
      isFinancialUnbalanced: z.boolean().optional(),
      isCausalQuestion: z.boolean().optional(),
    })
  )
  .handler(async ({ data }) => {
    return executiveAiGatewayService.executeGroundedQuery(data);
  });

/**
 * 24. Executive Decision Cases 2.0 (11-State Machine)
 */
export const getExecutiveDecisionCasesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    return executiveDecisionMemoryService.listCases(tenantId);
  });

/**
 * 25. Portfolio Comparability & Cohort Safety Check
 */
export const evaluatePortfolioComparabilityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      targetPropertyId: z.string(),
      peerPropertyId: z.string(),
      cohortSize: z.number(),
    })
  )
  .handler(async ({ data }) => {
    const comparability = portfolioComparabilityEngineService.evaluateComparability(
      data.targetPropertyId,
      data.peerPropertyId
    );
    const disclosureSafety = portfolioComparabilityEngineService.checkCohortDisclosureSafety(data.cohortSize);
    return { comparability, disclosureSafety };
  });

/**
 * 26. Report Factory 2.0 & Restatement Revisions
 */
export const getExecutiveReportsV2Fn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    return reportFactoryV2Service.listReports(tenantId);
  });

/**
 * 27. Analytics Cost & Workload Budget Intelligence
 */
export const getAnalyticsCostAndBudgetFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((tenantId: string) => tenantId)
  .handler(async ({ data: tenantId }) => {
    return analyticsReliabilityCostService.getTenantMonthlyTotalCostCents(tenantId);
  });
