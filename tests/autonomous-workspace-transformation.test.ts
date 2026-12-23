import { describe, it, expect, beforeEach } from "vitest";
import {
  buildSyntheticWorld,
  hospitalityDayEngine,
  CrossWorkspaceSecurityAuditor,
} from "../src/lib/hospitality-engine";
import { resetAllSaaS2Services } from "../src/lib/saas2";

describe("AI HOTEL OS — AUTONOMOUS WORKSPACE TRANSFORMATION SUITE", () => {
  beforeEach(() => {
    resetAllSaaS2Services();
    hospitalityDayEngine.resetState();
  });

  describe("1. Synthetic Test World Architecture", () => {
    it("provisions Organization A (Horizon Hotel Group) with Horizon Grand (80 rooms) and Boutique (30 rooms)", () => {
      const world = buildSyntheticWorld();
      expect(world.organizations.org_horizon_group).toBeDefined();
      expect(world.properties.prop_horizon_grand.roomsCount).toBe(80);
      expect(world.properties.prop_horizon_boutique.roomsCount).toBe(30);
    });

    it("provisions Organization B (Independent Hotel Company) with Riverstone Hotel (45 rooms)", () => {
      const world = buildSyntheticWorld();
      expect(world.organizations.org_independent_co).toBeDefined();
      expect(world.properties.prop_riverstone.roomsCount).toBe(45);
    });

    it("verifies all 19 role-based workspace identities with explicit permissions", () => {
      const world = buildSyntheticWorld();
      const roles = Object.keys(world.users);
      expect(roles.length).toBe(19);

      // Verify specific roles
      expect(world.users.platform_operator.roles).toContain("super_admin");
      expect(world.users.hotel_owner_a.roles).toContain("hotel_owner");
      expect(world.users.general_manager_a1.roles).toContain("general_manager");
      expect(world.users.receptionist_a1.roles).toContain("receptionist");
      expect(world.users.finance_manager_a1.roles).toContain("accountant");
      expect(world.users.housekeeper_a1.roles).toContain("housekeeping");
      expect(world.users.maintenance_a1.roles).toContain("maintenance");
      expect(world.users.fnb_manager_a1.roles).toContain("restaurant_staff");
      expect(world.users.guest_user_vikram.roles).toContain("guest");
      expect(world.users.hotel_owner_b.roles).toContain("hotel_owner");
    });
  });

  describe("2. Canonical 10-Step Hospitality Day Simulation", () => {
    it("executes the full end-to-end journey from OTA booking to PMS check-in, dining, folio, checkout, cleaning, inspection and ARI", async () => {
      const outcome = await hospitalityDayEngine.executeCompleteHospitalityDay();

      // Step 1: OTA Mapping
      expect(outcome.step1_otaMapping.status).toBe("MAPPED_AND_ACTIVE");
      expect(outcome.step1_otaMapping.externalCode).toBe("BDC_DLX_01");

      // Step 2: Inbound OTA Reservation
      expect(outcome.step2_inboundOtaReservation.reservationCode).toBe("RES-OTA-9901");
      expect(outcome.step2_inboundOtaReservation.guestName).toBe("Vikram Singhania");

      // Step 3: PMS Reservation Ingestion
      expect(outcome.step3_pmsReservation.id).toBe("res_hg_9901");
      expect(outcome.step3_pmsReservation.status).toBe("checked_out"); // Terminal state of day

      // Step 4: Receptionist Check-in
      expect(outcome.step4_checkInResult.checkedIn).toBe(true);
      expect(outcome.step4_checkInResult.roomNumber).toBe("101");
      expect(outcome.step4_checkInResult.keyIssued).toBe(true);

      // Step 5: Guest Dining Service Request
      expect(outcome.step5_guestServiceRequest.category).toBe("ROOM_SERVICE_DINING");
      expect(outcome.step5_guestServiceRequest.status).toBe("SENT_TO_KITCHEN");

      // Step 6: POS Order and Folio Charge Posting
      expect(outcome.step6_fnbOrderAndFolioPosting.paymentStatus).toBe("ROOM_CHARGED");
      expect(outcome.step6_fnbOrderAndFolioPosting.totalCents).toBeGreaterThan(0);

      // Step 7: Finance Folio Review and Settlement
      expect(outcome.step7_financeFolioVerification.isSettled).toBe(true);
      expect(outcome.step7_financeFolioVerification.totalCharges).toBeGreaterThan(14000);

      // Step 8: Receptionist Checkout and Turnover
      expect(outcome.step8_checkOutResult.checkedOut).toBe(true);
      expect(outcome.step8_checkOutResult.housekeepingStatus).toBe("DIRTY");

      // Step 9: Housekeeping Cleaning and Supervisor Inspection
      expect(outcome.step9_housekeepingAndInspection.taskStatus).toBe("INSPECTED");
      expect(outcome.step9_housekeepingAndInspection.inspectionPassed).toBe(true);
      expect(outcome.step9_housekeepingAndInspection.score).toBe(98);
      expect(outcome.step9_housekeepingAndInspection.roomFinalState.housekeeping).toBe("INSPECTED");

      // Step 10: OTA Channel Manager ARI Sync and GM Operations Report
      expect(outcome.step10_otaAriSyncAndGmReport.ariQueued).toBe(true);
      expect(outcome.step10_otaAriSyncAndGmReport.gmSummary.dailyRevenue).toBeGreaterThan(0);

      // Tenant Isolation Verification
      expect(outcome.tenantIsolationVerification.hotelBOwnerDenied).toBe(true);
      expect(outcome.tenantIsolationVerification.rejectionReason).toContain("Cross-Tenant Access Violation");
    });
  });

  describe("3. Cross-Workspace Negative & Security Isolation Tests (T01 - T25)", () => {
    it("executes all 25 negative tests and verifies 100% server-side blockage", () => {
      const results = CrossWorkspaceSecurityAuditor.runAllNegativeSecurityTests();
      expect(results.length).toBe(25);

      for (const test of results) {
        expect(
          test.isBlocked,
          `Security Test ${test.code}: '${test.name}' attempted by '${test.attemptedByRole}' was NOT blocked!`
        ).toBe(true);
        expect(test.rejectionMessage.length).toBeGreaterThan(0);
      }
    });

    it("verifies T01: Guest cannot access another guest's booking", () => {
      const results = CrossWorkspaceSecurityAuditor.runAllNegativeSecurityTests();
      const t01 = results.find((r) => r.code === "T01");
      expect(t01?.isBlocked).toBe(true);
      expect(t01?.rejectionMessage).toContain("Guests can only inspect their own reservation");
    });

    it("verifies T02: Receptionist cannot open hotel banking settings", () => {
      const results = CrossWorkspaceSecurityAuditor.runAllNegativeSecurityTests();
      const t02 = results.find((r) => r.code === "T02");
      expect(t02?.isBlocked).toBe(true);
      expect(t02?.rejectionMessage).toContain("unauthorized for hotel banking settings");
    });

    it("verifies T08: AI agents cannot execute bank account payout modifications", () => {
      const results = CrossWorkspaceSecurityAuditor.runAllNegativeSecurityTests();
      const t08 = results.find((r) => r.code === "T08");
      expect(t08?.isBlocked).toBe(true);
      expect(t08?.rejectionMessage).toContain("AI agents and plugins are strictly prohibited");
    });

    it("verifies T10: Hotel B Owner is blocked from accessing Hotel A reservations", () => {
      const results = CrossWorkspaceSecurityAuditor.runAllNegativeSecurityTests();
      const t10 = results.find((r) => r.code === "T10");
      expect(t10?.isBlocked).toBe(true);
      expect(t10?.rejectionMessage).toContain("Cross-Tenant Access Violation");
    });

    it("verifies T16: F&B order duplicate charge is rejected with idempotency replay", () => {
      const results = CrossWorkspaceSecurityAuditor.runAllNegativeSecurityTests();
      const t16 = results.find((r) => r.code === "T16");
      expect(t16?.isBlocked).toBe(true);
      expect(t16?.rejectionMessage).toContain("Idempotent Replay Prevented Duplicate Charge");
    });
  });
});
