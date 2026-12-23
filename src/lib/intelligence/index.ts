/**
 * Phases 9 & 14 V2 — Cognitive Hotel Intelligence & Enterprise Intelligence Fabric
 * Central module exports and unified reset utility for all intelligence domain services.
 */

// Phase 9 Exports
export * from './digital-twin.server';
export * from './simulation-engine.server';
export * from './forecasting-optimization.server';
export * from './multi-agent-orchestrator.server';
export * from './autonomy-policy-engine.server';
export * from './human-approval-center.server';
export * from './model-evaluation-observability.server';

// Phase 14 V1 Exports
export * from './source-registry.server';
export * from './data-fabric.server';
export * from './semantic-kpi-engine.server';
export * from './data-quality-engine.server';
export * from './data-lineage-engine.server';
export * from './cross-system-reconciliation.server';
export * from './portfolio-benchmarking.server';
export * from './ai-executive-analyst.server';
export * from './decision-intelligence.server';
export * from './governance-risk-controls.server';
export * from './privacy-data-residency.server';
export * from './ai-model-governance.server';
export * from './executive-reporting-studio.server';
export * from './business-continuity.server';

// Phase 14 V2 Ultimate Exports
export * from './master-data-mapping.server';
export * from './data-contracts-engine.server';
export * from './temporal-intelligence.server';
export * from './data-trust-firewall.server';
export * from './reconciliation-engine-v2.server';
export * from './executive-ai-gateway.server';
export * from './executive-decision-memory.server';
export * from './portfolio-comparability-engine.server';
export * from './report-factory-v2.server';
export * from './analytics-reliability-cost.server';

// Phase 9 Stores
import { digitalTwinStore } from './digital-twin.server';
import { simulationEngine } from './simulation-engine.server';
import { forecastingOptimizer } from './forecasting-optimization.server';
import { multiAgentOrchestrator } from './multi-agent-orchestrator.server';
import { autonomyPolicyEngine } from './autonomy-policy-engine.server';
import { humanApprovalCenter } from './human-approval-center.server';
import { modelEvaluationObservability } from './model-evaluation-observability.server';

// Phase 14 V1 Stores
import { sourceRegistryService } from './source-registry.server';
import { dataFabricService } from './data-fabric.server';
import { semanticKpiEngineService } from './semantic-kpi-engine.server';
import { dataQualityEngineService } from './data-quality-engine.server';
import { dataLineageEngineService } from './data-lineage-engine.server';
import { crossSystemReconciliationService } from './cross-system-reconciliation.server';
import { portfolioBenchmarkingService } from './portfolio-benchmarking.server';
import { aiExecutiveAnalystService } from './ai-executive-analyst.server';
import { decisionIntelligenceService } from './decision-intelligence.server';
import { governanceRiskControlsService } from './governance-risk-controls.server';
import { privacyDataResidencyService } from './privacy-data-residency.server';
import { aiModelGovernanceService } from './ai-model-governance.server';
import { executiveReportingStudioService } from './executive-reporting-studio.server';
import { businessContinuityService } from './business-continuity.server';

// Phase 14 V2 Stores
import { masterDataMappingService } from './master-data-mapping.server';
import { dataContractsEngineService } from './data-contracts-engine.server';
import { temporalIntelligenceService } from './temporal-intelligence.server';
import { dataTrustFirewallService } from './data-trust-firewall.server';
import { reconciliationEngineV2Service } from './reconciliation-engine-v2.server';
import { executiveAiGatewayService } from './executive-ai-gateway.server';
import { executiveDecisionMemoryService } from './executive-decision-memory.server';
import { portfolioComparabilityEngineService } from './portfolio-comparability-engine.server';
import { reportFactoryV2Service } from './report-factory-v2.server';
import { analyticsReliabilityCostService } from './analytics-reliability-cost.server';

/**
 * Unified reset utility for all intelligence and governance domain stores across Phase 9, Phase 14 V1 & V2.
 */
export function resetAllIntelligenceServices(): void {
  // Phase 9
  digitalTwinStore.reset();
  simulationEngine.reset();
  forecastingOptimizer.reset();
  multiAgentOrchestrator.reset();
  autonomyPolicyEngine.reset();
  humanApprovalCenter.reset();
  modelEvaluationObservability.reset();

  // Phase 14 V1
  sourceRegistryService.reset();
  dataFabricService.reset();
  semanticKpiEngineService.reset();
  dataQualityEngineService.reset();
  dataLineageEngineService.reset();
  crossSystemReconciliationService.reset();
  portfolioBenchmarkingService.reset();
  aiExecutiveAnalystService.reset();
  decisionIntelligenceService.reset();
  governanceRiskControlsService.reset();
  privacyDataResidencyService.reset();
  aiModelGovernanceService.reset();
  executiveReportingStudioService.reset();
  businessContinuityService.reset();

  // Phase 14 V2
  masterDataMappingService.reset();
  dataContractsEngineService.reset();
  temporalIntelligenceService.reset();
  dataTrustFirewallService.reset();
  reconciliationEngineV2Service.reset();
  executiveAiGatewayService.reset();
  executiveDecisionMemoryService.reset();
  portfolioComparabilityEngineService.reset();
  reportFactoryV2Service.reset();
  analyticsReliabilityCostService.reset();
}
