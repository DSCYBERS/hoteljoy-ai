/**
 * Phase 12: Global Guest Experience Cloud
 * Unified Module Exports & Lifecycle Reset
 */

export * from './guest-identity-auth.server';
export * from './pre-arrival-identity.server';
export * from './contactless-checkin-engine.server';
export * from './digital-key-adapter.server';
export * from './ai-concierge-engine.server';
export * from './unified-service-orchestrator.server';
export * from './guest-messaging-hub.server';
export * from './guest-payments-checkout.server';
export * from './loyalty-preferences-engine.server';
export * from './experience-recovery-analytics.server';

import { guestIdentityAuthService } from './guest-identity-auth.server';
import { preArrivalIdentityService } from './pre-arrival-identity.server';
import { contactlessCheckinEngine } from './contactless-checkin-engine.server';
import { digitalKeyAdapterService } from './digital-key-adapter.server';
import { aiConciergeEngine } from './ai-concierge-engine.server';
import { unifiedServiceOrchestrator } from './unified-service-orchestrator.server';
import { guestMessagingHub } from './guest-messaging-hub.server';
import { guestPaymentsCheckoutService } from './guest-payments-checkout.server';
import { loyaltyPreferencesEngine } from './loyalty-preferences-engine.server';
import { experienceRecoveryAnalyticsService } from './experience-recovery-analytics.server';

export function resetAllGuestExperienceServices(): void {
  guestIdentityAuthService.reset();
  preArrivalIdentityService.reset();
  contactlessCheckinEngine.reset();
  digitalKeyAdapterService.reset();
  aiConciergeEngine.reset();
  unifiedServiceOrchestrator.reset();
  guestMessagingHub.reset();
  guestPaymentsCheckoutService.reset();
  loyaltyPreferencesEngine.reset();
  experienceRecoveryAnalyticsService.reset();
}
