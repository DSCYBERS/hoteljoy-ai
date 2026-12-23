// AI HOTEL OS — PHASE 12
// Typed Server Functions for Global Guest Experience Cloud, Contactless Check-In & AI Concierge

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  guestIdentityAuthService,
  preArrivalIdentityService,
  contactlessCheckinEngine,
  digitalKeyAdapterService,
  aiConciergeEngine,
  unifiedServiceOrchestrator,
  guestMessagingHub,
  guestPaymentsCheckoutService,
  loyaltyPreferencesEngine,
  experienceRecoveryAnalyticsService
} from './guest-experience';

// 1. Guest Identity & Invitation Claiming
export const claimReservationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { guestId: string; plaintextToken: string; clientIp: string; role?: any }) => input)
  .handler(async ({ data }) => {
    return guestIdentityAuthService.claimReservation(data);
  });

export const getGuestGrantsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { guestId: string }) => input)
  .handler(async ({ data }) => {
    return guestIdentityAuthService.getGrantsForGuest(data.guestId);
  });

// 2. Pre-Arrival & Identity Evidence
export const submitPrearrivalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    grantId: string;
    reservationId: string;
    estimatedArrivalTime: string;
    vehicleRegistration?: string;
    dietaryPreferences?: string;
    specialRequests?: string;
  }) => input)
  .handler(async ({ data }) => {
    return preArrivalIdentityService.submitPrearrival(data);
  });

export const uploadIdentityEvidenceFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    grantId: string;
    reservationId: string;
    documentType: any;
    rawDocumentNumber: string;
    fileMimeType: string;
    fileSizeBytes: number;
    checkoutDate: string;
  }) => input)
  .handler(async ({ data }) => {
    return preArrivalIdentityService.uploadIdentityEvidence(data);
  });

// 3. Contactless Check-In Eligibility & Execution
export const evaluateCheckinEligibilityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { context: any; asOfDate?: string }) => input)
  .handler(async ({ data }) => {
    return contactlessCheckinEngine.evaluateEligibility(data.context, data.asOfDate);
  });

export const executeCheckinFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { context: any; actor: { userId: string; role: string } }) => input)
  .handler(async ({ data }) => {
    return contactlessCheckinEngine.executeCheckin(data.context, data.actor);
  });

// 4. Digital Room Key
export const getDigitalKeyForStayFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string }) => input)
  .handler(async ({ data }) => {
    return digitalKeyAdapterService.getKeyForStay(data.reservationId);
  });

export const provisionDigitalKeyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    reservationId: string;
    guestId: string;
    roomNumber: string;
    lockVendor: any;
    isCheckedIn: boolean;
    checkInDate: string;
    checkOutDate: string;
  }) => input)
  .handler(async ({ data }) => {
    return digitalKeyAdapterService.provisionDigitalKey(data);
  });

// 5. AI Concierge
export const queryConciergeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    propertyId: string;
    guestId: string;
    reservationId: string;
    guestName: string;
    roomNumber?: string;
    query: string;
    language?: string;
  }) => input)
  .handler(async ({ data }) => {
    return aiConciergeEngine.queryConcierge(data);
  });

// 6. Service Catalog & Room Service
export const getServiceCatalogFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId: string; category?: any }) => input)
  .handler(async ({ data }) => {
    return unifiedServiceOrchestrator.getCatalog(data.propertyId, data.category);
  });

export const submitRoomServiceOrderFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    orderId: string;
    grantId: string;
    reservationId: string;
    roomNumber: string;
    items: Array<{ itemId: string; quantity: number }>;
  }) => input)
  .handler(async ({ data }) => {
    return unifiedServiceOrchestrator.submitRoomServiceOrder(data);
  });

export const submitGuestServiceRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    grantId: string;
    reservationId: string;
    roomNumber: string;
    category: any;
    title: string;
    description?: string;
    priority?: any;
    slaMinutes?: number;
  }) => input)
  .handler(async ({ data }) => {
    return unifiedServiceOrchestrator.submitServiceRequest(data);
  });

// 7. Messaging Hub
export const getConversationMessagesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { conversationId: string; requesterRole: 'GUEST' | 'STAFF' }) => input)
  .handler(async ({ data }) => {
    return guestMessagingHub.getMessages(data.conversationId, data.requesterRole);
  });

export const sendMessageFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    conversationId: string;
    senderType: any;
    senderId: string;
    content: string;
    isInternalNote?: boolean;
  }) => input)
  .handler(async ({ data }) => {
    return guestMessagingHub.sendMessage(data);
  });

// 8. Folio, Payments & Express Checkout
export const getFolioSummaryFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string }) => input)
  .handler(async ({ data }) => {
    return guestPaymentsCheckoutService.getFolioSummary(data.reservationId);
  });

export const executeExpressCheckoutFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string; guestId: string; pendingKitchenOrdersCount?: number }) => input)
  .handler(async ({ data }) => {
    return guestPaymentsCheckoutService.executeExpressCheckout(data);
  });

// 9. Loyalty & Preferences
export const getLoyaltyProfileFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { guestId: string }) => input)
  .handler(async ({ data }) => {
    return loyaltyPreferencesEngine.getLoyaltyProfile(data.guestId);
  });

export const getPreferencesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { guestId: string }) => input)
  .handler(async ({ data }) => {
    return loyaltyPreferencesEngine.getPreferences(data.guestId);
  });

export const updatePreferencesFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    guestId: string;
    preferredLanguage?: string;
    preferredChannel?: any;
    roomComfortPreferences?: any;
    consentMarketing?: boolean;
  }) => input)
  .handler(async ({ data }) => {
    return loyaltyPreferencesEngine.updatePreferences(data);
  });

// 10. Experience Recovery & Analytics
export const submitFeedbackFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: {
    grantId: string;
    reservationId: string;
    guestId: string;
    ratingScore: number;
    feedbackText: string;
    category?: any;
  }) => input)
  .handler(async ({ data }) => {
    return experienceRecoveryAnalyticsService.submitFeedback(data);
  });

export const getJourneyAnalyticsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { propertyId: string; period: string }) => input)
  .handler(async ({ data }) => {
    return experienceRecoveryAnalyticsService.calculateJourneyAnalytics(data.propertyId, data.period);
  });
