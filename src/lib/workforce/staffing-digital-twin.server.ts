/**
 * Phase 13 V2: Workforce Coverage Digital Twin & Predictive Shortage Signals
 * Derives real department coverage and shortages using actual event telemetry.
 */

export type TwinHorizon = 'NEXT_4_HOURS' | 'NEXT_SHIFT' | 'NEXT_DAY' | 'NEXT_7_DAYS' | 'NEXT_14_DAYS' | 'NEXT_30_DAYS';

export interface DepartmentStaffingState {
  department: string;
  scheduledCount: number;
  verifiedPresentCount: number;
  onBreakCount: number;
  forecastDemandCount: number;
  shortageCount: number;
  coverageRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  missingSkillGaps: string[];
}

export interface StaffingTwinSnapshot {
  id: string;
  tenantId: string;
  propertyId: string;
  horizon: TwinHorizon;
  capturedAt: string;
  departments: DepartmentStaffingState[];
  overallRiskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export class StaffingDigitalTwinService {
  private snapshots: Map<string, StaffingTwinSnapshot> = new Map();

  public reset(): void {
    this.snapshots.clear();
  }

  /**
   * Generates a digital twin snapshot for a property and horizon based on actual operational events.
   * Invariant: A scheduled worker is NEVER presented as verified present without clock-in evidence.
   */
  public generateSnapshot(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    horizon: TwinHorizon;
    scheduledStaff: Array<{ employeeId: string; department: string; skills: string[] }>;
    verifiedClockedPunches: Array<{ employeeId: string; department: string; isOnBreak?: boolean }>;
    departmentWorkloadDemands: Array<{ department: string; requiredCount: number; criticalSkills?: string[] }>;
  }): StaffingTwinSnapshot {
    const clockedSet = new Set(params.verifiedClockedPunches.map((p) => p.employeeId));
    const breakSet = new Set(params.verifiedClockedPunches.filter((p) => p.isOnBreak).map((p) => p.employeeId));

    const departments: DepartmentStaffingState[] = [];
    let overallRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';

    for (const demand of params.departmentWorkloadDemands) {
      const scheduledInDept = params.scheduledStaff.filter((s) => s.department === demand.department);
      const scheduledCount = scheduledInDept.length;

      // Verified present count ONLY counts those with active verified clocked punches
      const verifiedPresentInDept = params.verifiedClockedPunches.filter((p) => p.department === demand.department);
      const verifiedPresentCount = verifiedPresentInDept.length;
      const onBreakCount = verifiedPresentInDept.filter((p) => p.isOnBreak).length;

      const effectivePresent = verifiedPresentCount - onBreakCount;
      const shortageCount = Math.max(0, demand.requiredCount - effectivePresent);

      // Check skill gaps
      const activeSkills = new Set<string>();
      for (const worker of scheduledInDept) {
        if (clockedSet.has(worker.employeeId)) {
          worker.skills.forEach((sk) => activeSkills.add(sk));
        }
      }

      const missingSkillGaps = (demand.criticalSkills || []).filter((sk) => !activeSkills.has(sk));

      let risk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
      if (shortageCount > 0 || missingSkillGaps.length > 0) {
        if (shortageCount >= 3 || missingSkillGaps.length >= 1) {
          risk = 'CRITICAL';
        } else if (shortageCount >= 1) {
          risk = 'HIGH';
        } else {
          risk = 'MEDIUM';
        }
      }

      if (risk === 'CRITICAL') overallRisk = 'CRITICAL';
      else if (risk === 'HIGH' && overallRisk !== 'CRITICAL') overallRisk = 'HIGH';
      else if (risk === 'MEDIUM' && overallRisk === 'LOW') overallRisk = 'MEDIUM';

      departments.push({
        department: demand.department,
        scheduledCount,
        verifiedPresentCount,
        onBreakCount,
        forecastDemandCount: demand.requiredCount,
        shortageCount,
        coverageRiskLevel: risk,
        missingSkillGaps,
      });
    }

    const snapshot: StaffingTwinSnapshot = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      horizon: params.horizon,
      capturedAt: new Date().toISOString(),
      departments,
      overallRiskLevel: overallRisk,
    };

    this.snapshots.set(params.id, snapshot);
    return snapshot;
  }

  public getSnapshot(id: string): StaffingTwinSnapshot | undefined {
    return this.snapshots.get(id);
  }
}

export const staffingDigitalTwin = new StaffingDigitalTwinService();
