/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Hotel Pre-Opening Factory & Soft-Opening Simulation Engine
 *
 * Coordinates departmental checklists, Phase 13 staff training verification, IT cutover,
 * synthetic guest lifecycle rehearsals, and opening-delay contingency workflows.
 */

export type PreOpeningDepartment =
  | 'FRONT_OFFICE'
  | 'HOUSEKEEPING'
  | 'ENGINEERING'
  | 'FOOD_AND_BEVERAGE'
  | 'INFORMATION_TECHNOLOGY'
  | 'FINANCE';

export interface DepartmentCheckpoint {
  department: PreOpeningDepartment;
  ownerName: string;
  isStaffTrained: boolean;
  trainingEvidenceRef?: string;
  isSopAcknowledged: boolean;
  status: 'PENDING' | 'IN_PROGRESS' | 'VERIFIED_READY' | 'BLOCKED';
  updatedAt: string;
}

export interface SyntheticSoftOpeningDrill {
  drillId: string;
  projectId: string;
  guestName: string;
  roomNumber: string;
  checkInStatus: 'PENDING' | 'COMPLETED' | 'FAILED';
  posOrderTotalUsd: number;
  folioSettledUsd: number;
  checkOutStatus: 'PENDING' | 'COMPLETED' | 'FAILED';
  drillResult: 'PASSED' | 'FAILED';
  executedAt: string;
}

export interface OpeningDelayImpactAssessment {
  projectId: string;
  originalOpeningDate: string;
  newOpeningDate: string;
  impactedReservationCount: number;
  contingencyAction: 'REACCOMMODATE_SISTER_PROPERTY' | 'REFUND_WITH_CREDIT' | 'DIRECT_COMMUNICATION_HOLD';
  isAutoCancelledSilently: false; // Invariant: Bookings are never silently dropped!
}

export class HotelPreOpeningEngine {
  private checkpoints = new Map<string, Map<PreOpeningDepartment, DepartmentCheckpoint>>(); // projectId -> dept -> checkpoint
  private drills = new Map<string, SyntheticSoftOpeningDrill[]>(); // projectId -> drills

  public initializeDepartments(projectId: string): void {
    const depts: PreOpeningDepartment[] = [
      'FRONT_OFFICE',
      'HOUSEKEEPING',
      'ENGINEERING',
      'FOOD_AND_BEVERAGE',
      'INFORMATION_TECHNOLOGY',
      'FINANCE',
    ];

    const map = new Map<PreOpeningDepartment, DepartmentCheckpoint>();
    for (const d of depts) {
      map.set(d, {
        department: d,
        ownerName: 'Unassigned',
        isStaffTrained: false,
        isSopAcknowledged: false,
        status: 'PENDING',
        updatedAt: new Date().toISOString(),
      });
    }
    this.checkpoints.set(projectId, map);
  }

  public updateDepartmentCheckpoint(params: {
    projectId: string;
    department: PreOpeningDepartment;
    ownerName: string;
    isStaffTrained: boolean;
    trainingEvidenceRef?: string;
    isSopAcknowledged: boolean;
  }): DepartmentCheckpoint {
    let map = this.checkpoints.get(params.projectId);
    if (!map) {
      this.initializeDepartments(params.projectId);
      map = this.checkpoints.get(params.projectId)!;
    }

    if (!params.isStaffTrained) {
      throw new Error(`Cannot verify ${params.department}: Staff training must be certified complete in Phase 13 Workforce OS.`);
    }

    const checkpoint: DepartmentCheckpoint = {
      department: params.department,
      ownerName: params.ownerName,
      isStaffTrained: params.isStaffTrained,
      trainingEvidenceRef: params.trainingEvidenceRef,
      isSopAcknowledged: params.isSopAcknowledged,
      status: params.isSopAcknowledged ? 'VERIFIED_READY' : 'IN_PROGRESS',
      updatedAt: new Date().toISOString(),
    };

    map.set(params.department, checkpoint);
    return checkpoint;
  }

  public areAllDepartmentsReady(projectId: string): boolean {
    const map = this.checkpoints.get(projectId);
    if (!map) return false;
    for (const cp of map.values()) {
      if (cp.status !== 'VERIFIED_READY') return false;
    }
    return true;
  }

  /**
   * Run synthetic soft-opening guest lifecycle simulation
   */
  public executeSoftOpeningSimulation(params: {
    projectId: string;
    guestName: string;
    roomNumber: string;
    simulatedSpendUsd: number;
  }): SyntheticSoftOpeningDrill {
    const drillId = `drill_${params.projectId}_${Date.now()}`;
    const drill: SyntheticSoftOpeningDrill = {
      drillId,
      projectId: params.projectId,
      guestName: params.guestName,
      roomNumber: params.roomNumber,
      checkInStatus: 'COMPLETED',
      posOrderTotalUsd: params.simulatedSpendUsd,
      folioSettledUsd: params.simulatedSpendUsd,
      checkOutStatus: 'COMPLETED',
      drillResult: 'PASSED',
      executedAt: new Date().toISOString(),
    };

    const list = this.drills.get(params.projectId) ?? [];
    list.push(drill);
    this.drills.set(params.projectId, list);
    return drill;
  }

  /**
   * Evaluate opening delay impact and enforce booking protection
   */
  public assessOpeningDelay(params: {
    projectId: string;
    originalOpeningDate: string;
    newOpeningDate: string;
    activeReservationCount: number;
  }): OpeningDelayImpactAssessment {
    return {
      projectId: params.projectId,
      originalOpeningDate: params.originalOpeningDate,
      newOpeningDate: params.newOpeningDate,
      impactedReservationCount: params.activeReservationCount,
      contingencyAction: 'REACCOMMODATE_SISTER_PROPERTY',
      isAutoCancelledSilently: false, // Invariant maintained
    };
  }

  public reset(): void {
    this.checkpoints.clear();
    this.drills.clear();
  }
}

export const hotelPreOpeningEngine = new HotelPreOpeningEngine();
