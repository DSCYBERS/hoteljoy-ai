import { describe, it, expect } from "vitest";
import {
  calculateMasterInventoryAllocation,
  auditChannelPublicationDiscrepancies,
  type InventoryAllocationPolicy,
  type ChannelPublicationState,
} from "../src/lib/ota/inventory-allocation.server";
import {
  simulateRateCalculation,
  type RateCalculationInput,
  type PricingRule,
} from "../src/lib/ota/rate-engine.server";
import {
  evaluateDistributionRules,
  type DistributionRule,
} from "../src/lib/ota/distribution-rules.server";
import {
  processReservationLifecycleEvent,
  type InboundOtaLifecycleEvent,
} from "../src/lib/ota/reservation-lifecycle.server";
import {
  diagnoseOverbookingCause,
  resolveOverbookingCase,
  type OverbookingCase,
} from "../src/lib/ota/overbooking-desk.server";
import {
  calculateBookingFinancials,
  reconcileSettlementBatch,
  type ChannelFinancialRecord,
} from "../src/lib/ota/financial-reconciliation.server";
import { publishPropertyContent } from "../src/lib/ota/content-manager.server";
import {
  dispatchGuestMessage,
  generatePreArrivalDraft,
} from "../src/lib/ota/guest-communication.server";
import {
  redactTracePayload,
  calculateBackoffWithJitter,
  canExecuteViaCircuitBreaker,
  recordCircuitBreakerResult,
  type CircuitBreakerState,
} from "../src/lib/ota/observability.server";
import { executeDisasterRecoveryRoutine } from "../src/lib/ota/disaster-recovery.server";
import { runProviderCertificationSuite } from "../src/lib/ota/certification-lab.server";
import { generateSupervisorBriefing } from "../src/lib/ota/ai-supervisor.server";
import { aggregatePortfolioDistribution } from "../src/lib/ota/multi-property.server";

