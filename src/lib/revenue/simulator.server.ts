// Pricing Simulator Engine — Phase 3
// What-if pricing simulation, net revenue contribution, commission impact, and elasticity sensitivity.

export interface SimulationInput {
  roomTypeId: string;
  stayDate: string;
  currentRate: number;
  candidateRate: number;
  assumedOccupancyPct: number;
  commissionRatePct: number;
  totalRoomsOfCategory?: number;
  priceFloor?: number;
  priceCeiling?: number;
}

export interface SensitivityPoint {
  rateOffsetPct: number;
  simulatedRate: number;
  expectedRoomsSold: number;
  projectedGross: number;
  projectedNetContribution: number;
}

export interface SimulationResult {
  roomTypeId: string;
  stayDate: string;
  currentRate: number;
  candidateRate: number;
  rateDeltaAmount: number;
  rateDeltaPct: number;
  assumedRoomsSold: number;
  projectedGrossRevenue: number;
  projectedCommissionPaid: number;
  projectedNetContribution: number;
  currentNetContribution: number;
  netMarginDelta: number;
  isFloorViolated: boolean;
  isCeilingViolated: boolean;
  sensitivity: SensitivityPoint[];
}

/**
 * Simulates financial outcome of a candidate rate against commission rates and occupancy assumptions.
 */
export function simulatePricingScenario(input: SimulationInput): SimulationResult {
  const roomsCount = input.totalRoomsOfCategory ?? 20;
  const assumedSold = Math.max(1, Math.round(roomsCount * (input.assumedOccupancyPct / 100)));

  const deltaAmount = input.candidateRate - input.currentRate;
  const deltaPct = input.currentRate > 0 ? Number(((deltaAmount / input.currentRate) * 100).toFixed(1)) : 0;

  // Candidate projection
  const projectedGross = input.candidateRate * assumedSold;
  const projectedCommission = Math.round(projectedGross * (input.commissionRatePct / 100));
  const projectedNet = projectedGross - projectedCommission;

  // Baseline comparison
  const currentGross = input.currentRate * assumedSold;
  const currentCommission = Math.round(currentGross * (input.commissionRatePct / 100));
  const currentNet = currentGross - currentCommission;

  const netDelta = projectedNet - currentNet;

  const isFloorViolated = input.priceFloor != null && input.candidateRate < input.priceFloor;
  const isCeilingViolated = input.priceCeiling != null && input.candidateRate > input.priceCeiling;

  // Sensitivity analysis: price elasticity curve (-15%, -10%, 0%, +10%, +15%)
  // Standard hotel room demand elasticity is approx -1.2 (10% rate increase -> ~12% volume drop)
  const sensitivity: SensitivityPoint[] = [-15, -10, 0, 10, 15].map((offset) => {
    const simRate = Math.round(input.candidateRate * (1 + offset / 100));
    const demandMultiplier = 1 - (offset / 100) * 1.2;
    const simSold = Math.max(1, Math.min(roomsCount, Math.round(assumedSold * demandMultiplier)));
    const gross = simRate * simSold;
    const comm = Math.round(gross * (input.commissionRatePct / 100));
    return {
      rateOffsetPct: offset,
      simulatedRate: simRate,
      expectedRoomsSold: simSold,
      projectedGross: gross,
      projectedNetContribution: gross - comm,
    };
  });

  return {
    roomTypeId: input.roomTypeId,
    stayDate: input.stayDate,
    currentRate: input.currentRate,
    candidateRate: input.candidateRate,
    rateDeltaAmount: deltaAmount,
    rateDeltaPct: deltaPct,
    assumedRoomsSold: assumedSold,
    projectedGrossRevenue: projectedGross,
    projectedCommissionPaid: projectedCommission,
    projectedNetContribution: projectedNet,
    currentNetContribution: currentNet,
    netMarginDelta: netDelta,
    isFloorViolated,
    isCeilingViolated,
    sensitivity,
  };
}
