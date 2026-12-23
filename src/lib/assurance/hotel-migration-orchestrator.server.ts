/**
 * Phase 15: Legacy Hotel Migration Orchestrator & Dry-Run Invariant Lab
 * Orchestrates multi-stage legacy PMS data ingestion, dry-run simulations,
 * folio balance parity checks, and atomic cutovers with zero data loss.
 */

export interface LegacyReservationRecord {
  legacyBookingId: string;
  guestName: string;
  arrivalDate: string;
  departureDate: string;
  roomTypeCode: string;
  folioBalanceMinorUnits: number;
}

export interface HotelMigrationPlan {
  id: string;
  tenantId: string;
  propertyId: string;
  propertyName: string;
  legacyPmsVendor: string;
  totalRoomsInInventory: number;
  currentStage: 'EXTRACTION' | 'DRY_RUN_VALIDATION' | 'RECONCILIATION_AUDIT' | 'STAKEHOLDER_SIGN_OFF' | 'LIVE_CUTOVER_COMPLETED' | 'ABORTED';
  createdAt: string;
  updatedAt: string;
}

export interface MigrationDryRunResult {
  dryRunId: string;
  planId: string;
  importedReservationsCount: number;
  importedFoliosCount: number;
  folioBalanceVarianceMinorUnits: number;
  overlappingBookingConflicts: number;
  validationStatus: 'CLEAN_PARITY' | 'EXCEPTIONS_FOUND' | 'FATAL_INVARIANT_VIOLATION';
  exceptions: string[];
  executedAt: string;
}

export class HotelMigrationOrchestratorService {
  private plans: Map<string, HotelMigrationPlan> = new Map();
  private dryRunResults: Map<string, MigrationDryRunResult[]> = new Map(); // planId -> runs

  public createMigrationPlan(plan: Omit<HotelMigrationPlan, 'id' | 'currentStage' | 'createdAt' | 'updatedAt'>): HotelMigrationPlan {
    const id = `mig-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newPlan: HotelMigrationPlan = {
      ...plan,
      id,
      currentStage: 'EXTRACTION',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.plans.set(id, newPlan);
    return newPlan;
  }

  public executeDryRun(
    planId: string,
    legacyReservations: LegacyReservationRecord[],
    legacyExpectedFolioBalanceMinorUnits: number
  ): MigrationDryRunResult {
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Migration plan ${planId} not found`);
    }

    const exceptions: string[] = [];
    let calculatedFolioSum = 0;
    const roomBookingDates: Set<string> = new Set();
    let overlappingConflicts = 0;

    legacyReservations.forEach((r) => {
      // Validate dates
      if (new Date(r.departureDate) < new Date(r.arrivalDate)) {
        exceptions.push(`Invalid dates for booking ${r.legacyBookingId}: departure before arrival`);
      }

      // Check double booking collision in legacy data
      const collisionKey = `${r.roomTypeCode}:${r.arrivalDate}`;
      if (roomBookingDates.has(collisionKey)) {
        overlappingConflicts++;
        exceptions.push(`Legacy conflict: Multiple bookings assigned to ${collisionKey}`);
      } else {
        roomBookingDates.add(collisionKey);
      }

      calculatedFolioSum += r.folioBalanceMinorUnits;
    });

    const variance = calculatedFolioSum - legacyExpectedFolioBalanceMinorUnits;
    if (variance !== 0) {
      exceptions.push(`Folio balance parity mismatch: Calculated sum (${calculatedFolioSum}) != Expected (${legacyExpectedFolioBalanceMinorUnits}), Variance: ${variance}`);
    }

    let validationStatus: 'CLEAN_PARITY' | 'EXCEPTIONS_FOUND' | 'FATAL_INVARIANT_VIOLATION' = 'CLEAN_PARITY';
    if (overlappingConflicts > 0) {
      validationStatus = 'FATAL_INVARIANT_VIOLATION';
    } else if (exceptions.length > 0) {
      validationStatus = 'EXCEPTIONS_FOUND';
    }

    const dryRunResult: MigrationDryRunResult = {
      dryRunId: `dryrun-${Date.now()}`,
      planId,
      importedReservationsCount: legacyReservations.length,
      importedFoliosCount: legacyReservations.length,
      folioBalanceVarianceMinorUnits: variance,
      overlappingBookingConflicts: overlappingConflicts,
      validationStatus,
      exceptions,
      executedAt: new Date().toISOString(),
    };

    const runs = this.dryRunResults.get(planId) || [];
    runs.push(dryRunResult);
    this.dryRunResults.set(planId, runs);

    if (validationStatus === 'CLEAN_PARITY') {
      plan.currentStage = 'RECONCILIATION_AUDIT';
    } else {
      plan.currentStage = 'DRY_RUN_VALIDATION';
    }
    plan.updatedAt = new Date().toISOString();
    this.plans.set(planId, plan);

    return dryRunResult;
  }

  public advanceStage(
    planId: string,
    targetStage: HotelMigrationPlan['currentStage']
  ): HotelMigrationPlan {
    const plan = this.plans.get(planId);
    if (!plan) {
      throw new Error(`Migration plan ${planId} not found`);
    }
    plan.currentStage = targetStage;
    plan.updatedAt = new Date().toISOString();
    this.plans.set(planId, plan);
    return plan;
  }

  public getPlan(planId: string): HotelMigrationPlan | undefined {
    return this.plans.get(planId);
  }

  public getDryRuns(planId: string): MigrationDryRunResult[] {
    return this.dryRunResults.get(planId) || [];
  }

  public reset(): void {
    this.plans.clear();
    this.dryRunResults.clear();
  }
}

export const hotelMigrationOrchestrator = new HotelMigrationOrchestratorService();
