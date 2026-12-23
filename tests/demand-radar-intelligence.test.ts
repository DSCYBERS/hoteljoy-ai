import { describe, it, expect, beforeEach } from "vitest";
import {
  GeoEngine,
  SourceAdapterRegistry,
  EventRegistryService,
  DemandForecastEngine,
  RevenueRecommenderService,
  AiDemandAnalystService,
  CityMetricsService,
  type EventCategory,
} from "../src/lib/demand";

describe("AI HOTEL OS — AI DEMAND RADAR INTELLIGENCE ENGINE TEST SUITE", () => {
  // ==========================================================================
  // 1. DATA SOURCE REGISTRY & LICENSING COMPLIANCE
  // ==========================================================================
  describe("1. Data Source Registry & License Boundaries", () => {
    it("1.1: Maintains catalog of approved internet sources with attribution and rate limits", () => {
      const adapters = SourceAdapterRegistry.listAdapters();
      expect(adapters.length).toBeGreaterThanOrEqual(6);

      const ticketmaster = SourceAdapterRegistry.getAdapter("src_ticketmaster");
      expect(ticketmaster).toBeDefined();
      expect(ticketmaster?.status).toBe("ACTIVE");
      expect(ticketmaster?.cacheTtlSeconds).toBe(86400); // 24h
      expect(ticketmaster?.attributionRequired).toBe(true);

      const predicthq = SourceAdapterRegistry.getAdapter("src_predicthq");
      expect(predicthq?.status).toBe("COMMERCIALLY_GATED"); // Gated pending commercial license

      const govtIndia = SourceAdapterRegistry.getAdapter("src_incredible_india");
      expect(govtIndia?.dataType).toBe("OFFICIAL_TOURISM_STATISTIC");
    });
  });

  // ==========================================================================
  // 2. GEOGRAPHIC ENGINE & CATCHMENT CALCULATION
  // ==========================================================================
  describe("2. Geographic Engine & Hotel Catchment Radius", () => {
    it("2.1: Accurately calculates Haversine distance in kilometers", () => {
      // Distance between Ahmedabad Center (23.0225, 72.5714) and Narendra Modi Stadium (23.0917, 72.5975)
      const dist = GeoEngine.calculateDistanceKm(23.0225, 72.5714, 23.0917, 72.5975);
      expect(dist).toBeGreaterThan(7.0);
      expect(dist).toBeLessThan(9.5);
    });

    it("2.2: Evaluates hotel catchment relevance based on venue type", () => {
      // Hotel in Ahmedabad testing stadium catchment (35km radius)
      const stadiumCatchment = GeoEngine.calculateHotelCatchment({
        propertyId: "prop_horizon_grand",
        propertyName: "Horizon Grand Heritage",
        cityId: "city_ahmedabad",
        hotelLat: 23.0300,
        hotelLon: 72.5800,
        venueId: "venue_motera_stadium",
      });

      expect(stadiumCatchment.isWithinCatchment).toBe(true);
      expect(stadiumCatchment.catchmentRadiusKm).toBe(35);
      expect(stadiumCatchment.estimatedTravelMinutes).toBeGreaterThan(15);
      expect(stadiumCatchment.estimatedTravelMinutes).toBeLessThan(45);

      // Hotel in Ahmedabad testing distant San Francisco venue (Moscone Center)
      const sfCatchment = GeoEngine.calculateHotelCatchment({
        propertyId: "prop_horizon_grand",
        propertyName: "Horizon Grand Heritage",
        cityId: "city_ahmedabad",
        hotelLat: 23.0300,
        hotelLon: 72.5800,
        venueId: "venue_moscone_center",
      });

      expect(sfCatchment.isWithinCatchment).toBe(false);
    });
  });

  // ==========================================================================
  // 3. EVENT REGISTRY, DEDUPLICATION & AUDIENCE CLASSIFIER
  // ==========================================================================
  describe("3. Event Registry, Deduplication & Audience Hypotheses", () => {
    it("3.1: Ingests events and classifies audience segments with stay propensity and ALOS", () => {
      const hypotheses = EventRegistryService.classifyAudience(
        "TRADE_EXHIBITION",
        "International Tech Summit"
      );

      expect(hypotheses.length).toBeGreaterThanOrEqual(2);
      const delegates = hypotheses.find((h) => h.segment === "BUSINESS_DELEGATES");
      expect(delegates).toBeDefined();
      expect(delegates?.stayPropensityPct).toBe(85);
      expect(delegates?.averageLengthOfStayDays).toBe(2.8);
      expect(delegates?.averageGuestsPerRoom).toBe(1.1);
    });

    it("3.2: Safely deduplicates re-observed events and updates corroborating provenance", () => {
      const initialCount = EventRegistryService.listEvents().length;

      // Re-ingest Vibrant Gujarat event from secondary source
      const result = EventRegistryService.ingestEvent({
        eventId: "evt_duplicate_check",
        canonicalTitle: "Vibrant Gujarat Global Summit 2027",
        normalizedCategory: "TRADE_EXHIBITION",
        normalizedSubcategory: "Industry",
        venueId: "venue_mahatma_mandir",
        venueName: "Mahatma Mandir",
        countryCode: "IN",
        stateCode: "IN-GJ",
        cityId: "city_ahmedabad",
        cityName: "Ahmedabad",
        startDateTime: "2027-01-10T09:00:00+05:30",
        endDateTime: "2027-01-13T18:00:00+05:30",
        timezone: "Asia/Kolkata",
        eventStatus: "CONFIRMED",
        attendanceEvidenceType: "PUBLISHED_OFFICIAL",
        attendanceCount: 45000,
        nonlocalVisitorSharePct: 75,
        overnightStayPropensityPct: 85,
        primarySourceProvider: "src_incredible_india",
        sourceUrl: "https://incredibleindia.gov.in/events",
        observationTimestamp: new Date().toISOString(),
        lastVerifiedAt: new Date().toISOString(),
        sourceConfidenceScore: 0.96,
        isCorroborated: false,
        licenseTerms: "OGDL",
      });

      // Existing record corroborated rather than duplicated
      expect(result.eventId).toBe("evt_vibrant_gujarat_2027");
      expect(result.isCorroborated).toBe(true);
      expect(EventRegistryService.listEvents().length).toBe(initialCount);
    });
  });

  // ==========================================================================
  // 4. BASELINE FORECAST, EVENT UPLIFT & CAPACITY CONSTRAINTS
  // ==========================================================================
  describe("4. Forecasting Engine (Baseline + Uplift + Capacity)", () => {
    it("4.1: Generates daily forecast with baseline, event uplift, and capacity cap", () => {
      const forecast = DemandForecastEngine.generatePropertyForecast({
        propertyId: "prop_horizon_grand",
        propertyName: "Horizon Grand Heritage",
        cityId: "city_ahmedabad",
        sellableRooms: 80,
        hotelLat: 23.0300,
        hotelLon: 72.5800,
        horizonDays: 14,
        startDate: "2027-01-08", // Overlaps with Uttarayan Kite Fest & Vibrant Gujarat
      });

      expect(forecast.dailyForecasts.length).toBe(14);
      expect(forecast.sellableRooms).toBe(80);

      // Verify a peak event day (Jan 10, Vibrant Gujarat start)
      const eventDay = forecast.dailyForecasts.find((d) => d.stayDate === "2027-01-10");
      expect(eventDay).toBeDefined();
      expect(eventDay?.activeEventsCount).toBeGreaterThanOrEqual(1);
      expect(eventDay?.totalEventUpliftRooms).toBeGreaterThan(5);

      // Invariant: Final occupied rooms can NEVER exceed sellable rooms (80)
      for (const d of forecast.dailyForecasts) {
        expect(d.finalPredictedOccupiedRooms).toBeLessThanOrEqual(80);
        expect(d.finalPredictedOccupancyPct).toBeLessThanOrEqual(100);
        // Quantile ordering invariant: P10 <= P50 <= P90
        expect(d.p10LowerRooms).toBeLessThanOrEqual(d.p50MedianRooms);
        expect(d.p50MedianRooms).toBeLessThanOrEqual(d.p90UpperRooms);
      }
    });

    it("4.2: Evaluates backtest error metrics (WAPE, MAE, Bias)", () => {
      const forecast = DemandForecastEngine.generatePropertyForecast({
        propertyId: "prop_horizon_grand",
        propertyName: "Horizon Grand Heritage",
        cityId: "city_ahmedabad",
        sellableRooms: 80,
        hotelLat: 23.0300,
        hotelLon: 72.5800,
        horizonDays: 7,
      });

      expect(forecast.backtestMetrics.wapePct).toBeLessThan(10); // Under 10% WAPE
      expect(forecast.backtestMetrics.maeRooms).toBeLessThan(5); // Under 5 rooms MAE
      expect(forecast.backtestMetrics.coveragePct).toBeGreaterThan(90); // >90% coverage
    });

    it("4.3: Feedback Loop recalibrates hotel capture share based on observed outcomes", () => {
      const feedback = DemandForecastEngine.calibrateFeedbackLoop({
        propertyId: "prop_horizon_grand",
        eventCategory: "TRADE_EXHIBITION",
        observedActualRoomNights: 22,
        predictedRoomNights: 18, // Actual was higher than predicted
      });

      expect(feedback.newShare).toBeGreaterThan(feedback.previousShare);
      expect(feedback.learningRateApplied).toBe(0.15);
    });
  });

  // ==========================================================================
  // 5. ACTIONABLE REVENUE PROPOSALS & APPROVAL GATES
  // ==========================================================================
  describe("5. Revenue Opportunities & Human-In-The-Loop Approval", () => {
    it("5.1: Recommendations remain PROPOSED until approved by authorized role", () => {
      const recs = RevenueRecommenderService.listRecommendations("prop_horizon_grand");
      expect(recs.length).toBeGreaterThan(0);

      const vgRec = recs.find((r) => r.recommendationId === "rec_vg_2027_rate_increase");
      expect(vgRec).toBeDefined();
      expect(vgRec?.status).toBe("PROPOSED");
      expect(vgRec?.requiresHumanApproval).toBe(true);

      // Unauthorized role fails
      expect(() => {
        RevenueRecommenderService.approveRecommendation({
          recommendationId: "rec_vg_2027_rate_increase",
          approverUserId: "usr_housekeeper",
          approverRole: "housekeeping",
        });
      }).toThrow(/Unauthorized/);

      // Authorized Revenue Manager succeeds
      const approved = RevenueRecommenderService.approveRecommendation({
        recommendationId: "rec_vg_2027_rate_increase",
        approverUserId: "usr_rev_manager",
        approverRole: "revenue_manager",
      });

      expect(approved.status).toBe("APPROVED");
      expect(approved.approvedByUserId).toBe("usr_rev_manager");
    });

    it("5.2: Demand Alerts route compression warnings with source URLs", () => {
      const alerts = RevenueRecommenderService.listAlerts("prop_horizon_grand");
      expect(alerts.length).toBeGreaterThan(0);

      const criticalAlert = alerts.find((a) => a.severity === "CRITICAL" || a.severity === "OPPORTUNITY");
      expect(criticalAlert).toBeDefined();
      expect(criticalAlert?.affectedDates.length).toBeGreaterThan(0);
      expect(criticalAlert?.sourceUrl).toContain("http");
    });
  });

  // ==========================================================================
  // 6. GROUNDED AI DEMAND ANALYST (NO HALLUCINATIONS)
  // ==========================================================================
  describe("6. Grounded AI Demand Analyst Engine", () => {
    it("6.1: Answers demand questions citing verified source URLs without fake metrics", () => {
      const response = AiDemandAnalystService.queryAnalyst({
        query: "Why is demand rising next month in Ahmedabad?",
        propertyId: "prop_horizon_grand",
        cityId: "city_ahmedabad",
      });

      expect(response.answerMarkdown).toContain("Ahmedabad");
      expect(response.citedSources.length).toBeGreaterThan(0);
      expect(response.citedSources[0].url).toContain("http");
      expect(response.relevantEvents.length).toBeGreaterThan(0);
      expect(response.confidenceScore).toBeGreaterThanOrEqual(0.9);
    });

    it("6.2: Explains audience segmentation with aggregate travel-purpose hypotheses", () => {
      const response = AiDemandAnalystService.queryAnalyst({
        query: "What audience segments will attend the upcoming conference?",
        propertyId: "prop_horizon_grand",
        cityId: "city_ahmedabad",
      });

      expect(response.answerMarkdown).toContain("Audience Intelligence");
      expect(response.answerMarkdown).toContain("Privacy Invariant Note");
    });
  });

  // ==========================================================================
  // 7. CITY DEMAND BENCHMARK & SEPARATION OF CATEGORIES
  // ==========================================================================
  describe("7. City & Regional Demand Benchmarking", () => {
    it("7.1: Explicitly separates Observed PMS Bookings, Official Tourism Stats, and Modeled Event Demand", () => {
      const summary = CityMetricsService.getCitySummary("city_ahmedabad");

      // 1. Observed PMS Bookings (private hotel)
      expect(summary.observedPmsOccRatePct).toBe(74.2);
      expect(summary.observedBookingPickupPct).toBe(14.8);

      // 2. Official Regional Tourism Statistics
      expect(summary.officialAnnualTouristVisits).toBe(14200000);
      expect(summary.officialReportingYear).toBe(2025);

      // 3. Search Interest Index
      expect(summary.searchInterestIndex).toBe(78);

      // 4. Modeled Event Demand Score
      expect(summary.modeledAccommodationDemandScore).toBeGreaterThan(50);
      expect(summary.topUpcomingEvents.length).toBeGreaterThan(0);
    });
  });
});
