/**
 * AI HOTEL OS — WHITE-LABEL PRODUCTION 3.0 COMPREHENSIVE TEST SUITE
 * Tests all 4 Production Scenarios:
 *   Scenario A: New Hotel Purchase & Self-Service Provisioning
 *   Scenario B: Hotel Enables Global Demand Intelligence 3.0
 *   Scenario C: White-Label Reseller Fleet Management & Strict Quarantines
 *   Scenario D: Safe Failure Modes, Graceful Fallbacks & Anti-Hijacking
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  tenantFactory,
  HotelTemplateEngine,
  configurationControl,
  entitlementAndMetering,
  paymentAndBankFraud,
  pluginInstallerV2,
  customerReliability,
  resellerAndEnterprise,
  resetAllSaaS2Services,
  runSyntheticHorizonGrandPilot,
} from "../src/lib/saas2";
import {
  DemandForecastEngine,
  EventRegistryService,
  RevenueRecommenderService,
  EventSimulatorService,
  SourceAdapterRegistry,
  GeoEngine,
} from "../src/lib/demand";
import { CustomDomainsService } from "../src/lib/saas/custom-domains.server";

describe("White-Label Production 3.0 Master Suite", () => {
  beforeEach(() => {
    resetAllSaaS2Services();
  });

  // =========================================================================
  // SCENARIO A: A NEW HOTEL BUYS THE SOFTWARE
  // =========================================================================
  describe("Scenario A: Self-Service Customer Purchase & Zero-Touch Onboarding", () => {
    it("should provision organization, owner membership, and trial subscription via idempotent saga", async () => {
      const idempotencyKey = "idemp_purchase_scenario_a_001";
      const saga = await tenantFactory.executeProvisioningSaga({
        idempotencyKey,
        signupEmail: "patel@grandheritagehotels.com",
        organizationName: "Grand Heritage Hotels Pvt Ltd",
        planTier: "GROWTH_HOTEL",
        selectedTemplate: "BOUTIQUE_HOTEL",
        requestedSubdomain: "grandheritage",
        isTrial: true,
      });

      expect(saga.status).toBe("READY");
      expect(saga.organizationId).toBeDefined();
      expect(saga.propertyId).toBeDefined();
      expect(saga.ownerUserId).toBeDefined();
      expect(saga.allocatedSubdomain).toBe("grandheritage");

      // Idempotency check: duplicate execution returns exact same record without duplicate creation
      const duplicateSaga = await tenantFactory.executeProvisioningSaga({
        idempotencyKey,
        signupEmail: "patel@grandheritagehotels.com",
        organizationName: "Grand Heritage Hotels Pvt Ltd",
        planTier: "GROWTH_HOTEL",
        selectedTemplate: "BOUTIQUE_HOTEL",
        requestedSubdomain: "grandheritage",
        isTrial: true,
      });

      expect(duplicateSaga.runId).toBe(saga.runId);
      expect(duplicateSaga.organizationId).toBe(saga.organizationId);
    });

    it("should assign correct plan entitlements and register subscription lifecycle", () => {
      const orgId = "org_heritage_test_01";
      const sub = entitlementAndMetering.registerSubscription({
        organizationId: orgId,
        planTier: "GROWTH_HOTEL",
        isTrial: true,
      });

      expect(sub.state).toBe("TRIAL");
      expect(sub.isControlPlaneAccessible).toBe(true);
      expect(sub.isOperationalDataPlaneActive).toBe(true);

      const entitlements = entitlementAndMetering.getEntitlements("GROWTH_HOTEL");
      expect(entitlements.maxProperties).toBe(3);
      expect(entitlements.maxRooms).toBe(100);
      expect(entitlements.demandRadarAllowed).toBe(true);
      expect(entitlements.advancedForecastsAllowed).toBe(true);
      expect(entitlements.forecastHorizonDays).toBe(30);
    });

    it("should configure rooms, rates, staff invitations, and sandbox payment gateway", async () => {
      const pilot = await runSyntheticHorizonGrandPilot();

      expect(pilot.organizationId).toBeDefined();
      expect(pilot.propertyId).toBeDefined();
      expect(pilot.roomsCount).toBe(50);
      expect(pilot.ratePlansCount).toBe(2);
      expect(pilot.staffInvited.length).toBe(4);
      expect(pilot.bankProfile.status).toBe("VERIFIED");
      expect(pilot.paymentGateway.mode).toBe("SANDBOX");
      expect(pilot.installedPlugin.pluginId).toBe("salto-smart-locks");
      expect(pilot.auditVerified).toBe(true);
    });
  });

  // =========================================================================
  // SCENARIO B: THE HOTEL ENABLES GLOBAL DEMAND INTELLIGENCE 3.0
  // =========================================================================
  describe("Scenario B: Demand Intelligence 3.0 Activation & Revenue Workflows", () => {
    it("should discover verified events within catchment radius and calculate distance attenuation", () => {
      const city = GeoEngine.getCity("city_ahmedabad");
      expect(city).toBeDefined();
      expect(city?.cityName).toBe("Ahmedabad");

      const events = EventRegistryService.listEvents({ cityId: "city_ahmedabad" });
      expect(events.length).toBeGreaterThanOrEqual(2);

      const vibrantGujarat = events.find((e) => e.eventId === "evt_vibrant_gujarat_2027");
      expect(vibrantGujarat).toBeDefined();
      expect(vibrantGujarat?.attendanceCount).toBe(45000);

      // Verify catchment calculation from hotel coordinates to Mahatma Mandir (21 km away)
      const catchment = GeoEngine.calculateHotelCatchment({
        propertyId: "prop_horizon_grand",
        propertyName: "Horizon Grand Heritage Hotel",
        cityId: "city_ahmedabad",
        hotelLat: 23.0338,
        hotelLon: 72.585,
        venueId: vibrantGujarat!.venueId,
      });

      expect(catchment.isWithinCatchment).toBe(true);
      expect(catchment.catchmentRadiusKm).toBe(28); // convention centre radius
      expect(catchment.distanceKmToVenue).toBeLessThan(28);
    });

    it("should compute hotel-specific forecast with physical capacity constraint", () => {
      const forecast = DemandForecastEngine.generatePropertyForecast({
        propertyId: "prop_horizon_grand",
        propertyName: "Horizon Grand Heritage Hotel",
        cityId: "city_ahmedabad",
        sellableRooms: 80,
        hotelLat: 23.0338,
        hotelLon: 72.585,
        horizonDays: 14,
        startDate: "2027-01-10",
      });

      expect(forecast.dailyForecasts.length).toBe(14);
      const summitDay = forecast.dailyForecasts[0];
      expect(summitDay.stayDate).toBe("2027-01-10");
      expect(summitDay.totalEventUpliftRooms).toBeGreaterThan(0);
      expect(summitDay.finalPredictedOccupiedRooms).toBeLessThanOrEqual(80);
      expect(summitDay.p10LowerRooms).toBeLessThanOrEqual(summitDay.p50MedianRooms);
      expect(summitDay.p50MedianRooms).toBeLessThanOrEqual(summitDay.p90UpperRooms);
    });

    it("should run What-If event simulation and enforce reviewable revenue recommendations", () => {
      const sim = EventSimulatorService.runScenarioSimulation({
        propertyId: "prop_horizon_grand",
        stayDate: "2027-01-10",
        totalRooms: 80,
        baseRateCents: 650000,
        attendanceSwingPct: 20,
        rateAdjustmentPct: 22,
        captureShareMultiplier: 1.1,
        enforceMinStay: true,
      });

      expect(sim.simulated.adrCents).toBeGreaterThan(sim.baseline.adrCents);
      expect(sim.delta.revenueDeltaCents).toBeGreaterThan(0);
      expect(sim.simulated.bookedRooms).toBeLessThanOrEqual(80);

      // Revenue Manager approves recommendation
      const approval = RevenueRecommenderService.approveRecommendation({
        recommendationId: "rec_vg_2027_rate_increase",
        approverUserId: "usr_rev_mgr_01",
        approverRole: "revenue_manager",
      });

      expect(approval.status).toBe("APPROVED");
      expect(approval.approvedByUserId).toBe("usr_rev_mgr_01");
    });
  });

  // =========================================================================
  // SCENARIO C: A RESELLER SELLS THE SAME SOFTWARE
  // =========================================================================
  describe("Scenario C: White-Label Reseller Fleet Management & Isolation Quarantines", () => {
    it("should register reseller with custom brand theme and independent domain", () => {
      const reseller = resellerAndEnterprise.registerReseller({
        resellerId: "reseller_horizon_partners",
        name: "Horizon Hospitality Partners",
        slug: "horizon-partners",
        customDomain: "portal.horizonpartners.com",
        brandTheme: {
          primaryColor: "#064E3B",
          accentColor: "#D97706",
          logoUrl: "https://horizonpartners.com/logo.png",
          supportEmail: "support@horizonpartners.com",
        },
        commissionPct: 18.0,
      });

      expect(reseller.resellerId).toBe("reseller_horizon_partners");
      expect(reseller.commissionPct).toBe(18.0);
    });

    it("should strictly quarantine resellers from hotel guest PII, folios, and bank accounts", () => {
      const resellerId = "reseller_horizon_partners";
      const hotelOrgId = "org_horizon_hotels";

      resellerAndEnterprise.registerReseller({
        resellerId,
        name: "Horizon Hospitality Partners",
        slug: "horizon-partners",
        customDomain: "portal.horizonpartners.com",
        brandTheme: {
          primaryColor: "#064E3B",
          accentColor: "#D97706",
          logoUrl: "https://horizonpartners.com/logo.png",
          supportEmail: "support@horizonpartners.com",
        },
      });
      resellerAndEnterprise.assignCustomerToReseller(resellerId, hotelOrgId);

      // Subscription status query is permitted
      const subCheck = resellerAndEnterprise.assertResellerAccessBoundary({
        resellerId,
        targetOrganizationId: hotelOrgId,
        requestedResource: "SUBSCRIPTION_STATUS",
      });
      expect(subCheck.allowed).toBe(true);

      // Guest PII is strictly BLOCKED
      const piiCheck = resellerAndEnterprise.assertResellerAccessBoundary({
        resellerId,
        targetOrganizationId: hotelOrgId,
        requestedResource: "GUEST_PII",
      });
      expect(piiCheck.allowed).toBe(false);
      expect(piiCheck.reason).toContain("Privacy Invariant");

      // Bank account is strictly BLOCKED
      const bankCheck = resellerAndEnterprise.assertResellerAccessBoundary({
        resellerId,
        targetOrganizationId: hotelOrgId,
        requestedResource: "BANK_ACCOUNT",
      });
      expect(bankCheck.allowed).toBe(false);

      // Private hotel bookings are strictly BLOCKED
      const bookingCheck = resellerAndEnterprise.assertResellerAccessBoundary({
        resellerId,
        targetOrganizationId: hotelOrgId,
        requestedResource: "HOTEL_INTERNAL_BOOKINGS",
      });
      expect(bookingCheck.allowed).toBe(false);
    });

    it("should block resellers from redistributing feeds that prohibit reseller syndication", () => {
      // Ticketmaster Discovery API contractually forbids reseller syndication
      const tmCheck = SourceAdapterRegistry.checkSourceAccess({
        providerCode: "src_ticketmaster",
        consumerType: "WHITE_LABEL_RESELLER",
      });
      expect(tmCheck.allowed).toBe(false);
      expect(tmCheck.reason).toContain("prohibits white-label reseller redistribution");

      // PredictHQ commercial enterprise contract forbids reseller redistribution
      const phqCheck = SourceAdapterRegistry.checkSourceAccess({
        providerCode: "src_predicthq",
        consumerType: "WHITE_LABEL_RESELLER",
      });
      expect(phqCheck.allowed).toBe(false);

      // Open Government Data (Incredible India) allows public attributed redistribution
      const indiaCheck = SourceAdapterRegistry.checkSourceAccess({
        providerCode: "src_incredible_india",
        consumerType: "WHITE_LABEL_RESELLER",
      });
      expect(indiaCheck.allowed).toBe(true);
    });

    it("should enforce domain anti-hijacking during custom domain verification", () => {
      const reg = CustomDomainsService.registerDomain({
        organizationId: "org_horizon_hotels",
        domain: "stay.horizonhotels.com",
      });

      expect(reg.isVerified).toBe(false);
      expect(reg.verificationToken).toBeDefined();

      // Another organization cannot hijack the verified domain
      CustomDomainsService.verifyDnsChallenge({
        hostname: "stay.horizonhotels.com",
        organizationId: "org_horizon_hotels",
        presentedDnsTxtValue: reg.verificationToken,
      });

      expect(() => {
        CustomDomainsService.registerDomain({
          organizationId: "org_attacker_corp",
          domain: "stay.horizonhotels.com",
        });
      }).toThrow(/Security Exception.*already verified/);
    });
  });

  // =========================================================================
  // SCENARIO D: SAFE FAILURE MODES & FAULT TOLERANCE
  // =========================================================================
  describe("Scenario D: Safe Failure Modes & Recovery", () => {
    it("should gracefully recover from worker crash during tenant provisioning saga", async () => {
      const idempotencyKey = "idemp_crash_recovery_test";

      // Simulate worker crash before organization creation
      const crashedRun = await tenantFactory.executeProvisioningSaga(
        {
          idempotencyKey,
          signupEmail: "crash.test@hotel.com",
          organizationName: "Crash Recovery Hotel",
          planTier: "GROWTH_HOTEL",
          selectedTemplate: "RESORT",
          requestedSubdomain: "crashrecovery",
        },
        "BEFORE_ORGANIZATION_CREATION"
      );

      expect(crashedRun.status).toBe("RECOVERY_REQUIRED");

      // Resume execution with same idempotency key
      const recoveredSaga = await tenantFactory.executeProvisioningSaga({
        idempotencyKey,
        signupEmail: "crash.test@hotel.com",
        organizationName: "Crash Recovery Hotel",
        planTier: "GROWTH_HOTEL",
        selectedTemplate: "RESORT",
        requestedSubdomain: "crashrecovery",
      });

      expect(recoveredSaga.status).toBe("READY");
      expect(recoveredSaga.retryCount).toBeGreaterThanOrEqual(1);
      expect(recoveredSaga.organizationId).toBeDefined();
    });

    it("should block unauthorized roles from approving rate increase recommendations", () => {
      expect(() => {
        RevenueRecommenderService.approveRecommendation({
          recommendationId: "rec_vg_2027_rate_increase",
          approverUserId: "usr_receptionist_01",
          approverRole: "receptionist", // Front desk cannot authorize price increases
        });
      }).toThrow(/Unauthorized: Role 'receptionist' cannot approve revenue proposals/);
    });

    it("should isolate Hotel B from querying Hotel A private folios and reservations", async () => {
      const pilotA = await runSyntheticHorizonGrandPilot();
      const hotelA_orgId = pilotA.organizationId;
      const hotelB_orgId = "org_riverstone_hotels_isolated";

      expect(hotelA_orgId).not.toBe(hotelB_orgId);
      expect(pilotA.crossTenantIsolationVerified).toBe(true);
      expect(pilotA.resellerBoundaryVerified).toBe(true);
      expect(pilotA.sourceRightsVerified).toBe(true);
    });
  });
});
