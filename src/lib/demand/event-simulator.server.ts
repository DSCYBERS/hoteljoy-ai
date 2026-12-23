/**
 * AI HOTEL OS — DEMAND INTELLIGENCE 3.0 EVENT-TO-REVENUE SIMULATOR
 * Interactive "What-If" Scenario Simulator modeling revenue, occupancy, and risk swings.
 */

import { DemandForecastEngine } from "./forecast-engine.server";
import { EventRegistryService } from "./event-registry.server";

export interface SimulationParams {
  propertyId: string;
  stayDate: string;
  totalRooms?: number;
  baseRateCents?: number;
  attendanceSwingPct: number; // e.g. -50 to +100 (%)
  rateAdjustmentPct: number; // e.g. -20 to +60 (%)
  captureShareMultiplier?: number; // e.g. 0.5 to 2.5 (1.0 = normal)
  enforceMinStay?: boolean; // 2-night min stay filter
}

export interface SimulationResult {
  stayDate: string;
  totalRooms: number;
  parametersApplied: {
    attendanceSwingPct: number;
    rateAdjustmentPct: number;
    captureShareMultiplier: number;
    enforceMinStay: boolean;
  };
  baseline: {
    eventAttendance: number;
    unconstrainedDemandRooms: number;
    bookedRooms: number;
    occupancyPct: number;
    adrCents: number;
    revenueCents: number;
  };
  simulated: {
    eventAttendance: number;
    unconstrainedDemandRooms: number;
    bookedRooms: number;
    occupancyPct: number;
    adrCents: number;
    revenueCents: number;
  };
  delta: {
    roomNightsDelta: number;
    occupancyDeltaPct: number;
    adrDeltaCents: number;
    revenueDeltaCents: number;
    revenueLiftPct: number;
  };
  spilloverUnmetDemandRooms: number;
  riskAssessment: {
    riskTier: "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE" | "DILUTION_RISK";
    confidenceScore: number;
    narrative: string;
    quantileRange: {
      p10RevenueCents: number;
      p50RevenueCents: number;
      p90RevenueCents: number;
    };
  };
}

