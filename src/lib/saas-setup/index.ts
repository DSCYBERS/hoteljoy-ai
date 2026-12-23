/**
 * AI Hotel OS — SaaS Production & One-Click Setup Core
 * 
 * Barrel export, lifecycle resets, and end-to-end synthetic hotel setup pilot.
 */

export * from './saas-control-plane.server';
export * from './tenant-hierarchy.server';
export * from './hotel-onboarding-wizard.server';
export * from './banking-and-payments.server';
export * from './self-service-ota-adapter.server';
export * from './white-label-branding.server';
export * from './custom-domain-manager.server';
export * from './saas-plugin-installer.server';
export * from './readiness-and-activation.server';

import { saasControlPlane } from './saas-control-plane.server';
import { tenantHierarchy } from './tenant-hierarchy.server';
import { hotelOnboardingWizard } from './hotel-onboarding-wizard.server';
import { bankingAndPayments } from './banking-and-payments.server';
import { selfServiceOtaAdapter } from './self-service-ota-adapter.server';
import { whiteLabelBranding } from './white-label-branding.server';
import { customDomainManager } from './custom-domain-manager.server';
import { saasPluginInstaller } from './saas-plugin-installer.server';
import { readinessAndActivation } from './readiness-and-activation.server';

export function resetAllSaaSSetupServices(): void {
  saasControlPlane.reset();
  tenantHierarchy.reset();
  hotelOnboardingWizard.reset();
  bankingAndPayments.reset();
  selfServiceOtaAdapter.reset();
  whiteLabelBranding.reset();
  customDomainManager.reset();
  saasPluginInstaller.reset();
  readinessAndActivation.reset();
}

/**
 * End-to-end Synthetic Pilot: "The Palm Oasis Boutique Resort & Spa" (85 Rooms)
 * Proves 100% self-service configuration without code or .env modifications.
 */
