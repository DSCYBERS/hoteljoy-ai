/**
 * AI HOTEL OS — DEMAND RADAR SERVER FUNCTIONS
 * Fully typed TanStack Start server functions connecting UI components to Demand Radar backend engines.
 */

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  GeoEngine,
  SourceAdapterRegistry,
  EventRegistryService,
  DemandForecastEngine,
  RevenueRecommenderService,
  AiDemandAnalystService,
  CityMetricsService,
  KnowledgeGraphService,
  DecisionCardsService,
  EventSimulatorService,
  type EventCategory,
} from "./demand";

// ---------------------------------------------------------------------------
// 1. GET DEMAND OVERVIEW DATA
// ---------------------------------------------------------------------------
export const getDemandOverviewData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        propertyId: z.string().default("prop_horizon_grand"),
        cityId: z.string().default("city_ahmedabad"),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const citySummary = CityMetricsService.getCitySummary(data.cityId);
    const allCities = CityMetricsService.listAllCitySummaries();
    const upcomingEvents = EventRegistryService.listEvents({ cityId: data.cityId });
    const alerts = RevenueRecommenderService.listAlerts(data.propertyId);
    const recommendations = RevenueRecommenderService.listRecommendations(data.propertyId);

    // Compute 30-day forecast for the selected property
    const forecastReport = DemandForecastEngine.generatePropertyForecast({
      propertyId: data.propertyId,
      propertyName: "Horizon Grand Heritage Hotel",
      cityId: data.cityId,
      sellableRooms: 80,
      hotelLat: 23.0300,
      hotelLon: 72.5800,
      horizonDays: 30,
    });

    const sources = SourceAdapterRegistry.listAdapters();

    return {
      activePropertyId: data.propertyId,
      activeCityId: data.cityId,
      citySummary,
      allCities,
      upcomingEvents,
      alerts,
      recommendations,
      forecastReport,
      sources,
    };
  });

// ---------------------------------------------------------------------------
// 2. GET CITY EXPLORER DATA
// ---------------------------------------------------------------------------
export const getCityExplorerData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        cityId: z.string().default("city_ahmedabad"),
        stateCode: z.string().optional(),
        countryCode: z.string().default("IN"),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const countries = GeoEngine.listCountries();
    const states = GeoEngine.listStates(data.countryCode);
    const cities = GeoEngine.listCities(data.stateCode);
    const selectedCity = GeoEngine.getCity(data.cityId);
    const summary = CityMetricsService.getCitySummary(data.cityId);
    const venues = GeoEngine.listVenues(data.cityId);
    const events = EventRegistryService.listEvents({ cityId: data.cityId });

    return {
      countries,
      states,
      cities,
      selectedCity,
      summary,
      venues,
      events,
    };
  });

// ---------------------------------------------------------------------------
// 3. GET EVENT DISCOVERY & CALENDAR DATA
// ---------------------------------------------------------------------------
export const getEventDiscoveryData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        cityId: z.string().optional(),
        category: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const events = EventRegistryService.listEvents({
      cityId: data.cityId,
      category: data.category as EventCategory | undefined,
      startDate: data.startDate,
      endDate: data.endDate,
    });
    const cities = GeoEngine.listCities();

    return {
      events,
      cities,
      totalCount: events.length,
    };
  });

// ---------------------------------------------------------------------------
// 4. GET SINGLE EVENT DETAIL DATA
// ---------------------------------------------------------------------------
export const getEventDetailData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        eventId: z.string(),
        propertyId: z.string().default("prop_horizon_grand"),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const event = EventRegistryService.getEvent(data.eventId);
    if (!event) {
      throw new Error(`Event '${data.eventId}' not found.`);
    }

    const venue = GeoEngine.getVenue(event.venueId);
    const catchment = GeoEngine.calculateHotelCatchment({
      propertyId: data.propertyId,
      propertyName: "Horizon Grand Heritage Hotel",
      cityId: event.cityId,
      hotelLat: 23.0300,
      hotelLon: 72.5800,
      venueId: event.venueId,
    });

    return {
      event,
      venue,
      catchment,
    };
  });

// ---------------------------------------------------------------------------
// 5. GET PROPERTY DEMAND FORECAST DATA
// ---------------------------------------------------------------------------
export const getPropertyDemandForecastData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        propertyId: z.string().default("prop_horizon_grand"),
        cityId: z.string().default("city_ahmedabad"),
        horizonDays: z.number().default(30),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const report = DemandForecastEngine.generatePropertyForecast({
      propertyId: data.propertyId,
      propertyName: "Horizon Grand Heritage Hotel",
      cityId: data.cityId,
      sellableRooms: 80,
      hotelLat: 23.0300,
      hotelLon: 72.5800,
      horizonDays: data.horizonDays,
    });

    return {
      report,
    };
  });

