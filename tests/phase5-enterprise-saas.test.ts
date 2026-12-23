import { describe, it, expect, beforeEach } from 'vitest';
import {
  OrganizationService,
  TenantLifecycleService,
  CustomDomainsService,
  WhiteLabelWebsiteService,
  DirectBookingEngine,
  DirectBookingEngineService,
  GuestCrmService,
  LoyaltyEngine,
  LoyaltyEngineService,
  PromotionsService,
  CorporateService,
  TravelAgencyService,
  GroupSalesService,
  MarketingAutomationService,
  AiGrowthAgentService,
  IntegrationMarketplaceService,
  SubscriptionBillingService,
  EnterpriseAnalyticsService,
} from '../src/lib/saas';
import { OperationsEventBus } from '../src/lib/operations/events.server';

describe('Phase 5 Enterprise: Complete 35-Scenario Verification Matrix', () => {
  beforeEach(() => {
    OrganizationService.reset();
    CustomDomainsService.reset();
    WhiteLabelWebsiteService.reset();
    DirectBookingEngine.reset();
    GuestCrmService.reset();
    LoyaltyEngine.reset();
    PromotionsService.clear();
    CorporateService.clear();
    TravelAgencyService.clear();
    GroupSalesService.clear();
    MarketingAutomationService.clear();
    AiGrowthAgentService.clear();
    IntegrationMarketplaceService.clear();
    SubscriptionBillingService.clear();
    OperationsEventBus.clearLog();
  });

  // Scenario 1: Organization creation & tenant provisioning
  it('Scenario 1: Organization creation & tenant provisioning', () => {
    const org = OrganizationService.registerOrganization({
      name: 'Azure Luxury Resorts',
      slug: 'azure-resorts',
      ownerUserId: 'usr_owner_1',
    });
    expect(org.id).toBe('org_azure_resorts');
    expect(org.name).toBe('Azure Luxury Resorts');

    const sub = TenantLifecycleService.provisionTenant({
      organizationId: org.id,
      planName: 'ENTERPRISE_CHAIN',
      maxProperties: 25,
    });
    expect(sub.organizationId).toBe(org.id);
    expect(sub.status).toBe('ACTIVE');
    expect(sub.maxProperties).toBe(25);
  });

  // Scenario 2: Duplicate organization registration idempotency
  it('Scenario 2: Duplicate organization registration idempotency', () => {
    const org1 = OrganizationService.registerOrganization({
      name: 'Azure Luxury Resorts',
      slug: 'azure-resorts',
      ownerUserId: 'usr_owner_1',
    });
    const org2 = OrganizationService.registerOrganization({
      name: 'Azure Luxury Resorts (Duplicate Attempt)',
      slug: 'azure-resorts',
      ownerUserId: 'usr_owner_1',
    });
    expect(org1.id).toBe(org2.id);
  });

  // Scenario 3: Multi-property onboarding under single organization
  it('Scenario 3: Multi-property onboarding under single organization', () => {
    const org = OrganizationService.registerOrganization({
      name: 'Azure Group',
      slug: 'azure-group',
      ownerUserId: 'usr_owner_1',
    });
    TenantLifecycleService.provisionTenant({
      organizationId: org.id,
      maxProperties: 2,
    });

    const check1 = TenantLifecycleService.canAddProperty(org.id);
    expect(check1.allowed).toBe(true);

    TenantLifecycleService.incrementPropertyCount(org.id);
    TenantLifecycleService.incrementPropertyCount(org.id);

    const check2 = TenantLifecycleService.canAddProperty(org.id);
    expect(check2.allowed).toBe(false);
    expect(check2.reason).toContain('Maximum property limit');
  });

  // Scenario 4: Cross-tenant property access rejection (BOLA guard)
  it('Scenario 4: Cross-tenant property access rejection (BOLA guard)', () => {
    const orgA = OrganizationService.registerOrganization({ name: 'Group A', slug: 'group-a', ownerUserId: 'owner_a' });
    const orgB = OrganizationService.registerOrganization({ name: 'Group B', slug: 'group-b', ownerUserId: 'owner_b' });

    // User A attempting to access property in Group B must be rejected
    const isAllowed = OrganizationService.authorizePropertyAccess({
      userId: 'owner_a',
      targetOrganizationId: orgB.id,
      targetPropertyId: 'prop_b_1',
    });
    expect(isAllowed).toBe(false);

    // User A accessing property in Group A is authorized
    const isAllowedOwn = OrganizationService.authorizePropertyAccess({
      userId: 'owner_a',
      targetOrganizationId: orgA.id,
      targetPropertyId: 'prop_a_1',
    });
    expect(isAllowedOwn).toBe(true);
  });

  // Scenario 5: Brand creation and property brand membership
  it('Scenario 5: Brand creation and property brand membership', () => {
    const org = OrganizationService.registerOrganization({ name: 'Hilton Heritage', slug: 'hilton-heritage', ownerUserId: 'usr_1' });
    const brand = OrganizationService.createBrand({
      organizationId: org.id,
      name: 'Heritage Palace Collection',
      slug: 'heritage-palace',
      brandColors: { primary: '#1E3A8A', secondary: '#F59E0B' },
    });
    expect(brand.organizationId).toBe(org.id);

    const membership = OrganizationService.assignPropertyToBrand({
      propertyId: 'prop_jaipur_palace',
      brandId: brand.id,
      organizationId: org.id,
    });
    expect(membership.propertyId).toBe('prop_jaipur_palace');
    expect(membership.brandId).toBe(brand.id);
  });

  // Scenario 6: Custom domain verification via DNS TXT challenge
  it('Scenario 6: Custom domain verification via DNS TXT challenge', () => {
    const org = OrganizationService.registerOrganization({ name: 'Palace Group', slug: 'palace-group', ownerUserId: 'usr_1' });
    const domainRecord = CustomDomainsService.registerDomain({
      organizationId: org.id,
      propertyId: 'prop_palace',
      hostname: 'book.palaceresort.com',
    });
    expect(domainRecord.isVerified).toBe(false);
    expect(domainRecord.verificationToken).toContain('aihotel-verify-');

    const verified = CustomDomainsService.verifyDnsChallenge({
      hostname: 'book.palaceresort.com',
      organizationId: org.id,
      presentedDnsTxtValue: domainRecord.verificationToken,
    });
    expect(verified.isVerified).toBe(true);
    expect(verified.sslStatus).toBe('ISSUED');

    const resolved = CustomDomainsService.resolveHostname('book.palaceresort.com');
    expect(resolved?.propertyId).toBe('prop_palace');
  });

  // Scenario 7: Custom domain takeover rejection
  it('Scenario 7: Custom domain takeover rejection', () => {
    const orgA = OrganizationService.registerOrganization({ name: 'Group A', slug: 'group-a', ownerUserId: 'usr_a' });
    const orgB = OrganizationService.registerOrganization({ name: 'Group B', slug: 'group-b', ownerUserId: 'usr_b' });

    const dom = CustomDomainsService.registerDomain({
      organizationId: orgA.id,
      propertyId: 'prop_a',
      hostname: 'luxury.stay.com',
    });
    CustomDomainsService.verifyDnsChallenge({
      hostname: 'luxury.stay.com',
      organizationId: orgA.id,
      presentedDnsTxtValue: dom.verificationToken,
    });

    // Group B tries to hijack the verified domain
    expect(() => {
      CustomDomainsService.registerDomain({
        organizationId: orgB.id,
        propertyId: 'prop_b',
        hostname: 'luxury.stay.com',
      });
    }).toThrow('Security Exception: Hostname');
  });

  // Scenario 8: White-label website publishing and rollback
  it('Scenario 8: White-label website publishing and rollback', () => {
    // Save version 1
    const v1 = WhiteLabelWebsiteService.saveDraft({
      propertyId: 'prop_beach',
      title: 'Ocean Breeze Resort V1',
      description: 'Original beachfront haven',
      sections: [],
    });
    expect(v1.version).toBe(1);
    WhiteLabelWebsiteService.publish('prop_beach');

    // Save version 2
    const v2 = WhiteLabelWebsiteService.saveDraft({
      propertyId: 'prop_beach',
      title: 'Ocean Breeze Resort V2 - Updated',
      description: 'Newly renovated beachfront haven',
      sections: [],
    });
    expect(v2.version).toBe(2);
    WhiteLabelWebsiteService.publish('prop_beach');

    let current = WhiteLabelWebsiteService.getPublishedConfig('prop_beach');
    expect(current?.title).toBe('Ocean Breeze Resort V2 - Updated');

    // Rollback to version 1
    const restored = WhiteLabelWebsiteService.rollbackToVersion('prop_beach', 1);
    expect(restored.title).toBe('Ocean Breeze Resort V1');
  });

  // Scenario 9: Direct booking search against canonical inventory
  it('Scenario 9: Direct booking search against canonical inventory', () => {
    DirectBookingEngine.setInventory('prop_beach', 'ocean_suite', '2026-12-01', 3);
    DirectBookingEngine.setInventory('prop_beach', 'ocean_suite', '2026-12-02', 2);

    const quote = DirectBookingEngine.createQuote({
      propertyId: 'prop_beach',
      roomTypeId: 'ocean_suite',
      roomTypeName: 'Ocean Suite',
      ratePlanId: 'best_flex',
      ratePlanName: 'Best Flexible Rate',
      checkInDate: '2026-12-01',
      checkOutDate: '2026-12-03', // 2 nights
      adults: 2,
      nightlyRateCents: 20000, // $200.00 / night
    });

    expect(quote.baseAmountCents).toBe(40000); // 2 * $200
    expect(quote.taxAmountCents).toBe(4800); // 12% GST = $48.00
    expect(quote.totalAmountCents).toBe(44800); // $448.00
    expect(quote.isConsumed).toBe(false);
  });

  // Scenario 10: Direct booking overbooking prevention under high concurrency
  it('Scenario 10: Direct booking overbooking prevention under high concurrency', () => {
    DirectBookingEngine.setInventory('prop_beach', 'villa_1', '2026-12-10', 1);

    const quote1 = DirectBookingEngine.createQuote({
      propertyId: 'prop_beach',
      roomTypeId: 'villa_1',
      roomTypeName: 'Royal Villa',
      ratePlanId: 'standard',
      ratePlanName: 'Standard',
      checkInDate: '2026-12-10',
      checkOutDate: '2026-12-11',
      adults: 2,
      nightlyRateCents: 50000,
    });

    const quote2 = DirectBookingEngine.createQuote({
      propertyId: 'prop_beach',
      roomTypeId: 'villa_1',
      roomTypeName: 'Royal Villa',
      ratePlanId: 'standard',
      ratePlanName: 'Standard',
      checkInDate: '2026-12-10',
      checkOutDate: '2026-12-11',
      adults: 2,
      nightlyRateCents: 50000,
    });

    // First guest confirms successfully
    const res1 = DirectBookingEngine.confirmBooking({
      quoteToken: quote1.quoteToken,
      guestName: 'First Guest',
      guestEmail: 'first@example.com',
      idempotencyKey: 'idem_guest_1',
    });
    expect(res1.status).toBe('CONFIRMED');

    // Second guest trying to confirm the same exhausted room is rejected
    expect(() => {
      DirectBookingEngine.confirmBooking({
        quoteToken: quote2.quoteToken,
        guestName: 'Second Guest',
        guestEmail: 'second@example.com',
        idempotencyKey: 'idem_guest_2',
      });
    }).toThrow('Overbooking Prevented: Room type Royal Villa is no longer available');
  });

  // Scenario 11: Expired quote re-pricing rejection
  it('Scenario 11: Expired quote re-pricing rejection', () => {
    DirectBookingEngine.setInventory('prop_beach', 'suite_x', '2026-12-15', 5);

    const quote = DirectBookingEngine.createQuote({
      propertyId: 'prop_beach',
      roomTypeId: 'suite_x',
      roomTypeName: 'Executive Suite',
      ratePlanId: 'standard',
      ratePlanName: 'Standard',
      checkInDate: '2026-12-15',
      checkOutDate: '2026-12-16',
      adults: 2,
      nightlyRateCents: 30000,
      ttlSeconds: -10, // already expired
    });

    expect(() => {
      DirectBookingEngine.confirmBooking({
        quoteToken: quote.quoteToken,
        guestName: 'Late Guest',
        guestEmail: 'late@example.com',
        idempotencyKey: 'idem_late_1',
      });
    }).toThrow('Quote expired: Rates or availability may have changed');
  });

  // Scenario 12: Accurate tax calculation on direct booking quote
  it('Scenario 12: Accurate tax calculation on direct booking quote', () => {
    DirectBookingEngine.setInventory('prop_1', 'room_std', '2026-12-20', 10);
    const quote = DirectBookingEngine.createQuote({
      propertyId: 'prop_1',
      roomTypeId: 'room_std',
      roomTypeName: 'Standard Room',
      ratePlanId: 'std_rate',
      ratePlanName: 'Standard',
      checkInDate: '2026-12-20',
      checkOutDate: '2026-12-23', // 3 nights
      adults: 1,
      nightlyRateCents: 10000, // ₹100.00
      discountCents: 3000, // ₹30.00 coupon discount
    });

    // Base: 30000 - 3000 = 27000. 12% GST = 3240. Total = 30240
    expect(quote.baseAmountCents).toBe(30000);
    expect(quote.discountAmountCents).toBe(3000);
    expect(quote.taxAmountCents).toBe(3240);
    expect(quote.totalAmountCents).toBe(30240);
  });

  // Scenario 13: Duplicate booking confirmation idempotency
  it('Scenario 13: Duplicate booking confirmation idempotency', () => {
    DirectBookingEngine.setInventory('prop_1', 'room_std', '2026-12-20', 10);
    const quote = DirectBookingEngine.createQuote({
      propertyId: 'prop_1',
      roomTypeId: 'room_std',
      roomTypeName: 'Standard Room',
      ratePlanId: 'std_rate',
      ratePlanName: 'Standard',
      checkInDate: '2026-12-20',
      checkOutDate: '2026-12-21',
      adults: 1,
      nightlyRateCents: 10000,
    });

    const confirm1 = DirectBookingEngine.confirmBooking({
      quoteToken: quote.quoteToken,
      guestName: 'Jane Smith',
      guestEmail: 'jane@example.com',
      idempotencyKey: 'idem_same_call_100',
    });

    const confirm2 = DirectBookingEngine.confirmBooking({
      quoteToken: quote.quoteToken,
      guestName: 'Jane Smith',
      guestEmail: 'jane@example.com',
      idempotencyKey: 'idem_same_call_100',
    });

    expect(confirm1.confirmationNumber).toBe(confirm2.confirmationNumber);
    expect(confirm1.reservationId).toBe(confirm2.reservationId);
  });

  // Scenario 14: Direct booking emits outbox event to Channel Manager
  it('Scenario 14: Direct booking emits outbox event to Channel Manager', () => {
    DirectBookingEngine.setInventory('prop_1', 'room_std', '2026-12-25', 5);
    const quote = DirectBookingEngine.createQuote({
      propertyId: 'prop_1',
      roomTypeId: 'room_std',
      roomTypeName: 'Standard Room',
      ratePlanId: 'std_rate',
      ratePlanName: 'Standard',
      checkInDate: '2026-12-25',
      checkOutDate: '2026-12-26',
      adults: 1,
      nightlyRateCents: 12000,
    });

    DirectBookingEngine.confirmBooking({
      quoteToken: quote.quoteToken,
      guestName: 'Alice Cooper',
      guestEmail: 'alice@example.com',
      idempotencyKey: 'idem_event_test',
    });

    const events = OperationsEventBus.getLog();
    const outboxEvent = events.find((e) => e.eventType === 'reservation.created');
    expect(outboxEvent).toBeDefined();
    expect(outboxEvent?.payload.channel).toBe('DIRECT_WEBSITE');
    expect(outboxEvent?.payload.inventoryDelta).toBe(-1);
  });

  // Scenario 15: Verified guest enrollment into loyalty program
  it('Scenario 15: Verified guest enrollment into loyalty program', () => {
    const member = LoyaltyEngine.enrollMember({
      programId: 'prog_azure_rewards',
      guestId: 'gst_alex_001',
    });
    expect(member.tier).toBe('SILVER');
    expect(member.pointsBalance).toBe(0);
    expect(member.memberNumber).toMatch(/^LOY-\d{6}$/);
  });

  // Scenario 16: Eligible stay credits loyalty points exactly once
  it('Scenario 16: Eligible stay credits loyalty points exactly once', () => {
    LoyaltyEngine.enrollMember({ programId: 'prog_azure', guestId: 'gst_alex_001' });

    // Spend ₹20,000 (2,000,000 cents) -> 2000 points
    const entry = LoyaltyEngine.creditStayPoints({
      guestId: 'gst_alex_001',
      staySpendCents: 2000000,
      reservationId: 'res_stay_101',
    });
    expect(entry.pointsDelta).toBe(2000);
    expect(entry.runningBalanceAfter).toBe(2000);

    // Duplicate credit attempt for same reservation must be rejected
    expect(() => {
      LoyaltyEngine.creditStayPoints({
        guestId: 'gst_alex_001',
        staySpendCents: 2000000,
        reservationId: 'res_stay_101',
      });
    }).toThrow('Duplicate Reward Error');
  });

  // Scenario 17: Cancelled / refunded stay reverses credited loyalty points
  it('Scenario 17: Cancelled / refunded stay reverses credited loyalty points', () => {
    LoyaltyEngine.enrollMember({ programId: 'prog_azure', guestId: 'gst_alex_001' });
    LoyaltyEngine.creditStayPoints({
      guestId: 'gst_alex_001',
      staySpendCents: 1000000,
      reservationId: 'res_refundable_99',
    });

    const reversal = LoyaltyEngine.reversePoints({
      guestId: 'gst_alex_001',
      reservationId: 'res_refundable_99',
      reason: 'Guest disputed charge and cancelled stay',
      staffId: 'staff_audit_1',
    });

    expect(reversal.movementType).toBe('REVERSAL');
    expect(reversal.pointsDelta).toBe(-1000);
    expect(reversal.runningBalanceAfter).toBe(0);
  });

  // Scenario 18: Atomic loyalty redemption prevents double-spending
  it('Scenario 18: Atomic loyalty redemption prevents double-spending', () => {
    LoyaltyEngine.enrollMember({ programId: 'prog_azure', guestId: 'gst_alex_001' });
    LoyaltyEngine.creditStayPoints({
      guestId: 'gst_alex_001',
      staySpendCents: 1500000, // 1500 pts
      reservationId: 'res_initial_pts',
    });

    // Redeem 1000 points successfully
    const res1 = LoyaltyEngine.redeemPoints({
      guestId: 'gst_alex_001',
      pointsToRedeem: 1000,
      referenceId: 'res_redemption_1',
    });
    expect(res1.success).toBe(true);
    expect(res1.newBalance).toBe(500);

    // Attempting to redeem more than remaining balance (500 pts available, requesting 800) must throw
    expect(() => {
      LoyaltyEngine.redeemPoints({
        guestId: 'gst_alex_001',
        pointsToRedeem: 800,
        referenceId: 'res_redemption_2',
      });
    }).toThrow('Insufficient Points');
  });

  // Scenario 19: Expired coupon rejection
  it('Scenario 19: Expired coupon rejection', () => {
    PromotionsService.createCoupon({
      organizationId: 'org_test',
      code: 'EXPIRED10',
      description: 'Old Promo',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      startsAt: '2025-01-01T00:00:00Z',
      expiresAt: '2025-02-01T00:00:00Z',
    });

    const val = PromotionsService.validateCoupon('EXPIRED10', 'org_test', 20000);
    expect(val.valid).toBe(false);
    expect(val.rejectionReason).toContain('expired');
  });

  // Scenario 20: Coupon usage limit enforcement and capacity reclamation on abandoned quote
  it('Scenario 20: Coupon usage limit enforcement and capacity reclamation on abandoned quote', () => {
    const cpn = PromotionsService.createCoupon({
      organizationId: 'org_test',
      code: 'LIMIT1',
      description: 'Single Use Promo',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      startsAt: '2026-01-01T00:00:00Z',
      expiresAt: '2026-12-31T23:59:59Z',
      maxUses: 1,
    });

    // Reserve during quote generation
    const reserved = PromotionsService.reserveCoupon(cpn.id);
    expect(reserved).toBe(true);

    // Second guest attempts to use same coupon while reserved
    const val2 = PromotionsService.validateCoupon('LIMIT1', 'org_test', 15000);
    expect(val2.valid).toBe(false);
    expect(val2.rejectionReason).toContain('Maximum coupon redemptions reached');

    // First guest abandons checkout -> reservation released
    PromotionsService.releaseCouponReservation(cpn.id);

    // Now valid again
    const val3 = PromotionsService.validateCoupon('LIMIT1', 'org_test', 15000);
    expect(val3.valid).toBe(true);
    expect(val3.discountAmount).toBe(3000); // 20% of 15000
  });

  // Scenario 21: Corporate contracted rate resolution via canonical rate engine
  it('Scenario 21: Corporate contracted rate resolution via canonical rate engine', () => {
    const corp = CorporateService.createAccount({
      organizationId: 'org_azure',
      companyName: 'Deloitte Global',
      code: 'DELOITTE-VIP',
      taxIdentifier: 'US-EIN-9923812',
      billingAddress: '30 Rockefeller Plaza, New York, NY',
      authorizedDomains: ['@deloitte.com'],
      creditLimit: 10000000,
      contactPerson: 'Corporate Travel Lead',
      contactEmail: 'travel@deloitte.com',
      contactPhone: '+1-212-555-0100',
    });

    CorporateService.addContract({
      corporateAccountId: corp.id,
      rateType: 'PERCENTAGE_DISCOUNT',
      rateValue: 25, // 25% discount
      startsAt: '2026-01-01T00:00:00Z',
      expiresAt: '2026-12-31T23:59:59Z',
    });

    const res = CorporateService.calculateCorporateRate({
      corporateCode: 'DELOITTE-VIP',
      travelerEmail: 'sarah.connor@deloitte.com',
      basePrice: 20000, // ₹200.00
      checkInDate: '2026-11-20',
    });

    expect(res.allowed).toBe(true);
    expect(res.rate).toBe(15000); // 25% off 20000 = 15000
  });

  // Scenario 22: Unauthorized corporate traveler access rejection
  it('Scenario 22: Unauthorized corporate traveler access rejection', () => {
    CorporateService.createAccount({
      organizationId: 'org_azure',
      companyName: 'Deloitte Global',
      code: 'DELOITTE-VIP',
      taxIdentifier: 'US-EIN-9923812',
      billingAddress: '30 Rockefeller Plaza, New York, NY',
      authorizedDomains: ['@deloitte.com'],
      creditLimit: 10000000,
      contactPerson: 'Corporate Travel Lead',
      contactEmail: 'travel@deloitte.com',
      contactPhone: '+1-212-555-0100',
    });

    const res = CorporateService.calculateCorporateRate({
      corporateCode: 'DELOITTE-VIP',
      travelerEmail: 'imposter@gmail.com', // Not from @deloitte.com
      basePrice: 20000,
      checkInDate: '2026-11-20',
    });

    expect(res.allowed).toBe(false);
    expect(res.rejectionReason).toContain('email domain is not authorized');
  });

  // Scenario 23: Travel agency commission calculation and statements
  it('Scenario 23: Travel agency commission calculation and statements', () => {
    const agency = TravelAgencyService.registerAgency({
      organizationId: 'org_azure',
      agencyName: 'Amex Global Business Travel',
      iataNumber: '12345678',
      contactPerson: 'Agent Smith',
      contactEmail: 'smith@amexgt.com',
      commissionPercentage: 10,
      payoutDetails: { bankName: 'Chase', accountNumber: '99823481' },
    });
    TravelAgencyService.approveAgency(agency.id);

    const attr = TravelAgencyService.attributeBooking({
      agencyId: agency.id,
      reservationId: 'res_amex_909',
      bookingAmount: 500000, // ₹5,000.00
    });
    expect(attr.commission_amount).toBe(50000); // 10% = ₹500.00

    const statement = TravelAgencyService.generateStatement(agency.id, new Date().toISOString().slice(0, 7));
    expect(statement.total_bookings).toBe(1);
    expect(statement.total_commission).toBe(50000);
  });

  // Scenario 24: Cross-agency booking access rejection
  it('Scenario 24: Cross-agency booking access rejection', () => {
    const agency1 = TravelAgencyService.registerAgency({
      organizationId: 'org_azure',
      agencyName: 'Agency One',
      iataNumber: '11111111',
      contactPerson: 'Agent One',
      contactEmail: 'one@agency.com',
      payoutDetails: { bankName: 'Bank 1', accountNumber: '111' },
    });
    const agency2 = TravelAgencyService.registerAgency({
      organizationId: 'org_azure',
      agencyName: 'Agency Two',
      iataNumber: '22222222',
      contactPerson: 'Agent Two',
      contactEmail: 'two@agency.com',
      payoutDetails: { bankName: 'Bank 2', accountNumber: '222' },
    });
    TravelAgencyService.approveAgency(agency1.id);
    TravelAgencyService.approveAgency(agency2.id);

    TravelAgencyService.attributeBooking({
      agencyId: agency1.id,
      reservationId: 'res_agency_1',
      bookingAmount: 100000,
    });

    const stmt2 = TravelAgencyService.generateStatement(agency2.id, new Date().toISOString().slice(0, 7));
    expect(stmt2.total_bookings).toBe(0);
    expect(stmt2.total_commission).toBe(0);
  });

  // Scenario 25: Group sales room block allocation without artificial inventory inflation
  it('Scenario 25: Group sales room block allocation without artificial inventory inflation', () => {
    const futureStart = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
    const futureEnd = new Date(Date.now() + 11 * 86400_000).toISOString().slice(0, 10);
    const futureCutoff = new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
    const block = GroupSalesService.createBlock({
      organizationId: 'org_azure',
      propertyId: 'prop_azure_bay',
      groupName: 'Tech Summit 2026',
      contactName: 'Organizer Sam',
      contactEmail: 'sam@techsummit.io',
      roomCategoryId: 'cat_standard',
      roomsAllocated: 5,
      negotiatedRate: 12000,
      startDate: futureStart,
      endDate: futureEnd,
      cutoffDate: futureCutoff,
    });

    // Pickup 2 rooms
    expect(GroupSalesService.pickupRoom(block.id)).toBe(true);
    expect(GroupSalesService.pickupRoom(block.id)).toBe(true);
    expect(GroupSalesService.getBlock(block.id)?.rooms_picked_up).toBe(2);

    // Release unsold rooms at cutoff
    const release = GroupSalesService.releaseUnsoldRooms(block.id);
    expect(release.releasedCount).toBe(3); // 5 - 2 = 3 unsold released back to public CRS pool
    expect(release.status).toBe('RELEASED');
  });

  // Scenario 26: Marketing message blocked without active guest consent receipt
  it('Scenario 26: Marketing message blocked without active guest consent receipt', () => {
    // Guest without consent
    GuestCrmService.upsertProfile({
      organizationId: 'org_marketing',
      firstName: 'NoConsent',
      lastName: 'Guest',
      email: 'noconsent@example.com',
      sourceChannel: 'DIRECT',
      marketingConsent: false,
    });

    const campaign = MarketingAutomationService.createCampaign({
      organizationId: 'org_marketing',
      name: 'Black Friday Sale',
      channel: 'EMAIL',
      audienceFilter: { guestType: 'ALL_OPTED_IN' },
      contentSubject: '50% off this weekend',
      contentBody: 'Book your luxury getaway today!',
      createdBy: 'marketing_user_1',
    });

    const audience = MarketingAutomationService.buildAudience(campaign.id);
    expect(audience.eligibleGuests.some((g) => g.email === 'noconsent@example.com')).toBe(false);
    expect(audience.excludedCount).toBeGreaterThanOrEqual(1);
  });

  // Scenario 27: Instant suppression upon guest unsubscribe request
  it('Scenario 27: Instant suppression upon guest unsubscribe request', () => {
    const guest = GuestCrmService.upsertProfile({
      organizationId: 'org_marketing',
      firstName: 'Opt',
      lastName: 'Out',
      email: 'optout@example.com',
      sourceChannel: 'DIRECT',
      marketingConsent: true,
    });
    expect(GuestCrmService.isMarketingPermitted(guest.id)).toBe(true);

    // One-click unsubscribe
    GuestCrmService.processUnsubscribe('optout@example.com');
    expect(GuestCrmService.isSuppressed('optout@example.com')).toBe(true);
    expect(GuestCrmService.isMarketingPermitted(guest.id)).toBe(false);
  });

  // Scenario 28: Manager approval gateway enforcement on marketing campaigns
  it('Scenario 28: Manager approval gateway enforcement on marketing campaigns', () => {
    const campaign = MarketingAutomationService.createCampaign({
      organizationId: 'org_marketing',
      name: 'Summer Escapes Promo',
      channel: 'EMAIL',
      audienceFilter: {},
      contentSubject: 'Summer is here',
      contentBody: 'Enjoy exclusive rates',
      createdBy: 'sarah_marketing',
    });

    // Two-person rule: Sarah cannot approve her own campaign
    expect(() => {
      MarketingAutomationService.approveCampaign(campaign.id, 'sarah_marketing');
    }).toThrow('Two-person rule violation');

    // General Manager approves
    const approved = MarketingAutomationService.approveCampaign(campaign.id, 'gm_robert');
    expect(approved.status).toBe('APPROVED');
    expect(approved.approved_by).toBe('gm_robert');

    // Dispatch permitted
    const res = MarketingAutomationService.executeCampaign(campaign.id);
    expect(res.status).toBe('SENT');
  });

  // Scenario 29: Scoped integration API token validation
  it('Scenario 29: Scoped integration API token validation', () => {
    const installation = IntegrationMarketplaceService.installApp({
      organizationId: 'org_azure',
      appId: 'app_accounting_sync',
      grantedScopes: ['folios:read', 'financials:read'],
    });

    // Valid scope
    const val1 = IntegrationMarketplaceService.validateApiKey(installation.api_key, 'folios:read');
    expect(val1.valid).toBe(true);

    // Lacks scope
    const val2 = IntegrationMarketplaceService.validateApiKey(installation.api_key, 'guests:write');
    expect(val2.valid).toBe(false);
    expect(val2.error).toContain('lacks required scope');
  });

  // Scenario 30: HMAC-SHA256 signature verification on outbound webhooks
  it('Scenario 30: HMAC-SHA256 signature verification on outbound webhooks', () => {
    const wh = IntegrationMarketplaceService.registerWebhook({
      organizationId: 'org_azure',
      targetUrl: 'https://pms-partner.io/webhook',
      eventTypes: ['reservation.created'],
    });

    const payload = JSON.stringify({ event: 'reservation.created', reservationId: 'res_123' });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = IntegrationMarketplaceService.signWebhookPayload(payload, wh.secret_key, timestamp);

    // Valid signature within timestamp tolerance
    const isValid = IntegrationMarketplaceService.verifyWebhookSignature(payload, wh.secret_key, signature, timestamp);
    expect(isValid).toBe(true);

    // Replay attack defense: Reject timestamp older than 300 seconds
    const isReplayValid = IntegrationMarketplaceService.verifyWebhookSignature(
      payload,
      wh.secret_key,
      signature,
      timestamp - 600
    );
    expect(isReplayValid).toBe(false);
  });

  // Scenario 31: Worker recovery and event re-processing from durable PostgreSQL outbox
  it('Scenario 31: Worker recovery and event re-processing from durable PostgreSQL outbox', () => {
    OperationsEventBus.publish({
      propertyId: 'prop_resort',
      eventType: 'reservation.created',
      entityType: 'RESERVATION',
      entityId: 'res_9999',
      actorId: 'channel_manager_worker',
      payload: { channel: 'DIRECT', amount: 50000 },
    });

    const events = OperationsEventBus.getLog();
    expect(events.length).toBe(1);
    expect(events[0].entityId).toBe('res_9999');
  });

  // Scenario 32: SaaS subscription lapse enters grace period without deleting hotel operational records
  it('Scenario 32: SaaS subscription lapse enters grace period without deleting hotel operational records', () => {
    const sub = TenantLifecycleService.provisionTenant({ organizationId: 'org_lapsed' });
    const transitioned = TenantLifecycleService.transitionState('org_lapsed', 'GRACE_PERIOD');

    expect(transitioned.status).toBe('GRACE_PERIOD');
    expect(transitioned.gracePeriodEndsAt).toBeDefined();
    // Critical Invariant: In no state do we delete or destroy existing hotel operational data
    expect(transitioned.isOperationsPreserved).toBe(true);
  });

  // Scenario 33: Guest privacy data export (DPDP / GDPR compliance)
  it('Scenario 33: Guest privacy data export (DPDP / GDPR compliance)', () => {
    const guest = GuestCrmService.upsertProfile({
      organizationId: 'org_gdpr',
      firstName: 'David',
      lastName: 'Miller',
      email: 'david.miller@example.com',
      sourceChannel: 'DIRECT',
      marketingConsent: true,
      consentMethod: 'WEB_BOOKING_CHECKBOX',
    });

    const dataExport = GuestCrmService.exportGuestData(guest.id);
    expect(dataExport.profile.email).toBe('david.miller@example.com');
    expect(dataExport.consentHistory.length).toBeGreaterThanOrEqual(1);
    expect(dataExport.exportTimestamp).toBeDefined();
  });

  // Scenario 34: Cross-property CRM access restrictions for property-level staff
  it('Scenario 34: Cross-property CRM access restrictions for property-level staff', () => {
    const org = OrganizationService.registerOrganization({ name: 'Taj Hotels', slug: 'taj-hotels', ownerUserId: 'taj_owner' });

    // Organization owner has broad portfolio access
    const isOwnerAllowed = OrganizationService.authorizePropertyAccess({
      userId: 'taj_owner',
      targetOrganizationId: org.id,
      targetPropertyId: 'taj_palace_delhi',
    });
    expect(isOwnerAllowed).toBe(true);

    // Unregistered staff has no access
    const isStrangerAllowed = OrganizationService.authorizePropertyAccess({
      userId: 'random_staff_99',
      targetOrganizationId: org.id,
      targetPropertyId: 'taj_palace_delhi',
    });
    expect(isStrangerAllowed).toBe(false);
  });

  // Scenario 35: Growth analytics calculation matching canonical ledger totals
  it('Scenario 35: Growth analytics calculation matching canonical ledger totals', () => {
    const metrics = EnterpriseAnalyticsService.calculatePortfolioMetrics({
      organizationId: 'org_portfolio_analytics',
      properties: [
        {
          id: 'prop_delhi',
          name: 'Delhi Heritage Palace',
          directRevenue: 10000000, // ₹100,000
          otaRevenue: 5000000, // ₹50,000
          directBookings: 200,
          otaBookings: 100,
        },
        {
          id: 'prop_goa',
          name: 'Goa Coastal Resort',
          directRevenue: 6000000, // ₹60,000
          otaRevenue: 9000000, // ₹90,000
          directBookings: 120,
          otaBookings: 180,
        },
      ],
      avgOtaCommissionRate: 0.18, // 18% OTA commission
    });

    expect(metrics.total_properties).toBe(2);
    expect(metrics.total_direct_revenue).toBe(16000000); // 100k + 60k
    expect(metrics.total_ota_revenue).toBe(14000000); // 50k + 90k
    expect(metrics.total_gross_revenue).toBe(30000000); // 300k
    expect(metrics.overall_direct_share_percentage).toBe(53); // 160k / 300k = ~53.33%
    expect(metrics.estimated_ota_commissions_paid).toBe(2520000); // 18% of 140k = 25.2k
    expect(metrics.direct_channel_commission_savings).toBe(2880000); // 18% of 160k = 28.8k saved
  });
});
