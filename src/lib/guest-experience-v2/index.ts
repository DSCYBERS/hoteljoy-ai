/**
 * Phase 12 V2: Unified Guest Experience Operating System
 * Domain Service Exports & Test State Management
 */

import { identityTrustGraph } from './identity-trust-graph.server';
import { journeyStateEngine } from './journey-state-engine.server';
import { predictiveArrivalReadiness } from './predictive-arrival-readiness.server';
import { serviceCommerceQuoteEngine } from './service-commerce-quote-engine.server';
import { aiConciergeNetwork } from './ai-concierge-network.server';
import { omnichannelRouterV2 } from './omnichannel-router.server';
import { expressCheckoutV2 } from './express-checkout-v2.server';
import { guestPrivacyVault } from './guest-privacy-vault.server';

export * from './identity-trust-graph.server';
export * from './journey-state-engine.server';
export * from './predictive-arrival-readiness.server';
export * from './service-commerce-quote-engine.server';
export * from './ai-concierge-network.server';
export * from './omnichannel-router.server';
export * from './express-checkout-v2.server';
export * from './guest-privacy-vault.server';

/**
 * Resets all Phase 12 V2 in-memory service instances for isolated test executions.
 */
export function resetAllGuestExperienceV2Services(): void {
  identityTrustGraph.reset();
  journeyStateEngine.reset();
  predictiveArrivalReadiness.reset();
  serviceCommerceQuoteEngine.reset();
  aiConciergeNetwork.reset();
  omnichannelRouterV2.reset();
  expressCheckoutV2.reset();
  guestPrivacyVault.reset();

  // Wire up key revocation listeners across services
  expressCheckoutV2.registerKeyRevocationListener((resId) => {
    // When express checkout completes, mark journey as CHECKED_OUT
    try {
      const journey = journeyStateEngine.getJourney(resId);
      if (journey) {
        journeyStateEngine.transitionStage(resId, 'CHECKED_OUT');
      }
    } catch {
      // ignore
    }
  });

  identityTrustGraph.registerKeyRevocationListener((resId, guestNodeId) => {
    // Invalidate keys for specific companion
  });
}