// ---------------------------------------------------------------------------
// 6. APPROVE REVENUE RECOMMENDATION
// ---------------------------------------------------------------------------
export const approveDemandRecommendationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        recommendationId: z.string(),
        approverUserId: z.string().default("usr_rev_manager_01"),
        approverRole: z.string().default("revenue_manager"),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const approved = RevenueRecommenderService.approveRecommendation({
      recommendationId: data.recommendationId,
      approverUserId: data.approverUserId,
      approverRole: data.approverRole,
    });

    return {
      success: true,
      recommendation: approved,
    };
  });

// ---------------------------------------------------------------------------
// 7. QUERY AI DEMAND ANALYST
// ---------------------------------------------------------------------------
export const queryAiDemandAnalystFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        query: z.string().min(2),
        propertyId: z.string().default("prop_horizon_grand"),
        cityId: z.string().default("city_ahmedabad"),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const response = AiDemandAnalystService.queryAnalyst({
      query: data.query,
      propertyId: data.propertyId,
      cityId: data.cityId,
    });

    return {
      response,
    };
  });

// ---------------------------------------------------------------------------
// 8. GET DEMAND BRIEFING DATA (DEMAND INTELLIGENCE 3.0)
// ---------------------------------------------------------------------------
export const getDemandBriefingData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        propertyId: z.string().default("prop_horizon_grand"),
        propertyName: z.string().default("Horizon Grand Heritage Hotel"),
        cityId: z.string().default("city_ahmedabad"),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const briefing = DecisionCardsService.generateDailyBriefing({
      propertyId: data.propertyId,
      propertyName: data.propertyName,
      cityId: data.cityId,
    });

    return {
      briefing,
    };
  });

// ---------------------------------------------------------------------------
// 9. GET TRAVEL KNOWLEDGE GRAPH DATA
// ---------------------------------------------------------------------------
export const getTravelKnowledgeGraphData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        propertyId: z.string().default("prop_horizon_grand"),
        propertyName: z.string().default("Horizon Grand Heritage Hotel"),
        cityId: z.string().default("city_ahmedabad"),
        hotelLat: z.number().default(23.03),
        hotelLon: z.number().default(72.58),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const graph = KnowledgeGraphService.buildKnowledgeGraph({
      propertyId: data.propertyId,
      propertyName: data.propertyName,
      cityId: data.cityId,
      hotelLat: data.hotelLat,
      hotelLon: data.hotelLon,
    });

    return {
      graph,
    };
  });

// ---------------------------------------------------------------------------
// 10. RUN EVENT-TO-REVENUE SIMULATION
// ---------------------------------------------------------------------------
export const runEventRevenueSimulationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        propertyId: z.string().default("prop_horizon_grand"),
        stayDate: z.string().default("2026-01-10"),
        totalRooms: z.number().default(80),
        baseRateCents: z.number().default(450000),
        attendanceSwingPct: z.number().min(-100).max(300).default(0),
        rateAdjustmentPct: z.number().min(-90).max(300).default(0),
        captureShareMultiplier: z.number().min(0.1).max(5.0).default(1.0),
        enforceMinStay: z.boolean().default(false),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const result = EventSimulatorService.runScenarioSimulation({
      propertyId: data.propertyId,
      stayDate: data.stayDate,
      totalRooms: data.totalRooms,
      baseRateCents: data.baseRateCents,
      attendanceSwingPct: data.attendanceSwingPct,
      rateAdjustmentPct: data.rateAdjustmentPct,
      captureShareMultiplier: data.captureShareMultiplier,
      enforceMinStay: data.enforceMinStay,
    });

    return {
      result,
    };
  });

// ---------------------------------------------------------------------------
// 11. DISMISS DECISION CARD
// ---------------------------------------------------------------------------
export const dismissDecisionCardFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        propertyId: z.string().default("prop_horizon_grand"),
        cardId: z.string(),
      })
      .parse(d ?? {})
  )
  .handler(async ({ data }) => {
    const dismissed = DecisionCardsService.dismissCard(data.propertyId, data.cardId);

    return {
      success: true,
      card: dismissed,
    };
  });
