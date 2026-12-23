// AI HOTEL OS — PHASE 7 V2
// Migration Dry-Run Digital Twin: In-Memory Shadow Simulation Engine

export interface DigitalTwinSimulationResult {
  simulationId: string;
  propertyId: string;
  simulationDatesCount: number;
  totalSimulatedArrivals: number;
  totalSimulatedDepartures: number;
  peakOccupancyPercentage: number;
  roomConflictCount: number;
  status: 'SIMULATION_SUCCESS' | 'CONFLICTS_DETECTED';
  anomalies: string[];
  simulatedAt: string;
}

export class MigrationDryrunDigitaltwinService {
  private static simulations: Map<string, DigitalTwinSimulationResult> = new Map();

  public static reset(): void {
    this.simulations.clear();
  }

  /**
   * Run in-memory digital twin simulation across proposed reservations and room inventory
   */
  public static runSimulation(params: {
    propertyId: string;
    totalRooms: number;
    reservations: Array<{
      id: string;
      roomType: string;
      checkInDate: string;
      checkOutDate: string;
      status: string;
    }>;
  }): DigitalTwinSimulationResult {
    const simulationId = `twin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const anomalies: string[] = [];

    // Track simulated daily occupancy
    const dailyOccupancy: Map<string, number> = new Map();
    let totalArrivals = 0;
    let totalDepartures = 0;
    let roomConflictCount = 0;

    for (const res of params.reservations) {
      if (res.status === 'CANCELLED') continue;

      totalArrivals++;
      totalDepartures++;

      // Iterate dates
      const start = new Date(res.checkInDate);
      const end = new Date(res.checkOutDate);

      for (let dt = new Date(start); dt < end; dt.setDate(dt.getDate() + 1)) {
        const dStr = dt.toISOString().split('T')[0];
        const currentOcc = (dailyOccupancy.get(dStr) || 0) + 1;
        dailyOccupancy.set(dStr, currentOcc);

        if (currentOcc > params.totalRooms) {
          roomConflictCount++;
          anomalies.push(`Date ${dStr} exceeds total room capacity (${currentOcc}/${params.totalRooms})`);
        }
      }
    }

    let maxOcc = 0;
    for (const occ of dailyOccupancy.values()) {
      if (occ > maxOcc) maxOcc = occ;
    }

    const peakOccupancyPercentage =
      params.totalRooms > 0 ? Math.round((maxOcc / params.totalRooms) * 100) : 0;

    const result: DigitalTwinSimulationResult = {
      simulationId,
      propertyId: params.propertyId,
      simulationDatesCount: dailyOccupancy.size,
      totalSimulatedArrivals: totalArrivals,
      totalSimulatedDepartures: totalDepartures,
      peakOccupancyPercentage,
      roomConflictCount,
      status: roomConflictCount === 0 ? 'SIMULATION_SUCCESS' : 'CONFLICTS_DETECTED',
      anomalies,
      simulatedAt: new Date().toISOString(),
    };

    this.simulations.set(simulationId, result);
    return result;
  }

  public static getSimulation(simulationId: string): DigitalTwinSimulationResult | undefined {
    return this.simulations.get(simulationId);
  }
}
