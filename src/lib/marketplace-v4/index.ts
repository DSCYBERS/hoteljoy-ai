/**
 * Phase 8 V4 — Global Hospitality Integration Platform
 * Central module exports and unified reset utility for all Phase 8 V4 domain services.
 */

export * from './developer-trust-platform.server';
export * from './policy-consent-engine.server';
export * from './oauth-hardened-server.server';
export * from './api-gateway-v4.server';
export * from './cloudevents-delivery-engine.server';
export * from './hardware-gateway-v4.server';
export * from './multi-ledger-billing.server';
export * from './ai-agent-sandbox.server';
export * from './global-operations-center.server';

import { developerTrustPlatform } from './developer-trust-platform.server';
import { policyConsentEngine } from './policy-consent-engine.server';
import { oauthHardenedServer } from './oauth-hardened-server.server';
import { apiGatewayV4 } from './api-gateway-v4.server';
import { cloudeventsEngine } from './cloudevents-delivery-engine.server';
import { hardwareGateway } from './hardware-gateway-v4.server';
import { multiLedgerBilling } from './multi-ledger-billing.server';
import { aiAgentSandbox } from './ai-agent-sandbox.server';
import { globalOperationsCenter } from './global-operations-center.server';

/**
 * Reset all in-memory domain stores for Phase 8 V4.
 * Useful before running test suites or during demo re-seeding.
 */
export function resetAllMarketplaceV4Services(): void {
  developerTrustPlatform.reset();
  policyConsentEngine.reset();
  oauthHardenedServer.reset();
  apiGatewayV4.reset();
  cloudeventsEngine.reset();
  hardwareGateway.reset();
  multiLedgerBilling.reset();
  aiAgentSandbox.reset();
  globalOperationsCenter.reset();
}
