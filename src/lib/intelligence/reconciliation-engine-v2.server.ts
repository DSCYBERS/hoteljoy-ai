/**
 * Phase 14 V2: Cross-System Reconciliation Engine 2.0
 * Reconciles 10 canonical hospitality subsystem pairs with time-cutoff awareness.
 * Invariant: Never posts correction journals or mutates canonical reservations directly.
 */

export type ReconciliationPairType =
  | 'PMS_ANALYTICS'
  | 'OTA_PMS'
  | 'POS_FINANCE'
  | 'GUEST_DEPOSITS_GL'
  | 'CORPORATE_AR_GL'
  | 'PROCUREMENT_AP'
  | 'PAYROLL_GL'
  | 'BANK_SETTLEMENT'
  | 'ROOM_STATUS_TWIN'
  | 'ENERGY_METER';

export interface ReconciliationRunV2 {
  id: string;
  tenantId: string;
  pairType: ReconciliationPairType;
  sourceSystem: string;
  targetSystem: string;
  sourceAmountMinorUnits: number;
  targetAmountMinorUnits: number;
  varianceMinorUnits: number;
  variancePercentage: number;
  thresholdPercentage: number;
  isBalanced: boolean;
  status: 'BALANCED' | 'DISCREPANCY_FLAGGED' | 'INVESTIGATION_REQUIRED' | 'ACCEPTED_VARIANCE';
  investigationNotes?: string;
  assignedOwner?: string;
  sourceCutoff: string;
  targetCutoff: string;
  executedAt: string;
}

export class ReconciliationEngineV2Service {
  private runs: Map<string, ReconciliationRunV2> = new Map();

  public reset(): void {
    this.runs.clear();
  }

  public runReconciliation(params: {
    id: string;
    tenantId: string;
    pairType: ReconciliationPairType;
    sourceSystem: string;
    targetSystem: string;
    sourceAmountMinorUnits: number;
    targetAmountMinorUnits: number;
    thresholdPercentage?: number;
    sourceCutoff?: string;
    targetCutoff?: string;
    assignedOwner?: string;
  }): ReconciliationRunV2 {
    const threshold = params.thresholdPercentage ?? 0.01; // default 0.01%
    const variance = Math.abs(params.sourceAmountMinorUnits - params.targetAmountMinorUnits);
    const denom = params.sourceAmountMinorUnits !== 0 ? Math.abs(params.sourceAmountMinorUnits) : 1;
    const variancePercentage = (variance / denom) * 100;

    const isBalanced = variancePercentage <= threshold;
    const status = isBalanced ? 'BALANCED' : 'DISCREPANCY_FLAGGED';

    const now = new Date().toISOString();
    const run: ReconciliationRunV2 = {
      id: params.id,
      tenantId: params.tenantId,
      pairType: params.pairType,
      sourceSystem: params.sourceSystem,
      targetSystem: params.targetSystem,
      sourceAmountMinorUnits: params.sourceAmountMinorUnits,
      targetAmountMinorUnits: params.targetAmountMinorUnits,
      varianceMinorUnits: variance,
      variancePercentage: Number(variancePercentage.toFixed(4)),
      thresholdPercentage: threshold,
      isBalanced,
      status,
      assignedOwner: params.assignedOwner,
      sourceCutoff: params.sourceCutoff || now,
      targetCutoff: params.targetCutoff || now,
      executedAt: now,
    };

    this.runs.set(params.id, run);
    return run;
  }

  public flagForInvestigation(runId: string, notes: string, assignedOwner: string): ReconciliationRunV2 {
    const run = this.runs.get(runId);
    if (!run) throw new Error(`Reconciliation run ${runId} not found`);

    run.status = 'INVESTIGATION_REQUIRED';
    run.investigationNotes = notes;
    run.assignedOwner = assignedOwner;
    return run;
  }

  public listRuns(tenantId: string, pairType?: ReconciliationPairType): ReconciliationRunV2[] {
    return Array.from(this.runs.values()).filter((r) => {
      if (r.tenantId !== tenantId) return false;
      if (pairType && r.pairType !== pairType) return false;
      return true;
    });
  }
}

export const reconciliationEngineV2Service = new ReconciliationEngineV2Service();