export function setupSyntheticPalmOasisHotel() {
  resetAllSaaSSetupServices();

  const organizationId = 'org_palm_oasis_goa';
  const propertyId = 'prop_palm_oasis_001';

  // 1. SaaS Control Plane Provisioning
  const saasTenant = saasControlPlane.provisionTenant({
    organizationId,
    organizationName: 'Palm Oasis Hospitality Group',
    ownerEmail: 'aarav.sharma@palmoasisresort.com',
    tier: 'GROWTH_HOTEL',
  });

  // 2. Tenant Hierarchy
  tenantHierarchy.registerOrganization({
    organizationId,
    name: 'Palm Oasis Hospitality Group',
  });
  tenantHierarchy.attachPropertyToOrganization(organizationId, propertyId);

  // Assign Owner & GM roles
  tenantHierarchy.assignUserRole({
    userId: 'user_aarav_sharma',
    userEmail: 'aarav.sharma@palmoasisresort.com',
    role: 'HOTEL_ORGANIZATION_OWNER',
    scopeType: 'ORGANIZATION',
    scopeId: organizationId,
  });

  // 3. Initialize Onboarding Draft
  const draft = hotelOnboardingWizard.initializeDraft({
    organizationId,
    setupMode: 'GUIDED_SELF_SERVICE',
  });

  // 4. Step 2: Business & Legal Entity
  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'BUSINESS_IDENTITY',
    payload: {
      legalName: 'Palm Oasis Hospitality Private Limited',
      entityType: 'PRIVATE_LIMITED',
      taxId: '30AAACP9821K1ZM', // Goa GSTIN
      taxType: 'GST',
      authorizedSignatory: 'Aarav Sharma',
      registeredAddress: { city: 'Panaji', state: 'Goa', country: 'India', pin: '403001' },
    },
    markCompleted: true,
  });

  // 5. Step 3: Property Profile
  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'PROPERTY_PROFILE',
    payload: {
      propertyName: 'The Palm Oasis Boutique Resort & Spa',
      address: 'Morjim Beach Road, North Goa, 403512, India',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      checkInTime: '14:00',
      checkOutTime: '11:00',
    },
    markCompleted: true,
  });

  // 6. Step 4: Room Inventory Bulk Setup (85 Rooms)
  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'ROOM_INVENTORY',
    payload: {
      totalRooms: 85,
      roomCategories: [
        { code: 'DLX_SEA', name: 'Deluxe Sea View', count: 45, maxGuests: 2, basePriceInr: 12500 },
        { code: 'POOL_VILLA', name: 'Private Pool Villa', count: 25, maxGuests: 4, basePriceInr: 22000 },
        { code: 'HERITAGE_STE', name: 'Portuguese Heritage Suite', count: 15, maxGuests: 3, basePriceInr: 18500 },
      ],
    },
    markCompleted: true,
  });

  // 7. Step 5: Rates & Taxes
  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'RATES_AND_TAXES',
    payload: {
      gstBracketPct: 12,
      mealPlans: ['EP_ROOM_ONLY', 'CP_BREAKFAST_INCLUDED'],
      cancellationPolicy: 'FREE_CANCELLATION_48H',
    },
    markCompleted: true,
  });

  // 8. Step 6: Staff Access Management
  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'STAFF_ACCESS',
    payload: {
      invitedStaffCount: 4,
      roles: ['HOTEL_GENERAL_MANAGER', 'FRONT_DESK', 'HOUSEKEEPING_MANAGER', 'FINANCE_MANAGER'],
    },
    markCompleted: true,
  });

  // 9. Step 7: Flow B Settlement Banking (Strictly Separated)
  const bankProfile = bankingAndPayments.registerSettlementBankAccount({
    propertyId,
    legalEntityName: 'Palm Oasis Hospitality Private Limited',
    bankName: 'HDFC Bank Ltd',
    accountHolderName: 'Palm Oasis Hospitality Private Limited',
    accountNumber: '50200088129841',
    routingCode: 'HDFC0000240',
    currency: 'INR',
  });

  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'BANK_SETTLEMENT',
    payload: {
      bankProfileId: bankProfile.profileId,
      maskedAccount: bankProfile.maskedAccountNumber,
      ifsc: bankProfile.routingCode,
    },
    markCompleted: true,
  });

  // 10. Step 8: Payment Gateway Onboarding (Flow B)
  const paymentBinding = bankingAndPayments.connectGuestPaymentGateway({
    propertyId,
    provider: 'RAZORPAY',
    merchantId: 'rzp_live_palmoasis_88291',
    settlementAccountProfileId: bankProfile.profileId,
    mode: 'SANDBOX',
  });

  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'PAYMENT_GATEWAY',
    payload: {
      gatewayBindingId: paymentBinding.bindingId,
      provider: 'RAZORPAY',
      mode: 'SANDBOX',
    },
    markCompleted: true,
  });

  // 11. Step 9: First-Party OTA Channel Setup (Booking.com)
  const otaConn = selfServiceOtaAdapter.initializeConnection({
    propertyId,
    channel: 'BOOKING_COM',
    otaHotelId: 'bcom_prop_991823',
  });

  selfServiceOtaAdapter.saveMappings(otaConn.connectionId, [
    { localRoomTypeId: 'DLX_SEA', otaRoomTypeId: 'BCOM_ROOM_101', localRatePlanId: 'BFR', otaRatePlanId: 'BCOM_RATE_BFR', isMapped: true },
    { localRoomTypeId: 'POOL_VILLA', otaRoomTypeId: 'BCOM_ROOM_201', localRatePlanId: 'BFR', otaRatePlanId: 'BCOM_RATE_BFR', isMapped: true },
    { localRoomTypeId: 'HERITAGE_STE', otaRoomTypeId: 'BCOM_ROOM_301', localRatePlanId: 'BFR', otaRatePlanId: 'BCOM_RATE_BFR', isMapped: true },
  ]);

  selfServiceOtaAdapter.executeConnectionTest(otaConn.connectionId);
  const liveOta = selfServiceOtaAdapter.authorizeLiveCutover(otaConn.connectionId, 'HOTEL_ORGANIZATION_OWNER');

  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'OTA_CHANNELS',
    payload: {
      channel: 'BOOKING_COM',
      state: liveOta.state,
      mappedRooms: liveOta.mappedRoomCount,
    },
    markCompleted: true,
  });

  // 12. Step 10: Plugin Marketplace Installations
  const whatsappPlugin = saasPluginInstaller.installPlugin({
    organizationId,
    propertyId,
    pluginId: 'plugin_whatsapp_guest_comms',
    secrets: {
      WHATSAPP_API_TOKEN: 'wa_token_prod_99182',
      PHONE_NUMBER_ID: 'wa_phone_919822001122',
    },
    consentGranted: true,
  });

  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'PLUGIN_MARKETPLACE',
    payload: {
      installedPluginsCount: 1,
      activePlugins: ['plugin_whatsapp_guest_comms'],
    },
    markCompleted: true,
  });

  // 13. Step 11: Branding & Custom Domain
  const brand = whiteLabelBranding.configureHotelBranding({
    propertyId,
    brandDisplayName: 'The Palm Oasis Resort',
    primaryColor: '#064E3B', // Emerald Pine
    accentColor: '#D97706', // Warm Amber
    customSupportEmail: 'concierge@palmoasisresort.com',
  });

  const customDomain = customDomainManager.registerCustomDomain({
    organizationId,
    propertyId,
    hostname: 'stay.palmoasisresort.com',
  });
  const verifiedDomain = customDomainManager.verifyDnsRecord(customDomain.domainId, true);

  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'BRANDING_AND_DOMAIN',
    payload: {
      brandDisplayName: brand.brandDisplayName,
      verifiedDomain: verifiedDomain.domain,
      sslStatus: verifiedDomain.sslStatus,
    },
    markCompleted: true,
  });

  // 14. Step 12: Readiness Audit & Activation Decision
  const activationAudit = readinessAndActivation.evaluateReadiness({
    propertyId,
    hasLegalIdentity: true,
    hasPropertyProfile: true,
    totalRoomsCount: 85,
    hasRatePlanAndTaxes: true,
    hasStaffLeadership: true,
    hasBankSettlement: true,
    hasPaymentGatewayOrPayAtProperty: true,
    isPmsConfigured: true,
    hasVerifiedCommunications: true,
    hasOtaChannelReady: true,
  });

  hotelOnboardingWizard.saveStepProgress({
    draftId: draft.draftId,
    step: 'READINESS_AND_ACTIVATION',
    payload: {
      overallDecision: activationAudit.overallDecision,
      readinessScorePct: activationAudit.readinessScorePct,
    },
    markCompleted: true,
  });

  // 15. Flow B Guest Payment Demonstration (Zero SaaS Bank Touch)
  const guestPayment = bankingAndPayments.processGuestPayment({
    propertyId,
    reservationId: 'res_palm_oasis_guest_001',
    amount: 22000,
    currency: 'INR',
  });

  return {
    organizationId,
    propertyId,
    saasTenant,
    draft,
    bankProfile,
    paymentBinding,
    liveOta,
    whatsappPlugin,
    brand,
    verifiedDomain,
    activationAudit,
    guestPayment,
  };
}
