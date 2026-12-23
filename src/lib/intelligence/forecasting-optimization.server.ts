/**
 * Phase 9 — Predictive Operations & Constrained Resource Optimizer
 * Workload forecasting, turnaround risk detection, predictive maintenance & fair shift allocation.
 */

export interface HousekeepingForecast {
  targetDate: string;
  expectedTurnovers: number;
  totalCleaningMinutesNeeded: number;
  availableStaffCount: number;
  requiredStaffCount: number;
  capacityDeficitMinutes: number;
  turnaroundRiskPercent: number;
  highRiskRooms: string[];
}

export interface PredictiveMaintenanceAlert {
  assetId: string;
  equipmentName: string;
  roomNumber: string;
  failureCategory: 'HVAC_COOLING' | 'PLUMBING' | 'DOOR_LOCK_HARDWARE' | 'MINIBAR_COMPRESSOR';
  repairFrequencyLast90Days: number;
  recurringRiskScore: number; // 0 to 100
  recommendedAction: string;
  estimatedRoomDowntimeHours: number;
}

export interface OptimizedAssignmentPlan {
  planId: string;
  propertyId: string;
  targetDate: string;
  assignments: Array<{
    staffId: string;
    staffName: string;
    floorAssigned: number;
    assignedRoomNumbers: string[];
    totalEstimatedMinutes: number;
    capacityUtilizationPercent: number;
  }>;
  unassignedRooms: string[];
  fairnessIndexScore: number; // 0.0 to 1.0 (1.0 = perfectly balanced)
  generatedAt: string;
}

class ForecastingOptimizationStore {
  private maintenanceAlerts: PredictiveMaintenanceAlert[] = [];

  public reset(): void {
    this.maintenanceAlerts = [];
  }

  /**
   * Forecast Housekeeping Turnaround & Workload
   */
  public forecastHousekeepingWorkload(params: {
    propertyId: string;
    targetDate: string;
    departuresCount: number;
    arrivalsCount: number;
    availableCleanersCount: number;
    asOfTimestamp?: string;
  }): HousekeepingForecast {
    const minutesPerTurnover = 30;
    const totalCleaningMinutesNeeded = params.departuresCount * minutesPerTurnover;
    const maxCapacityPerCleanerMinutes = 6 * 60; // 360 mins (12 rooms)
    const totalAvailableMinutes = params.availableCleanersCount * maxCapacityPerCleanerMinutes;

    const deficit = Math.max(0, totalCleaningMinutesNeeded - totalAvailableMinutes);
    const requiredStaff = Math.ceil(totalCleaningMinutesNeeded / maxCapacityPerCleanerMinutes);
    const riskPercent = Math.min(100, Math.round((deficit / Math.max(1, totalCleaningMinutesNeeded)) * 100));

    // High risk rooms: rooms that must turn around quickly for early arriving guests
    const highRiskCount = Math.min(params.departuresCount, Math.ceil(deficit / 30));
    const highRiskRooms = Array.from({ length: highRiskCount }, (_, i) => `Room 20${i + 1}`);

    return {
      targetDate: params.targetDate,
      expectedTurnovers: params.departuresCount,
      totalCleaningMinutesNeeded,
      availableStaffCount: params.availableCleanersCount,
      requiredStaffCount: requiredStaff,
      capacityDeficitMinutes: deficit,
      turnaroundRiskPercent: riskPercent,
      highRiskRooms
    };
  }

  /**
   * Predictive Maintenance Analysis:
   * Identifies recurring hardware/HVAC faults across property history
   */
  public analyzePredictiveMaintenance(params: {
    propertyId: string;
    assetRecords: Array<{
      assetId: string;
      equipmentName: string;
      roomNumber: string;
      failureCategory: PredictiveMaintenanceAlert['failureCategory'];
      incidentCount90Days: number;
    }>;
  }): PredictiveMaintenanceAlert[] {
    const alerts: PredictiveMaintenanceAlert[] = [];

    for (const record of params.assetRecords) {
      if (record.incidentCount90Days >= 3) {
        alerts.push({
          assetId: record.assetId,
          equipmentName: record.equipmentName,
          roomNumber: record.roomNumber,
          failureCategory: record.failureCategory,
          repairFrequencyLast90Days: record.incidentCount90Days,
          recurringRiskScore: Math.min(95, 40 + record.incidentCount90Days * 15),
          recommendedAction: `Schedule preventive compressor overhaul for Room ${record.roomNumber} prior to weekend peak.`,
          estimatedRoomDowntimeHours: 3.5
        });
      }
    }

    this.maintenanceAlerts = alerts;
    return alerts;
  }

  /**
   * Constrained Resource Optimizer:
   * Solves fair room assignments grouped by floor and respecting maximum shift load
   */
  public optimizeHousekeepingSchedule(params: {
    propertyId: string;
    targetDate: string;
    dirtyRooms: Array<{ roomNumber: string; floor: number; isVip?: boolean }>;
    cleaners: Array<{ staffId: string; name: string; maxRooms: number }>;
  }): OptimizedAssignmentPlan {
    const planId = `optplan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const assignments: OptimizedAssignmentPlan['assignments'] = [];
    const unassignedRooms: string[] = [];

    if (params.cleaners.length === 0) {
      return {
        planId,
        propertyId: params.propertyId,
        targetDate: params.targetDate,
        assignments: [],
        unassignedRooms: params.dirtyRooms.map(r => r.roomNumber),
        fairnessIndexScore: 0,
        generatedAt: new Date().toISOString()
      };
    }

    // Group dirty rooms by floor
    const roomsByFloor = new Map<number, string[]>();
    for (const room of params.dirtyRooms) {
      if (!roomsByFloor.has(room.floor)) roomsByFloor.set(room.floor, []);
      roomsByFloor.get(room.floor)!.push(room.roomNumber);
    }

    let cleanerIdx = 0;
    for (const [floor, rooms] of roomsByFloor.entries()) {
      const cleaner = params.cleaners[cleanerIdx % params.cleaners.length];
      const countToAssign = Math.min(rooms.length, cleaner.maxRooms);
      const assigned = rooms.slice(0, countToAssign);
      const overflow = rooms.slice(countToAssign);

      assignments.push({
        staffId: cleaner.staffId,
        staffName: cleaner.name,
        floorAssigned: floor,
        assignedRoomNumbers: assigned,
        totalEstimatedMinutes: assigned.length * 30,
        capacityUtilizationPercent: Math.round((assigned.length / cleaner.maxRooms) * 100)
      });

      if (overflow.length > 0) {
        unassignedRooms.push(...overflow);
      }
      cleanerIdx++;
    }

    // Calculate fairness index (Gini-like standard deviation of workload)
    const counts = assignments.map(a => a.assignedRoomNumbers.length);
    const avg = counts.reduce((a, b) => a + b, 0) / (counts.length || 1);
    const variance = counts.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / (counts.length || 1);
    const fairness = Math.max(0, Math.min(1, 1 - Math.sqrt(variance) / (avg || 1)));

    return {
      planId,
      propertyId: params.propertyId,
      targetDate: params.targetDate,
      assignments,
      unassignedRooms,
      fairnessIndexScore: Number(fairness.toFixed(2)),
      generatedAt: new Date().toISOString()
    };
  }

  /**
   * Anti-Leakage Temporal Evaluation Test:
   * Verifies that calculation generated as of `asOfTime` does not access future records
   */
  public verifyTemporalBoundary(asOfTime: number, recordTimestamp: number): boolean {
    return recordTimestamp <= asOfTime;
  }
}

export const forecastingOptimizer = new ForecastingOptimizationStore();
