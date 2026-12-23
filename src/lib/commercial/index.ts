/**
 * Phase 17: Global Hotel Commercial Growth, Enterprise Sales & Partner Network OS
 * Barrel exports for commercial domain services.
 */

import { hotelMarketRegistry } from './hotel-market-intelligence.server';
import { accountIdentityGraph } from './account-identity-graph.server';
import { leadQualificationEngine } from './lead-qualification-engine.server';
import { outreachComplianceEngine } from './outreach-compliance-suppression.server';
import { crmOpportunityPipeline } from './crm-opportunity-pipeline.server';
import { productCapabilityTruth } from './product-capability-truth.server';
import { syntheticDemoCloud } from './synthetic-demo-cloud.server';
import { cpqDealDeskEngine } from './cpq-deal-desk-engine.server';
import { contractLifecycleManager } from './contract-lifecycle-signatures.server';
import { customerActivationBridge } from './customer-activation-bridge.server';
import { commercialPartnerNetwork } from './commercial-partner-network.server';

export * from './hotel-market-intelligence.server';
export * from './account-identity-graph.server';
export * from './lead-qualification-engine.server';
export * from './outreach-compliance-suppression.server';
export * from './crm-opportunity-pipeline.server';
export * from './product-capability-truth.server';
export * from './solution-engineering-fit.server';
export * from './synthetic-demo-cloud.server';
export * from './cpq-deal-desk-engine.server';
export * from './contract-lifecycle-signatures.server';
export * from './customer-activation-bridge.server';
export * from './commercial-partner-network.server';
export * from './revenue-operations-forecast.server';
export * from './sales-ai-governance.server';

export function resetAllCommercialServices(): void {
  hotelMarketRegistry.clear();
  accountIdentityGraph.clear();
  leadQualificationEngine.clear();
  outreachComplianceEngine.clear();
  crmOpportunityPipeline.clear();
  productCapabilityTruth.clear();
  syntheticDemoCloud.clear();
  cpqDealDeskEngine.clear();
  contractLifecycleManager.clear();
  customerActivationBridge.clear();
  commercialPartnerNetwork.clear();
}