describe("AI HOTEL OS — Phase 2 Advanced Expansion (Phase 2.1–2.5)", () => {
  describe("Phase 2.1: Master Inventory Engine & Advanced Rate Engine", () => {
    it("allocates inventory respecting safety buffers and contracted allotments without double-counting", () => {
      const policy: InventoryAllocationPolicy = {
        roomTypeId: "rt-deluxe",
        totalPhysicalCapacity: 20,
        safetyBuffer: 2, // 2 rooms held back from OTAs
        maintenanceBlocked: 1,
        groupBlocks: 2,
        tentativeHolds: 1,
        isPropertyClosed: false,
        channelAllotments: [
          {
            connectionId: "conn-expedia",
            channelName: "Expedia",
            allotmentType: "CONTRACTED_GUARANTEED",
            contractedUnits: 3,
            releaseDays: 3,
            stopSellOverride: false,
          },
          {
            connectionId: "conn-booking",
            channelName: "Booking.com",
            allotmentType: "POOLED",
            contractedUnits: 0,
            releaseDays: 0,
            stopSellOverride: false,
          },
        ],
      };

      // 4 booked, 7 days before arrival (contracted allotment active)
      // Net physical available = 20 - (4 + 1 + 2 + 1) = 12.
      // After safety buffer = 12 - 2 = 10.
      // Contracted takes 3. Pooled receives remaining 7.
      const allocation = calculateMasterInventoryAllocation(policy, 4, 7, "2026-12-15");

      expect(allocation.isOverbooked).toBe(false);
      const expedia = allocation.channelAllocations.find((c) => c.channelName === "Expedia");
      const booking = allocation.channelAllocations.find((c) => c.channelName === "Booking.com");

      expect(expedia?.availableToSell).toBe(3);
      expect(booking?.availableToSell).toBe(7);
      expect(allocation.unallocatedPoolRemaining).toBe(7);
    });

    it("releases contracted allotment back to shared pool when release cutoff is passed", () => {
      const policy: InventoryAllocationPolicy = {
        roomTypeId: "rt-deluxe",
        totalPhysicalCapacity: 10,
        safetyBuffer: 0,
        maintenanceBlocked: 0,
        groupBlocks: 0,
        tentativeHolds: 0,
        isPropertyClosed: false,
        channelAllotments: [
          {
            connectionId: "c1",
            channelName: "Contracted Partner",
            allotmentType: "CONTRACTED_GUARANTEED",
            contractedUnits: 4,
            releaseDays: 5,
            stopSellOverride: false,
          },
          {
            connectionId: "c2",
            channelName: "General Pool",
            allotmentType: "POOLED",
            contractedUnits: 0,
            releaseDays: 0,
            stopSellOverride: false,
          },
        ],
      };

      // 2 days before arrival (releaseDays is 5, so contracted allotment returns to pool)
      const allocation = calculateMasterInventoryAllocation(policy, 2, 2, "2026-12-15");
      const contracted = allocation.channelAllocations.find((c) => c.channelName === "Contracted Partner");
      const pool = allocation.channelAllocations.find((c) => c.channelName === "General Pool");

      expect(contracted?.availableToSell).toBe(0);
      expect(pool?.availableToSell).toBe(8); // 10 - 2 booked = 8 returned to pool
    });

    it("audits channel publication discrepancies correctly", () => {
      const states: ChannelPublicationState[] = [
        {
          propertyId: "p1",
          connectionId: "c1",
          channelName: "Booking.com",
          roomTypeId: "rt1",
          date: "2026-12-01",
          publishedAvailable: 5,
          internalCalculatedAvailable: 5,
          publishedVersion: 10,
          latestInternalVersion: 10,
          lastAcknowledgedAt: "2026-11-18T10:00:00Z",
          reconciliationState: "IN_SYNC",
        },
        {
          propertyId: "p1",
          connectionId: "c2",
          channelName: "Agoda",
          roomTypeId: "rt1",
          date: "2026-12-01",
          publishedAvailable: 5,
          internalCalculatedAvailable: 3, // Discrepancy!
          publishedVersion: 10,
          latestInternalVersion: 11,
          lastAcknowledgedAt: "2026-11-18T09:00:00Z",
          reconciliationState: "DISCREPANCY",
        },
      ];

      const audit = auditChannelPublicationDiscrepancies(states);
      expect(audit.inSyncCount).toBe(1);
      expect(audit.discrepancies).toHaveLength(1);
      expect(audit.discrepancies[0].channelName).toBe("Agoda");
    });

    it("simulates deterministic rate calculation with occupancy tiers, child brackets, meal plans and GST", () => {
      const input: RateCalculationInput = {
        propertyId: "prop-1",
        roomTypeId: "rt-suite",
        channelId: "booking-com",
        stayDate: "2026-12-18",
        lengthOfStay: 3,
        daysInAdvance: 14,
        adultsCount: 3, // 1 extra adult
        childrenAges: [1, 7], // 1 infant (free), 1 child (15% rate)
        mealPlan: "CP", // Continental Breakfast (₹450 * 3 adults = 1,350)
        isMobileDevice: true,
      };

      const rules: PricingRule[] = [
        {
          id: "r-mobile",
          version: 1,
          name: "Mobile Device Special (-10%)",
          ruleKind: "MOBILE_ONLY",
          priority: 50,
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          adjustmentType: "PERCENT",
          adjustmentValue: -10,
          approved: true,
        },
        {
          id: "r-los",
          version: 1,
          name: "Min 2 Nights Stay",
          ruleKind: "ROOM_DIFFERENTIAL",
          priority: 90,
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",
          adjustmentType: "PERCENT",
          adjustmentValue: 0,
          minStay: 2,
          approved: true,
        },
      ];

      const result = simulateRateCalculation(input, 6000, rules, 12);

      expect(result.baseRoomRate).toBe(6000);
      expect(result.occupancySurcharge).toBe(1800); // 30% of 6000 for 3rd adult
      expect(result.childSurcharge).toBe(900); // 15% of 6000 for 7yo child (infant free)
      expect(result.mealPlanSurcharge).toBe(1350); // ₹450 * 3 adults
      expect(result.discountsApplied).toBeGreaterThan(0); // Mobile discount applied
      expect(result.gstAmount).toBeGreaterThan(0);
      expect(result.restrictions.isBookable).toBe(true);
      expect(result.calculationTrace.length).toBeGreaterThanOrEqual(6);
    });

    it("evaluates distribution automation rules when triggers are breached", () => {
      const rules: DistributionRule[] = [
        {
          id: "rule-occ",
          name: "High Occupancy Price Protection",
          trigger: "OCCUPANCY_THRESHOLD",
          condition: { operator: "GREATER_THAN", thresholdValue: 90 },
          action: "RECOMMEND_RATE_REVIEW",
          priority: 10,
          requiresStaffApproval: true,
          active: true,
        },
        {
          id: "rule-scarcity",
          name: "Scarcity Safety Buffer Alert",
          trigger: "INVENTORY_SCARCITY",
          condition: { operator: "LESS_THAN", thresholdValue: 2 },
          action: "APPLY_SAFETY_BUFFER",
          priority: 20,
          requiresStaffApproval: true,
          active: true,
        },
      ];

      const triggered = evaluateDistributionRules(rules, {
        occupancyPct: 92,
        availableRoomsRemaining: 1,
        hasRateParityBreach: false,
        consecutiveFailures: 0,
        isChannelConnected: true,
        hasInvalidMapping: false,
      });

      expect(triggered).toHaveLength(2);
      expect(triggered[0].actionTaken).toBe("RECOMMEND_RATE_REVIEW");
      expect(triggered[1].actionTaken).toBe("APPLY_SAFETY_BUFFER");
    });
  });

  describe("Phase 2.2: Reservation Lifecycle & Overbooking Desk", () => {
    it("discards out-of-order stale modification events based on sequence version", () => {
      const event: InboundOtaLifecycleEvent = {
        eventId: "ev-02",
        externalBookingId: "BK-1001",
        connectionId: "conn-1",
        action: "MODIFICATION_DATES",
        eventSequence: 1, // Stale! Current is already at 2
        eventTimestamp: "2026-11-18T10:00:00Z",
        guestName: "Alice Walker",
        newCheckIn: "2026-12-10",
        newCheckOut: "2026-12-12",
        roomTypeCode: "DLX",
        roomsCount: 1,
        adultsCount: 2,
        childrenCount: 0,
        grossAmount: 8000,
        currency: "INR",
        rawPayload: {},
      };

      const existingState = {
        currentSequence: 2,
        currentStatus: "confirmed",
        currentGross: 9500,
        currentCheckIn: "2026-12-11",
        currentCheckOut: "2026-12-14",
        currentRoomsCount: 1,
      };

      const result = processReservationLifecycleEvent(event, existingState, { "2026-12-10": 5 });
      expect(result.status).toBe("OUT_OF_ORDER_IGNORED");
      expect(result.message).toContain("Ignored stale event #1");
    });

    it("detects external overbooking deficit and escalates to resolution desk without losing event data", () => {
      const event: InboundOtaLifecycleEvent = {
        eventId: "ev-new-1",
        externalBookingId: "BK-9999",
        connectionId: "conn-1",
        action: "NEW_BOOKING",
        eventSequence: 1,
        eventTimestamp: "2026-11-18T12:00:00Z",
        guestName: "David Lee",
        newCheckIn: "2026-12-25",
        newCheckOut: "2026-12-27",
        roomTypeCode: "STE",
        roomsCount: 1,
        adultsCount: 2,
        childrenCount: 0,
        grossAmount: 14000,
        currency: "INR",
        rawPayload: { provider: "Agoda" },
      };

      // Available units is 0 on Dec 25!
      const available = { "2026-12-25": 0, "2026-12-26": 2 };
      const result = processReservationLifecycleEvent(event, null, available);

      expect(result.status).toBe("CONFLICT_OVERBOOKED");
      expect(result.requiresOverbookingInvestigation).toBe(true);
      expect(result.externalBookingId).toBe("BK-9999");
    });

    it("diagnoses root cause and executes resolution action for overbooking case", () => {
      const cause = diagnoseOverbookingCause({
        secondsBetweenBookings: 35, // 35 seconds apart
        minutesDelayInDelivery: 1,
        mappingVerified: true,
      });
      expect(cause).toBe("SIMULTANEOUS_BOOKING_RACE");

      const incident: OverbookingCase = {
        id: "ob-1",
        propertyId: "p1",
        roomTypeId: "rt1",
        roomTypeName: "Deluxe Room",
        stayDate: "2026-12-25",
        externalBookingReference: "BK-9999",
        channelName: "Booking.com",
        inventoryDeficitUnits: 1,
        suspectedCause: cause,
        detectedAt: "2026-11-18T12:00:00Z",
        status: "OPEN",
      };

      const resolved = resolveOverbookingCase(
        incident,
        "UPGRADE_COMPLIMENTARY",
        "staff-user-123",
        "Upgraded guest to Executive Suite at no extra charge."
      );

      expect(resolved.status).toBe("RESOLVED");
      expect(resolved.resolutionAction).toBe("UPGRADE_COMPLIMENTARY");
      expect(resolved.assignedStaffId).toBe("staff-user-123");
      expect(resolved.resolvedAt).toBeDefined();
    });
  });

  describe("Phase 2.3: Commercial Financials, Content & Messaging", () => {
    it("differentiates Hotel-Collect vs OTA-Collect financial models correctly", () => {
      // Hotel Collect: ₹10,000 gross booking, 15% commission
      const hotelCollect = calculateBookingFinancials(10000, 15, "HOTEL_COLLECT");
      expect(hotelCollect.estimatedCommission).toBe(1500);
      expect(hotelCollect.netPayableToOta).toBe(1500);
      expect(hotelCollect.netReceivableFromOta).toBe(0);

      // OTA Collect: ₹10,000 gross booking, 15% commission, 1% TCS
      const otaCollect = calculateBookingFinancials(10000, 15, "OTA_COLLECT");
      expect(otaCollect.estimatedCommission).toBe(1500);
      expect(otaCollect.tcsTdsDeducted).toBe(100);
      expect(otaCollect.netReceivableFromOta).toBe(8400); // 10,000 - 1,500 - 100
      expect(otaCollect.netPayableToOta).toBe(0);
    });

    it("reconciles settlement batch and detects financial difference", () => {
      const records: ChannelFinancialRecord[] = [
        {
          ...calculateBookingFinancials(10000, 15, "OTA_COLLECT"),
          reservationId: "r1",
          externalBookingId: "b1",
          channelName: "Expedia",
        },
        {
          ...calculateBookingFinancials(5000, 15, "OTA_COLLECT"),
          reservationId: "r2",
          externalBookingId: "b2",
          channelName: "Expedia",
        },
      ];

      // Expected net payout = 8400 + 4200 = 12,600
      const balanced = reconcileSettlementBatch(records, 12600);
      expect(balanced.isBalanced).toBe(true);
      expect(balanced.difference).toBe(0);

      const mismatched = reconcileSettlementBatch(records, 12000);
      expect(mismatched.isBalanced).toBe(false);
      expect(mismatched.difference).toBe(-600);
    });

    it("validates content publication against partner API capabilities", () => {
      const unsupported = publishPropertyContent("manual-import", { content: false }, {
        propertyId: "p1",
        propertyName: "Hotel Joy",
        headline: "Luxury Stay",
        description: "Boutique hotel in Jaipur",
        checkInTime: "14:00",
        checkOutTime: "11:00",
        amenities: ["WiFi", "Pool"],
        contactEmail: "info@hoteljoy.ai",
        contactPhone: "+911234567890",
        cancellationPolicyText: "Free cancellation 24h prior",
        mediaPhotos: [],
      });

      expect(unsupported.supported).toBe(false);
      expect(unsupported.published).toBe(false);
      expect(unsupported.message).toContain("does not support");
    });

    it("prevents unsolicited promotional messages over transactional OTA messaging channels", () => {
      expect(() => {
        dispatchGuestMessage("booking-com", { messaging: true }, {
          externalBookingId: "b-100",
          content: "Get 50% off your next stay by booking directly!",
          isPromotional: true,
        });
      }).toThrowError(/Violation: Unsolicited promotional messages are prohibited/);

      const draft = generatePreArrivalDraft("Rajesh Kumar", "Hotel Joy Palace", "2026-12-01", "14:00");
      expect(draft).toContain("Dear Rajesh Kumar");
      expect(draft).toContain("Standard check-in begins at 14:00");
    });
  });

  describe("Phase 2.4: Reliability, Observability & Certification", () => {
    it("redacts PII and credentials from trace payloads", () => {
      const raw = {
        action: "push_rates",
        apiKey: "secret-key-12345",
        guest_phone: "+919876543210",
        guest_email: "guest@example.com",
        propertyId: "prop-42",
        roomsCount: 2,
      };

      const redacted = redactTracePayload(raw);
      expect(redacted.apiKey).toBe("[REDACTED]");
      expect(redacted.guest_phone).toBe("[REDACTED]");
      expect(redacted.guest_email).toBe("[REDACTED]");
      expect(redacted.propertyId).toBe("prop-42");
      expect(redacted.roomsCount).toBe(2);
    });

    it("manages circuit breaker states safely during partner failure storms", () => {
      const cb: CircuitBreakerState = {
        channelSlug: "agoda",
        status: "CLOSED",
        consecutiveFailures: 0,
        failureThreshold: 3,
        cooldownPeriodMs: 60000,
      };

      expect(canExecuteViaCircuitBreaker(cb)).toBe(true);

      // Record 3 consecutive failures
      recordCircuitBreakerResult(cb, false);
      recordCircuitBreakerResult(cb, false);
      recordCircuitBreakerResult(cb, false);

      expect(cb.status).toBe("OPEN");
      expect(canExecuteViaCircuitBreaker(cb)).toBe(false);

      // Success recovers the circuit breaker
      recordCircuitBreakerResult(cb, true);
      expect(cb.status).toBe("CLOSED");
      expect(canExecuteViaCircuitBreaker(cb)).toBe(true);
    });

    it("executes disaster recovery routine and clears stale locks without data loss", () => {
      const report = executeDisasterRecoveryRoutine({
        dbConnected: true,
        staleLocksFound: 2,
        deadJobsCount: 5,
        channelsCount: 6,
      });

      expect(report.overallStatus).toBe("SUCCESS");
      expect(report.activeStaleLocksCleared).toBe(2);
      expect(report.unacknowledgedJobsRecovered).toBe(5);
      expect(report.channelsReconciled).toBe(6);
    });

    it("executes certification test suite and scores evidence pack", () => {
      const evidence = runProviderCertificationSuite("booking-com", "Booking.com Connectivity");
      expect(evidence.overallScorePct).toBe(100);
      expect(evidence.isReadyForProduction).toBe(true);
      expect(evidence.testCases.length).toBe(6);
    });
  });

  describe("Phase 2.5: AI Distribution Supervisor & Portfolio Management", () => {
    it("generates deterministic operational briefing for revenue managers without external AI", () => {
      const briefing = generateSupervisorBriefing({
        connectedChannelsCount: 7,
        failingChannelsCount: 1,
        openOverbookingCasesCount: 1,
        staleChannelsCount: 2,
        rateParityBreachesCount: 2,
        unresolvedSyncJobsCount: 4,
      });

      expect(briefing.systemHealthSummary).toContain("ATTENTION REQUIRED");
      expect(briefing.recommendations.length).toBeGreaterThanOrEqual(4);

      const overbookingRec = briefing.recommendations.find((r) => r.category === "OVERBOOKING");
      expect(overbookingRec?.severity).toBe("CRITICAL");
      expect(overbookingRec?.requiresStaffApproval).toBe(true);
    });

    it("aggregates portfolio distribution across multi-property hotel chains", () => {
      const properties = [
        {
          propertyId: "p1",
          propertyName: "Hotel Joy Jaipur",
          city: "Jaipur",
          totalRooms: 50,
          connectedChannelsCount: 6,
          healthyChannelsCount: 6,
          staleChannelsCount: 0,
          openConflictsCount: 0,
          thirtyDayGrossOtaRevenue: 1500000,
          thirtyDayDirectRevenue: 1000000,
          blendedCommissionPct: 15,
          distributionHealth: "HEALTHY" as const,
        },
        {
          propertyId: "p2",
          propertyName: "Hotel Joy Udaipur",
          city: "Udaipur",
          totalRooms: 40,
          connectedChannelsCount: 5,
          healthyChannelsCount: 4,
          staleChannelsCount: 1,
          openConflictsCount: 1,
          thirtyDayGrossOtaRevenue: 1200000,
          thirtyDayDirectRevenue: 600000,
          blendedCommissionPct: 18,
          distributionHealth: "DEGRADED" as const,
        },
      ];

      const portfolio = aggregatePortfolioDistribution("org-joy-hotels", properties);

      expect(portfolio.propertiesCount).toBe(2);
      expect(portfolio.totalRoomsInPortfolio).toBe(90);
      expect(portfolio.totalGrossRevenue).toBe(4300000); // 2.7M OTA + 1.6M Direct
      expect(portfolio.totalCommissionPaid).toBe(441000); // 225k + 216k
      expect(portfolio.directBookingRatioPct).toBe(37); // 1.6M / 4.3M ~ 37%
    });
  });
});
