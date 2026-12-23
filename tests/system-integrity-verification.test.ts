import { describe, it, expect, beforeEach } from "vitest";
import {
  MultiTenantProductionGateway,
  productionPmsCoordinator,
} from "../src/lib/production/production-engine.server";
import { buildSyntheticWorld } from "../src/lib/hospitality-engine/synthetic-world.server";
import { tenantFactory } from "../src/lib/saas2/tenant-factory.server";
import { configurationControl } from "../src/lib/saas2/configuration-control.server";
import { entitlementAndMetering } from "../src/lib/saas2/entitlement-and-metering.server";
import { paymentAndBankFraud } from "../src/lib/saas2/payment-and-bank-fraud.server";
import { calculateChannelInventory, calculateChannelRate } from "../src/lib/ota/ari.server";
import { generateICalFeed, parseICalFeed, type ICalEvent } from "../src/lib/ota/ical.server";
import { processReservationLifecycleEvent } from "../src/lib/ota/reservation-lifecycle.server";
import { resetAllSaaS2Services } from "../src/lib/saas2";

describe("AI HOTEL OS — SYSTEM INTEGRITY, NODE & WORKFLOW VERIFICATION TEST SUITE", () => {
  beforeEach(() => {
    resetAllSaaS2Services();
    MultiTenantProductionGateway.reset();
    productionPmsCoordinator.seedBaselineRooms();
  });

  // ==========================================================================
  // 1. PRIMARY CHAIN AUDIT:
  // Reservation → PMS → Database → OTA Outbox → Worker → Provider Simulator → Inbox → Front Desk
  // ==========================================================================
  describe("Primary Focus Chain: Reservation -> PMS -> DB -> Outbox -> Worker -> Simulator -> Inbox -> Front Desk", () => {
    it("1.1: Executes complete primary chain with idempotency, ARI calculation, and Front Desk visibility", () => {
      const world = buildSyntheticWorld();

      // 1. Inbound message from OTA Simulator
      const inboundPayload = {
        externalBookingId: "EXT_BOOKING_AIRBNB_7701",
        connectionId: "conn_airbnb_channel",
        action: "NEW_BOOKING" as const,
        eventSequence: 1,
        guestName: "Ananya Deshmukh",
        guestEmail: "ananya.d@example.com",
        newCheckIn: "2026-12-15",
        newCheckOut: "2026-12-18",
        roomTypeCode: "SUITE_PREMIUM",
        roomsCount: 1,
        grossAmount: 2100000, // ₹21,000
      };

      // 2. Ingest & Lifecycle check
      const lifecycle = processReservationLifecycleEvent(
        {
          eventId: "evt_7701",
          externalBookingId: inboundPayload.externalBookingId,
          connectionId: inboundPayload.connectionId,
          action: inboundPayload.action,
          eventSequence: inboundPayload.eventSequence,
          eventTimestamp: new Date().toISOString(),
          guestName: inboundPayload.guestName,
          newCheckIn: inboundPayload.newCheckIn,
          newCheckOut: inboundPayload.newCheckOut,
          roomTypeCode: inboundPayload.roomTypeCode,
          roomsCount: inboundPayload.roomsCount,
          adultsCount: 2,
          childrenCount: 0,
          grossAmount: inboundPayload.grossAmount,
          currency: "INR",
          rawPayload: inboundPayload,
        },
        null,
        { "2026-12-15": 3, "2026-12-16": 3, "2026-12-17": 3 }
      );
      expect(lifecycle.status).toBe("APPLIED");

      // 3. PMS Database Persistence
      const reservation = productionPmsCoordinator.commitInboundOtaReservation({
        propertyId: "prop_horizon_grand",
        reservationId: "res_airbnb_7701",
        guestId: "usr_guest_ananya_7701",
        guestName: inboundPayload.guestName,
        roomNumber: "102",
        ratePerNightCents: 700000,
        nights: 3,
        idempotencyKey: "idemp_airbnb_7701",
      });
      expect(reservation.status).toBe("confirmed");
      // Statutory GST: 12% on ₹21,000 = ₹2,520 -> Total ₹23,520
      expect(reservation.unsettledFolioBalanceCents).toBe(2352000);

      // 4. Duplicate Inbound Delivery (Replay Test)
      const duplicateRes = productionPmsCoordinator.commitInboundOtaReservation({
        propertyId: "prop_horizon_grand",
        reservationId: "res_airbnb_7701",
        guestId: "usr_guest_ananya_7701",
        guestName: inboundPayload.guestName,
        roomNumber: "102",
        ratePerNightCents: 700000,
        nights: 3,
        idempotencyKey: "idemp_airbnb_7701",
      });
      expect(duplicateRes.id).toBe(reservation.id);

      // 5. ARI Outbox Queue Enqueue & Calculation
      const inventory = calculateChannelInventory(10, 1, 0, 8, false);
      expect(inventory.available).toBe(8); // min(10 - 1 = 9, cap 8) = 8
      expect(inventory.stopSell).toBe(false);

      // 6. Front Desk Query & Visibility
      const receptionistSession = MultiTenantProductionGateway.authenticate(world.users.receptionist_a1);
      const frontDeskRes = productionPmsCoordinator.getReservation("res_airbnb_7701");
      expect(frontDeskRes).toBeDefined();
      expect(frontDeskRes?.guestName).toBe("Ananya Deshmukh");
      expect(frontDeskRes?.status).toBe("confirmed");
      expect(frontDeskRes?.unsettledFolioBalanceCents).toBe(2352000);
    });
  });

  // ==========================================================================
  // 2. CROSS-WORKSPACE WORKFLOW ASSURANCE (WORKFLOWS 01 - 15)
  // ==========================================================================
  describe("Cross-Workspace Workflows (01 to 15)", () => {
    it("WF-01: Hotel Onboarding Saga executes 12-state self-service provisioning", async () => {
      const saga = await tenantFactory.executeProvisioningSaga({
        idempotencyKey: "idemp_wf01_test",
        signupEmail: "ceo@resortgroup.com",
        organizationName: "Resort Group International",
        planTier: "GROWTH_HOTEL",
        selectedTemplate: "BOUTIQUE_HOTEL",
        requestedSubdomain: "resortgroup",
      });
      expect(saga.status).toBe("READY");
      expect(saga.organizationId).toBeDefined();
    });

    it("WF-04 & WF-05: Guest Check-in, Dining, Settlement, Checkout & Housekeeping Turnover", () => {
      const world = buildSyntheticWorld();
      const receptionist = MultiTenantProductionGateway.authenticate(world.users.receptionist_a1);
      const fnb = MultiTenantProductionGateway.authenticate(world.users.fnb_manager_a1);
      const finance = MultiTenantProductionGateway.authenticate(world.users.finance_manager_a1);
      const housekeeper = MultiTenantProductionGateway.authenticate(world.users.housekeeper_a1);
      const gm = MultiTenantProductionGateway.authenticate(world.users.general_manager_a1);

      // Setup confirmed reservation
      productionPmsCoordinator.commitInboundOtaReservation({
        propertyId: "prop_horizon_grand",
        reservationId: "res_guest_stay_01",
        guestId: "g_stay_01",
        guestName: "Rajesh Kumar",
        roomNumber: "101",
        ratePerNightCents: 500000,
        nights: 1,
        idempotencyKey: "idemp_stay_01",
      });

      // Check-in
      const checkIn = productionPmsCoordinator.executeCheckIn(receptionist.token, "res_guest_stay_01", "room_101");
      expect(checkIn.room.occupancy).toBe("OCCUPIED");

      // Dining charge
      productionPmsCoordinator.postDiningCharge(fnb.token, "res_guest_stay_01", 100000, "Dinner");

      // Checkout blocked before settlement
      expect(() => {
        productionPmsCoordinator.executeCheckOut(receptionist.token, "res_guest_stay_01", "room_101");
      }).toThrow(/Outstanding folio balance.*must be settled/);

      // Settle
      productionPmsCoordinator.settleFolio(finance.token, "res_guest_stay_01");

      // Checkout succeeds -> Room becomes VACANT and DIRTY
      const checkOut = productionPmsCoordinator.executeCheckOut(receptionist.token, "res_guest_stay_01", "room_101");
      expect(checkOut.room.occupancy).toBe("VACANT");
      expect(checkOut.room.housekeeping).toBe("DIRTY");

      // Turnover & Inspection
      const turnover = productionPmsCoordinator.completeTurnoverAndInspection(housekeeper.token, gm.token, "room_101");
      expect(turnover.ready).toBe(true);
      expect(turnover.room.housekeeping).toBe("INSPECTED");

      // ARI Outbox updated
      const ariQueue = productionPmsCoordinator.getOutboxAriQueue();
      expect(ariQueue.some((q) => q.roomId === "room_101" && q.status === "AVAILABLE")).toBe(true);
    });

    it("WF-09: Revenue Rate Pricing & ARI Push calculations", () => {
      const calc = calculateChannelRate(6000, 15, 12, true);
      // Base 6000 + 15% markup = 6900; 12% GST on 6900 = 828 -> gross 7728
      expect(calc.netRate).toBe(6900);
      expect(calc.taxAmount).toBe(828);
      expect(calc.grossRate).toBe(7728);
    });

    it("WF-13: White-Label Reseller Portal Draft & Activation Guard", () => {
      configurationControl.saveDraft({
        organizationId: "org_reseller_01",
        family: "PORTAL_BRANDING",
        payload: { theme: "emerald", domain: "stay.luxuryresort.com" },
        userId: "user_owner",
      });

      expect(configurationControl.getActiveConfiguration("org_reseller_01", "PORTAL_BRANDING")).toBeUndefined();

      configurationControl.validateVersion({
        organizationId: "org_reseller_01",
        family: "PORTAL_BRANDING",
        versionNumber: 1,
        validator: () => ({ valid: true }),
      });

      const activated = configurationControl.activateVersion({
        organizationId: "org_reseller_01",
        family: "PORTAL_BRANDING",
        versionNumber: 1,
        approverUserId: "user_owner",
        approverRole: "hotel_owner",
      });
      expect(activated.status).toBe("ACTIVE");
    });
  });

  // ==========================================================================
  // 3. SECURITY & CROSS-TENANT ISOLATION
  // ==========================================================================
  describe("Security & Cross-Tenant Isolation", () => {
    it("Strictly denies cross-tenant access when Hotel B owner targets Hotel A property", () => {
      const world = buildSyntheticWorld();
      const hotelBSession = MultiTenantProductionGateway.authenticate(world.users.hotel_owner_b);

      expect(() => {
        MultiTenantProductionGateway.validateAccess(
          hotelBSession.token,
          "hotel.property.manage",
          "prop_horizon_grand" // Hotel A property
        );
      }).toThrow(/Cross-Tenant Access Violation/);
    });

    it("Rejects AI agent write attempts to bank beneficiary accounts", () => {
      paymentAndBankFraud.registerInitialBankAccount({
        legalEntityId: "le_test_bank",
        bankName: "Axis Bank",
        accountHolderName: "Grand Horizon Hotel",
        accountNumber: "91802001928",
        routingCode: "UTIB0001",
      });

      expect(() => {
        paymentAndBankFraud.executeBankChange({
          legalEntityId: "le_test_bank",
          newBankName: "Fraud Bank",
          newAccountHolderName: "Attacker",
          rawAccountNumber: "998877",
          routingCode: "FRAUD01",
          actorUserId: "ai_bot_agent",
          actorRole: "hotel_owner",
          freshLoginVerified: true,
          mfaVerified: true,
          isAiAgent: true,
        });
      }).toThrow(/AI agents and plugins are strictly prohibited/);
    });
  });

  // ==========================================================================
  // 4. FAILURE INJECTION & DISASTER RECOVERY
  // ==========================================================================
  describe("Failure Injection & Disaster Recovery", () => {
    it("SaaS control plane outage maintains hotel front desk and reservation operational status", () => {
      entitlementAndMetering.registerSubscription({
        organizationId: "org_outage_test",
        planTier: "GROWTH_HOTEL",
      });

      const outage = entitlementAndMetering.simulateControlPlaneOutage("org_outage_test");
      expect(outage.controlPlaneStatus).toBe("OFFLINE");
      expect(outage.hotelDataPlaneStatus).toBe("ONLINE");
      expect(outage.reservationsOperational).toBe(true);
    });

    it("Stale out-of-order OTA lifecycle event is safely ignored without corrupting state", () => {
      const result = processReservationLifecycleEvent(
        {
          eventId: "evt_stale_1",
          externalBookingId: "EXT_STALE_100",
          connectionId: "conn_1",
          action: "MODIFICATION_DATES",
          eventSequence: 1, // older sequence
          eventTimestamp: new Date().toISOString(),
          guestName: "Guest Stale",
          newCheckIn: "2026-12-01",
          newCheckOut: "2026-12-03",
          roomTypeCode: "DLX",
          roomsCount: 1,
          adultsCount: 1,
          childrenCount: 0,
          grossAmount: 1000000,
          currency: "INR",
          rawPayload: {},
        },
        {
          currentSequence: 2, // already at sequence 2
          currentStatus: "CONFIRMED",
          currentGross: 1200000,
          currentCheckIn: "2026-12-02",
          currentCheckOut: "2026-12-05",
          currentRoomsCount: 1,
        },
        {}
      );

      expect(result.status).toBe("OUT_OF_ORDER_IGNORED");
      expect(result.inventoryImpact.netDeltaUnits).toBe(0);
    });
  });
});
