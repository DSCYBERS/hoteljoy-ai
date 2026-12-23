/**
 * AI HOTEL OS — DEMAND INTELLIGENCE 3.0 TEST SUITE
 * Verifies Knowledge Graph generation, Executive Briefing & Decision Cards,
 * and the What-If Event-to-Revenue Simulator Engine.
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  KnowledgeGraphService,
  DecisionCardsService,
  EventSimulatorService,
  RevenueRecommenderService,
  EventRegistryService,
} from "../src/lib/demand";

describe("Demand Intelligence 3.0 Engine", () => {
  const propertyId = "prop_test_horizon_3";
  const propertyName = "Test Horizon Grand";
  const cityId = "city_ahmedabad";
  const hotelLat = 23.0338;
  const hotelLon = 72.585;

  beforeEach(() => {
    // Ensure clean state if necessary
  });

  describe("1. Travel Knowledge Graph", () => {
    it("should build complete knowledge graph snapshot with all entity types", () => {
      const graph = KnowledgeGraphService.buildKnowledgeGraph({
        propertyId,
        propertyName,
        cityId,
        hotelLat,
        hotelLon,
      });

      expect(graph).toBeDefined();
      expect(graph.nodes.length).toBeGreaterThan(10);
      expect(graph.edges.length).toBeGreaterThan(15);
      expect(graph.generatedAt).toBeDefined();

      const nodeTypes = new Set(graph.nodes.map((n) => n.type));
      expect(nodeTypes.has("EVENT")).toBe(true);
      expect(nodeTypes.has("VENUE")).toBe(true);
      expect(nodeTypes.has("CITY")).toBe(true);
      expect(nodeTypes.has("HOTEL")).toBe(true);
      expect(nodeTypes.has("STAY_DATE")).toBe(true);
      expect(nodeTypes.has("AUDIENCE_SEGMENT")).toBe(true);
      expect(nodeTypes.has("RECOMMENDATION")).toBe(true);
    });

    it("should include valid relationships and distance-attenuated edge weights", () => {
      const graph = KnowledgeGraphService.buildKnowledgeGraph({
        propertyId,
        propertyName,
        cityId,
        hotelLat,
        hotelLon,
      });

      const relationships = new Set(graph.edges.map((e) => e.relationship));
      expect(relationships.has("LOCATED_IN")).toBe(true);
      expect(relationships.has("HOSTED_AT")).toBe(true);
      expect(relationships.has("AFFECTS_CATCHMENT")).toBe(true);
      expect(relationships.has("INFLUENCES_STAY_DATE")).toBe(true);
      expect(relationships.has("DRAWS_AUDIENCE")).toBe(true);
      expect(relationships.has("TRIGGERS_ACTION")).toBe(true);

      // Check distance weight on catchment edge
      const catchmentEdges = graph.edges.filter((e) => e.relationship === "AFFECTS_CATCHMENT");
      expect(catchmentEdges.length).toBeGreaterThan(0);
      for (const edge of catchmentEdges) {
        expect(edge.weight).toBeGreaterThan(0);
        expect(edge.weight).toBeLessThanOrEqual(1.0);
      }
    });
  });

  describe("2. Executive Daily Briefing & One-Click Decision Cards", () => {
    it("should generate executive briefing with top opportunities and key risks answering core query", () => {
      const briefing = DecisionCardsService.generateDailyBriefing({
        propertyId,
        propertyName,
        cityId,
      });

      expect(briefing.propertyId).toBe(propertyId);
      expect(briefing.executiveSummary).toContain("Ahmedabad");
      expect(briefing.topOpportunities.length).toBeGreaterThanOrEqual(1);
      expect(briefing.keyRisks.length).toBeGreaterThanOrEqual(1);
      expect(briefing.horizonOutlookSummary.next30DaysPeakOccupancyPct).toBeGreaterThan(0);
      expect(briefing.horizonOutlookSummary.highestDemandStayDate).toBeDefined();

      // Check first opportunity card structure
      const card = briefing.topOpportunities[0];
      expect(card.type).toBe("OPPORTUNITY");
      expect(card.headline).toBeDefined();
      expect(card.whatChanged).toBeDefined();
      expect(card.whyItMatters).toBeDefined();
      expect(card.datesAffected.length).toBeGreaterThan(0);
      expect(card.expectedImpact.roomNightsDelta).toBeDefined();
      expect(card.expectedImpact.revenueLiftEstimate).toBeDefined();
      expect(card.evidenceAndConfidence.sourceName).toBeDefined();
      expect(card.evidenceAndConfidence.confidenceScore).toBeGreaterThanOrEqual(0.7);
      expect(card.recommendedAction.currentSetting).toBeDefined();
      expect(card.recommendedAction.proposedSetting).toBeDefined();
    });

    it("should allow dismissing a decision card and retain dismissed status", () => {
      const briefing = DecisionCardsService.generateDailyBriefing({
        propertyId,
        propertyName,
        cityId,
      });

      const targetCard = briefing.topOpportunities[0];
      const dismissed = DecisionCardsService.dismissCard(propertyId, targetCard.cardId);

      expect(dismissed).toBeDefined();
      expect(dismissed?.status).toBe("DISMISSED");

      // Refetch briefing and ensure status is DISMISSED
      const updatedBriefing = DecisionCardsService.generateDailyBriefing({
        propertyId,
        propertyName,
        cityId,
      });

      const updatedCard = updatedBriefing.topOpportunities.find((c) => c.cardId === targetCard.cardId);
      expect(updatedCard?.status).toBe("DISMISSED");
    });
  });

  describe("3. Interactive Event-to-Revenue Simulator", () => {
    const stayDate = "2027-01-10";

    it("should simulate neutral scenario accurately matching baseline forecast", () => {
      const result = EventSimulatorService.runScenarioSimulation({
        propertyId,
        stayDate,
        totalRooms: 80,
        baseRateCents: 450000,
        attendanceSwingPct: 0,
        rateAdjustmentPct: 0,
        captureShareMultiplier: 1.0,
        enforceMinStay: false,
      });

      expect(result.stayDate).toBe(stayDate);
      expect(result.totalRooms).toBe(80);
      expect(result.baseline.eventAttendance).toBeGreaterThan(0);
      expect(result.simulated.eventAttendance).toBe(result.baseline.eventAttendance);
      expect(result.delta.roomNightsDelta).toBe(0);
      expect(result.delta.revenueDeltaCents).toBe(0);
      expect(result.delta.revenueLiftPct).toBe(0);
      expect(result.riskAssessment.riskTier).toBe("BALANCED");
    });

    it("should increase simulated revenue when attendance and rates increase moderately", () => {
      const result = EventSimulatorService.runScenarioSimulation({
        propertyId,
        stayDate,
        totalRooms: 80,
        baseRateCents: 450000,
        attendanceSwingPct: 20,
        rateAdjustmentPct: 25,
        captureShareMultiplier: 1.1,
        enforceMinStay: false,
      });

      expect(result.simulated.adrCents).toBeGreaterThan(result.baseline.adrCents);
      expect(result.simulated.revenueCents).toBeGreaterThan(result.baseline.revenueCents);
      expect(result.delta.revenueDeltaCents).toBeGreaterThan(0);
      expect(result.delta.revenueLiftPct).toBeGreaterThan(0);
      expect(result.simulated.bookedRooms).toBeLessThanOrEqual(80);
    });

    it("should enforce physical capacity limit of 80 rooms even with huge demand surge", () => {
      const result = EventSimulatorService.runScenarioSimulation({
        propertyId,
        stayDate,
        totalRooms: 80,
        baseRateCents: 450000,
        attendanceSwingPct: 150, // +150% attendance surge
        rateAdjustmentPct: 10,
        captureShareMultiplier: 2.0,
      });

      expect(result.simulated.bookedRooms).toBe(80);
      expect(result.simulated.occupancyPct).toBe(100);
      expect(result.simulated.unconstrainedDemandRooms).toBeGreaterThan(80);
      expect(result.spilloverUnmetDemandRooms).toBe(
        result.simulated.unconstrainedDemandRooms - 80
      );
    });

    it("should flag AGGRESSIVE risk tier when rate surge exceeds 40%", () => {
      const result = EventSimulatorService.runScenarioSimulation({
        propertyId,
        stayDate,
        totalRooms: 80,
        baseRateCents: 450000,
        attendanceSwingPct: 0,
        rateAdjustmentPct: 50,
      });

      expect(result.riskAssessment.riskTier).toBe("AGGRESSIVE");
      expect(result.riskAssessment.narrative).toContain("Aggressive price surge");
    });

    it("should flag DILUTION_RISK when discounting rates by more than 10%", () => {
      const result = EventSimulatorService.runScenarioSimulation({
        propertyId,
        stayDate,
        totalRooms: 80,
        baseRateCents: 450000,
        attendanceSwingPct: 0,
        rateAdjustmentPct: -15,
      });

      expect(result.riskAssessment.riskTier).toBe("DILUTION_RISK");
      expect(result.riskAssessment.narrative).toContain("Rate dilution alert");
    });

    it("should evaluate quantile revenue range strictly adhering to P10 < P50 < P90", () => {
      const result = EventSimulatorService.runScenarioSimulation({
        propertyId,
        stayDate,
        totalRooms: 80,
        baseRateCents: 450000,
        attendanceSwingPct: 10,
        rateAdjustmentPct: 20,
      });

      const { p10RevenueCents, p50RevenueCents, p90RevenueCents } =
        result.riskAssessment.quantileRange;

      expect(p10RevenueCents).toBeLessThan(p50RevenueCents);
      expect(p50RevenueCents).toBeLessThan(p90RevenueCents);
      expect(p50RevenueCents).toBe(result.simulated.revenueCents);
    });
  });
});
