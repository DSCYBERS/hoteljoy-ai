import { describe, it, expect } from "vitest";
import { generateICalFeed, parseICalFeed, type ICalEvent } from "../src/lib/ota/ical.server";
import { calculateChannelInventory, calculateChannelRate } from "../src/lib/ota/ari.server";
import { checkRateParity } from "../src/lib/ota/reconciliation.server";
import { analyzeDistributionChannels, type ChannelPerformance } from "../src/lib/ota/ai-distribution.server";
import { getConnector } from "../src/lib/ota/connectors.server";

describe("Phase 2 — OTA Distribution Hub & Channel Manager", () => {
  describe("1. Two-Way RFC 5545 iCalendar Synchronization Engine", () => {
    it("generates a valid RFC 5545 iCal feed", () => {
      const events: ICalEvent[] = [
        {
          uid: "res-101",
          summary: "Confirmed Booking - John Doe",
          startDate: "2026-12-01",
          endDate: "2026-12-05",
          description: "Deluxe Suite booking",
        },
      ];

      const ics = generateICalFeed("Hotel Joy Luxury", "Deluxe Suite", events);

      expect(ics).toContain("BEGIN:VCALENDAR");
      expect(ics).toContain("VERSION:2.0");
      expect(ics).toContain("PRODID:-//AI Hotel OS//Distribution Engine//EN");
      expect(ics).toContain("DTSTART;VALUE=DATE:20261201");
      expect(ics).toContain("DTEND;VALUE=DATE:20261205");
      expect(ics).toContain("UID:res-101");
      expect(ics).toContain("END:VCALENDAR");
    });

    it("parses an external RFC 5545 iCal stream into structured bookings", () => {
      const rawIcs = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Airbnb Inc//Hosting Calendar 1.0//EN",
        "BEGIN:VEVENT",
        "DTSTART;VALUE=DATE:20261210",
        "DTEND;VALUE=DATE:20261215",
        "UID:airbnb-reservation-9988",
        "SUMMARY:Airbnb (Not available)",
        "DESCRIPTION:Reserved by guest",
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n");

      const parsed = parseICalFeed(rawIcs);

      expect(parsed).toHaveLength(1);
      expect(parsed[0].uid).toBe("airbnb-reservation-9988");
      expect(parsed[0].startDate).toBe("2026-12-10");
      expect(parsed[0].endDate).toBe("2026-12-15");
      expect(parsed[0].summary).toBe("Airbnb (Not available)");
    });
  });

  describe("2. Canonical ARI (Availability, Rates & Inventory) Engine", () => {
    it("calculates channel availability respecting allocation limits and booked count", () => {
      // 10 total rooms, 4 booked, 1 out of order, allocation cap 4
      const result = calculateChannelInventory(10, 4, 1, 4, false);
      // Unallocated physical available = 10 - 4 - 1 = 5. Channel cap is 4, so min(5, 4) = 4
      expect(result.available).toBe(4);
      expect(result.stopSell).toBe(false);
    });

    it("enforces stop-sell and zeroes out availability when flagged or when sold out", () => {
      const soldOut = calculateChannelInventory(5, 5, 0, 5, false);
      expect(soldOut.available).toBe(0);

      const stopped = calculateChannelInventory(10, 2, 0, 8, true);
      expect(stopped.available).toBe(0);
      expect(stopped.stopSell).toBe(true);
    });

    it("calculates channel rates applying markup percentage and GST correctly", () => {
      // Base rate ₹5,000, markup +10% (5,500), 12% GST (660) -> inclusive rate = 6,160
      const rateCalc = calculateChannelRate(5000, 10, 12, true);
      expect(rateCalc.netRate).toBe(5500);
      expect(rateCalc.taxAmount).toBe(660);
      expect(rateCalc.grossRate).toBe(6160);
    });
  });

  describe("3. Rate Parity & Reconciliation Auditor", () => {
    it("flags when an OTA storefront undercuts our direct rate by >2%", () => {
      // Direct rate is 5000, OTA is selling at 4500 (10% undercut)
      const audit = checkRateParity(5000, 4500, "Booking.com");
      expect(audit.isParityViolation).toBe(true);
      expect(audit.deltaPct).toBe(-10);
      expect(audit.severity).toBe("CRITICAL");
      expect(audit.recommendation).toContain("undercutting");
    });

    it("confirms healthy parity when prices match within tolerance threshold", () => {
      // Direct rate is 5000, OTA is selling at 5050 (+1% difference)
      const audit = checkRateParity(5000, 5050, "Agoda");
      expect(audit.isParityViolation).toBe(false);
      expect(audit.severity).toBe("NONE");
    });
  });

  describe("4. AI Distribution Assistant & Channel Optimizer", () => {
    it("recommends throttling high-commission channels when hotel occupancy is high", () => {
      const channels: ChannelPerformance[] = [
        {
          connectionId: "c1",
          channelName: "Expedia",
          providerSlug: "expedia",
          commissionPct: 20,
          bookingsCount: 25,
          grossRevenue: 150000,
          commissionPaid: 30000,
          netRevenue: 120000,
          cancellationRatePct: 15,
          avgDailyRate: 6000,
          currentStopSell: false,
        },
        {
          connectionId: "c2",
          channelName: "Google Hotel Links",
          providerSlug: "google-hotel",
          commissionPct: 0,
          bookingsCount: 15,
          grossRevenue: 90000,
          commissionPaid: 0,
          netRevenue: 90000,
          cancellationRatePct: 5,
          avgDailyRate: 6000,
          currentStopSell: false,
        },
      ];

      // 85% occupancy, direct revenue 200,000
      const analysis = analyzeDistributionChannels(channels, 85, 200000);

      const expediaRec = analysis.recommendations.find((r) => r.channelName === "Expedia");
      expect(expediaRec?.action).toBe("THROTTLE");
      expect(expediaRec?.reason).toContain("High property occupancy");

      const googleRec = analysis.recommendations.find((r) => r.channelName === "Google Hotel Links");
      expect(googleRec?.action).toBe("BOOST_INVENTORY");
    });
  });

  describe("5. Certified OTA Connector Adapters", () => {
    const requiredConnectors = [
      "booking-com",
      "expedia",
      "agoda",
      "airbnb",
      "makemytrip",
      "trip-com",
      "google-hotel",
      "sandbox",
    ];

    for (const slug of requiredConnectors) {
      it(`resolves connector adapter for ${slug}`, () => {
        const connector = getConnector(slug);
        expect(connector).toBeDefined();
        expect(connector.slug).toBe(slug);
        expect(typeof connector.validate).toBe("function");
        expect(typeof connector.fetchRooms).toBe("function");
        expect(typeof connector.pullReservations).toBe("function");
      });
    }
  });
});