export class EventSimulatorService {
  /**
   * Runs an interactive What-If scenario simulation on a specified stay date.
   */
  public static runScenarioSimulation(params: SimulationParams): SimulationResult {
    const totalRooms = params.totalRooms ?? 80;
    const baseRateCents = params.baseRateCents ?? 450000; // default ₹4,500
    const captureMultiplier = params.captureShareMultiplier ?? 1.0;
    const enforceMinStay = params.enforceMinStay ?? false;

    // Retrieve baseline forecast for the target stay date
    const baselineDaily = DemandForecastEngine.calculateHotelDailyForecast({
      propertyId: params.propertyId,
      stayDate: params.stayDate,
      hotelRooms: totalRooms,
      hotelLat: 23.0338, // default demo coordinates (Ahmedabad)
      hotelLon: 72.585,
    });

    // Check relevant event on this date to estimate baseline event attendance
    const allEvents = EventRegistryService.listActiveEvents();
    const relevantEvents = allEvents.filter((e) => {
      const evStart = e.startDateTime.slice(0, 10);
      const evEnd = e.endDateTime.slice(0, 10);
      return params.stayDate >= evStart && params.stayDate <= evEnd;
    });
    const baselineAttendance = relevantEvents.reduce(
      (sum: number, e) => sum + e.attendanceCount,
      0
    );

    // Baseline metrics
    const baselineUnconstrained = baselineDaily.unconstrainedDemandRooms;
    const baselineBooked = baselineDaily.constrainedForecastRooms;
    const baselineOccupancyPct = (baselineBooked / totalRooms) * 100;
    const baselineAdrCents = baseRateCents;
    const baselineRevenueCents = baselineBooked * baselineAdrCents;

    // 1. Calculate simulated event attendance
    const attendanceMultiplier = 1 + params.attendanceSwingPct / 100;
    const simulatedAttendance = Math.max(
      0,
      Math.round(baselineAttendance * attendanceMultiplier)
    );

    // 2. Uplift adjustments
    // Event uplift is scaled by attendance change and capture share multiplier
    const rawEventUplift = baselineDaily.eventUpliftRooms * attendanceMultiplier * captureMultiplier;

    // Price elasticity: higher rate dampens demand slightly (-0.4 elasticity on uplift demand)
    const priceElasticityFactor = Math.max(0.2, 1 - (params.rateAdjustmentPct / 100) * 0.45);

    // Min-stay friction: minimum stay reduces 1-night transient demand by ~12% but secures longer stays
    const minStayFactor = enforceMinStay ? 0.88 : 1.0;

    const adjustedEventUplift = rawEventUplift * priceElasticityFactor * minStayFactor;

    // 3. Simulated unconstrained demand
    const simulatedUnconstrained = Math.round(
      baselineDaily.baseForecastRooms + adjustedEventUplift
    );

    // 4. Physical capacity constraint (max totalRooms)
    const simulatedBooked = Math.min(totalRooms, simulatedUnconstrained);
    const simulatedOccupancyPct = (simulatedBooked / totalRooms) * 100;

    // Spillover demand (turned away or unmet)
    const spilloverUnmetDemandRooms = Math.max(0, simulatedUnconstrained - totalRooms);

    // 5. Simulated ADR and Revenue
    const adrMultiplier = 1 + params.rateAdjustmentPct / 100;
    const simulatedAdrCents = Math.round(baseRateCents * adrMultiplier);
    const simulatedRevenueCents = simulatedBooked * simulatedAdrCents;

    // 6. Deltas
    const roomNightsDelta = simulatedBooked - baselineBooked;
    const occupancyDeltaPct = Number((simulatedOccupancyPct - baselineOccupancyPct).toFixed(1));
    const adrDeltaCents = simulatedAdrCents - baselineAdrCents;
    const revenueDeltaCents = simulatedRevenueCents - baselineRevenueCents;
    const revenueLiftPct = baselineRevenueCents > 0
      ? Number(((revenueDeltaCents / baselineRevenueCents) * 100).toFixed(1))
      : 0;

    // 7. Risk tier and qualitative narrative
    let riskTier: SimulationResult["riskAssessment"]["riskTier"] = "BALANCED";
    let narrative = "";

    if (params.rateAdjustmentPct > 40) {
      riskTier = "AGGRESSIVE";
      narrative = `Aggressive price surge (+${params.rateAdjustmentPct}% ADR). High revenue upside if demand materializes, but exposes property to booking resistance if competitors undercut.`;
    } else if (params.rateAdjustmentPct < -10) {
      riskTier = "DILUTION_RISK";
      narrative = `Rate dilution alert: Discounting by ${Math.abs(params.rateAdjustmentPct)}% fills rooms faster but sacrifices ₹${Math.round(Math.abs(adrDeltaCents) / 100).toLocaleString("en-IN")} ADR per room night, eroding yield.`;
    } else if (params.attendanceSwingPct < -20) {
      riskTier = "CONSERVATIVE";
      narrative = `Defensive positioning: Event turnout contracted by ${Math.abs(params.attendanceSwingPct)}%. Protecting base occupancy is prioritized over aggressive rate gains.`;
    } else {
      riskTier = "BALANCED";
      narrative = `Optimal revenue yield: Captures +${revenueLiftPct}% revenue expansion with balanced occupancy (${simulatedOccupancyPct.toFixed(0)}%) and manageable spillover.`;
    }

    // Quantile projections for simulated revenue
    const p10RevenueCents = Math.round(simulatedRevenueCents * 0.88);
    const p50RevenueCents = simulatedRevenueCents;
    const p90RevenueCents = Math.round(simulatedRevenueCents * 1.14);

    return {
      stayDate: params.stayDate,
      totalRooms,
      parametersApplied: {
        attendanceSwingPct: params.attendanceSwingPct,
        rateAdjustmentPct: params.rateAdjustmentPct,
        captureShareMultiplier: captureMultiplier,
        enforceMinStay,
      },
      baseline: {
        eventAttendance: baselineAttendance,
        unconstrainedDemandRooms: baselineUnconstrained,
        bookedRooms: baselineBooked,
        occupancyPct: Number(baselineOccupancyPct.toFixed(1)),
        adrCents: baselineAdrCents,
        revenueCents: baselineRevenueCents,
      },
      simulated: {
        eventAttendance: simulatedAttendance,
        unconstrainedDemandRooms: simulatedUnconstrained,
        bookedRooms: simulatedBooked,
        occupancyPct: Number(simulatedOccupancyPct.toFixed(1)),
        adrCents: simulatedAdrCents,
        revenueCents: simulatedRevenueCents,
      },
      delta: {
        roomNightsDelta,
        occupancyDeltaPct,
        adrDeltaCents,
        revenueDeltaCents,
        revenueLiftPct,
      },
      spilloverUnmetDemandRooms,
      riskAssessment: {
        riskTier,
        confidenceScore: baselineDaily.confidenceScore,
        narrative,
        quantileRange: {
          p10RevenueCents,
          p50RevenueCents,
          p90RevenueCents,
        },
      },
    };
  }
}
