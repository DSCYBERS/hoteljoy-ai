// AI HOTEL OS — PHASE 12 V2 ULTIMATE
// Typed Server Functions for Global Guest Super App, AI Concierge Network & Zero-Trust Guest OS

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  identityTrustGraph,
  journeyStateEngine,
  predictiveArrivalReadiness,
  serviceCommerceQuoteEngine,
  aiConciergeNetwork,
  omnichannelRouterV2,
  expressCheckoutV2,
  guestPrivacyVault,
} from './guest-experience-v2';

// 1. Identity Trust Graph & Booking Claiming
export const claimReservationV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      clientFingerprint: string;
      confirmationCode: string;
      lastName: string;
      guestNodeId: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return identityTrustGraph.claimReservation(data);
  });

export const redeemInvitationTokenV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { token: string; guestNodeId: string }) => input)
  .handler(async ({ data }) => {
    return identityTrustGraph.redeemInvitationToken(data);
  });

export const delegateCompanionAccessV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      granterNodeId: string;
      companionNodeId: string;
      role?: any;
      scopes: any[];
      maxSpendAllowanceCents?: number;
    }) => input
  )
  .handler(async ({ data }) => {
    return identityTrustGraph.delegateCompanionAccess(data);
  });

export const revokeGrantV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { grantId: string; revokedByNodeId: string; reason?: string }) => input)
  .handler(async ({ data }) => {
    return identityTrustGraph.revokeGrant(data);
  });

// 2. Journey State Engine
export const getGuestJourneyV2Fn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string }) => input)
  .handler(async ({ data }) => {
    return journeyStateEngine.getJourney(data.reservationId);
  });

export const resolveJourneyBlockerV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string; blockerCode: string }) => input)
  .handler(async ({ data }) => {
    return journeyStateEngine.resolveBlocker(data.reservationId, data.blockerCode);
  });

export const reconcileJourneyStageV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      reservationId: string;
      newStage: any;
      meta?: { roomNumber?: string; blocker?: any };
    }) => input
  )
  .handler(async ({ data }) => {
    return journeyStateEngine.transitionStage(data.reservationId, data.newStage, data.meta);
  });

// 3. Predictive Arrival Readiness
export const evaluateArrivalReadinessV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      roomNumber: string;
      roomType: string;
      guestEtaMinutesFromNow: number;
      housekeepingMinutesRemaining: number;
      housekeepingStatus: 'DIRTY' | 'IN_PROGRESS' | 'INSPECTED';
      iotClimatePreconditioned?: boolean;
      isVipGuest?: boolean;
    }) => input
  )
  .handler(async ({ data }) => {
    return predictiveArrivalReadiness.evaluateArrivalReadiness(data);
  });

export const applyArrivalMitigationV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      reservationId: string;
      action: 'REASSIGN_CLEAN_ROOM' | 'DISPATCH_PRIORITY_CLEANING' | 'OFFER_LOUNGE_VOUCHER';
      reassignedRoomNumber?: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return predictiveArrivalReadiness.applyMitigation(
      data.reservationId,
      data.action,
      data.reassignedRoomNumber
    );
  });

// 4. Service Commerce & Multi-Department Workflows
export const createServiceQuoteV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      requestedByNodeId: string;
      serviceType: any;
      items: any[];
      taxRatePercent?: number;
      validityMinutes?: number;
    }) => input
  )
  .handler(async ({ data }) => {
    return serviceCommerceQuoteEngine.createServiceQuote(data);
  });

export const confirmServiceQuoteV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      quoteId: string;
      confirmedByNodeId: string;
      maxSpendAllowanceCents?: number;
    }) => input
  )
  .handler(async ({ data }) => {
    return serviceCommerceQuoteEngine.confirmServiceQuote(data);
  });

export const createMultiDepartmentWorkflowV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      quoteId?: string;
      title: string;
      steps: any[];
    }) => input
  )
  .handler(async ({ data }) => {
    return serviceCommerceQuoteEngine.createMultiDepartmentWorkflow(data);
  });

export const advanceWorkflowStepV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      workflowId: string;
      stepNumber: number;
      assignedStaffId?: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return serviceCommerceQuoteEngine.advanceWorkflowStep(
      data.workflowId,
      data.stepNumber,
      data.assignedStaffId
    );
  });

// 5. AI Concierge Multi-Agent Network
export const handleConciergeMessageV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { sessionId: string; message: string }) => input)
  .handler(async ({ data }) => {
    return aiConciergeNetwork.handleMessage(data);
  });

export const confirmConciergeActionV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { confirmationId: string }) => input)
  .handler(async ({ data }) => {
    return aiConciergeNetwork.confirmAction(data.confirmationId);
  });

// 6. Omnichannel Messaging
export const dispatchOutboundMessageV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      guestNodeId?: string;
      channel: any;
      body: string;
      templateId?: string;
      templateParams?: Record<string, string>;
      isInternalStaffNote?: boolean;
      simulateCarrierFail?: boolean;
    }) => input
  )
  .handler(async ({ data }) => {
    return omnichannelRouterV2.dispatchOutboundMessage(data);
  });

export const recordInboundMessageV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      guestNodeId?: string;
      channel: any;
      body: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return omnichannelRouterV2.recordInboundMessage(data);
  });

export const listGuestMessagesV2Fn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string }) => input)
  .handler(async ({ data }) => {
    return omnichannelRouterV2.listGuestVisibleMessages(data.reservationId);
  });

// 7. Express Checkout 2.0
export const performCheckoutPrecheckV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { reservationId: string; hasDamageFlag?: boolean }) => input)
  .handler(async ({ data }) => {
    return expressCheckoutV2.performPrecheck(data);
  });

export const executeExpressCheckoutV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      reservationId: string;
      guestName: string;
      roomNumber: string;
      simulateGatewayTimeout?: boolean;
    }) => input
  )
  .handler(async ({ data }) => {
    return expressCheckoutV2.executeExpressCheckout(data);
  });

// 8. Guest Privacy Vault
export const updateGuestConsentsV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      guestNodeId: string;
      actorId: string;
      consents: { marketing?: boolean; analytics?: boolean; thirdParty?: boolean };
    }) => input
  )
  .handler(async ({ data }) => {
    return guestPrivacyVault.updateConsents(data);
  });

export const processErasureRequestV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      guestNodeId: string;
      isInHouse: boolean;
      hasOutstandingBalance: boolean;
      actorId: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return guestPrivacyVault.processErasureRequest(data);
  });
