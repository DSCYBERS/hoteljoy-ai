/**
 * Phase 13 V2: Labor Cost Intelligence 2.0 & Staffing Cost Scenario Lab
 * Simulates labor budgets under occupancy surges and banquet events without mutating live rosters.
 */

export interface LaborCostScenario {
  id: string;
  tenantId: string;
  propertyId: string;
  scenarioName: string;
  baselinePeriod: string;
  occupancySurgePercentage: number; // e.g. +20%
  addedBanquetCovers: number;
  projectedCostMinorUnits: number;
  baselineCostMinorUnits: number;
  costDeltaMinorUnits: number;
  overtimeRiskHours: number;
  recommendedReliefStaffCount: number;
  lcporMinorUnits: number; // Labor Cost Per Occupied Room
  simulationNotes: string;
  createdAt: string;
}

export class LaborCostScenarioLabService {
  private scenarios: Map<string, LaborCostScenario> = new Map();

  public reset(): void {
    this.scenarios.clear();
  }

  public runScenarioSimulation(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    scenarioName: string;
    baselinePeriod: string;
    occupiedRooms: number;
    baselineLaborCostMinorUnits: number;
    occupancySurgePercentage?: number;
    addedBanquetCovers?: number;
    averageHourlyRateMinorUnits?: number;
  }): LaborCostScenario {
    const surge = params.occupancySurgePercentage || 0;
    const covers = params.addedBanquetCovers || 0;
    const rate = params.averageHourlyRateMinorUnits || 25000; // default ₹250 / hr

    // Model extra hours needed
    const extraRoomHours = Math.round(((params.occupiedRooms * (surge / 100)) / 15) * 8); // 1 maid per 15 rooms
    const extraBanquetHours = Math.round((covers / 20) * 6); // 1 server per 20 covers for 6h banquet

    const totalExtraHours = extraRoomHours + extraBanquetHours;
    const costDelta = totalExtraHours * rate;
    const projectedTotalCost = params.baselineLaborCostMinorUnits + costDelta;

    const projectedRooms = Math.round(params.occupiedRooms * (1 + surge / 100));
    const lcpor = projectedRooms > 0 ? Math.round(projectedTotalCost / projectedRooms) : 0;

    const scenario: LaborCostScenario = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      scenarioName: params.scenarioName,
      baselinePeriod: params.baselinePeriod,
      occupancySurgePercentage: surge,
      addedBanquetCovers: covers,
      projectedCostMinorUnits: projectedTotalCost,
      baselineCostMinorUnits: params.baselineLaborCostMinorUnits,
      costDeltaMinorUnits: costDelta,
      overtimeRiskHours: totalExtraHours > 40 ? totalExtraHours - 40 : 0,
      recommendedReliefStaffCount: Math.ceil(totalExtraHours / 8),
      lcporMinorUnits: lcpor,
      simulationNotes: `Sandboxed simulation: ${totalExtraHours} additional staff hours required under +${surge}% occupancy & ${covers} covers.`,
      createdAt: new Date().toISOString(),
    };

    this.scenarios.set(params.id, scenario);
    return scenario;
  }

  public getScenario(id: string): LaborCostScenario | undefined {
    return this.scenarios.get(id);
  }
}

export const laborCostScenarioLab = new LaborCostScenarioLabService();
