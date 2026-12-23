/**
 * Phase 18: Hospitality App Marketplace & Developer Ecosystem Barrel
 */

import { developerPublisherRegistry } from './developer-publisher-registry.server';
import { appManifestEngine } from './app-manifest-engine.server';
import { compatibilityPolicyEngine } from './compatibility-policy-engine.server';
import { appInstallationSaga } from './app-installation-saga.server';
import { oauthPermissionsEngine } from './oauth-permissions-engine.server';
import { extensionRuntimeEngine } from './extension-runtime-engine.server';
import { webhookEventRouter } from './webhook-event-router.server';
import { appSecurityReviewGate } from './app-security-review-gate.server';
import { marketplaceCommerceEngine } from './marketplace-commerce-settlement.server';
import { appReliabilityGovernance } from './app-reliability-governance.server';
import { marketplaceAIAssistant } from './marketplace-ai-assistant.server';
import { referenceAppInsights } from './reference-app-insights.server';

export * from './developer-publisher-registry.server';
export * from './app-manifest-engine.server';
export * from './compatibility-policy-engine.server';
export * from './app-installation-saga.server';
export * from './oauth-permissions-engine.server';
export * from './extension-runtime-engine.server';
export * from './webhook-event-router.server';
export * from './app-security-review-gate.server';
export * from './marketplace-commerce-settlement.server';
export * from './app-reliability-governance.server';
export * from './marketplace-ai-assistant.server';
export * from './reference-app-insights.server';

export const marketplaceCommerceSettlement = marketplaceCommerceEngine;

/**
 * Resets state across all Phase 18 in-memory ecosystem services.
 * Essential for pristine test runs and clean teardowns.
 */
export function resetAllEcosystemServices(): void {
  developerPublisherRegistry.clear();
  appManifestEngine.clear();
  appInstallationSaga.clear();
  oauthPermissionsEngine.clear();
  extensionRuntimeEngine.clear();
  webhookEventRouter.clear();
  appSecurityReviewGate.clear();
  marketplaceCommerceEngine.clear();
  appReliabilityGovernance.clear();
  marketplaceAIAssistant.reset();
  referenceAppInsights.reset();
}
