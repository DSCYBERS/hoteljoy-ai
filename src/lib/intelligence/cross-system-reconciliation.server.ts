/**
 * Phase 14: Cross-System Reconciliation Engine
 * Reconciles transactional counts and monetary values across canonical hotel subsystems.
 * Invariant: Never mutates canonical source records; flags discrepancies and creates audit runs.
 */

export type ReconciliationType =
  | 'PMS_ROOM_NIGHTS_VS_REPORTING'
  | 'POS_SALES_VS_GL_REVENUE'
  | 'OTA_HUB_VS_PMS_RESERVATIONS'
  | 'WORKFORCE_PUNCH_VS_PAYROLL';

export interface ReconciliationRun {
  id: string;
  tenantId: string;
  reconciliationType: ReconciliationType;
  sourceValue: number;
  targetValue: number;
  variance: number;
  variancePercentage: number;
  thresholdApplied: number;
  isBalanced: boolean;
  status: 'BALANCED' | 'DISCREPANCY_FLAGGED' | 'INVESTIGATION_REQUIRED' | 'ACCEPTED_VARIANCE';
  discrepancyNote?: string;
  executedAt: string;
  metadata?: Record<string, any>;
}

export class CrossSystemReconciliationService {
  private runs: Map<string, ReconciliationRun> = new Map();

  public reset(): void {
    this.runs.clear();
  }

  public runReconciliation(params: {
    id: string;
    tenantId: string;
    reconciliationType: ReconciliationType;
    sourceValue: number;
    targetValue: number;
    thresholdPercentage?: number;
    metadata?: Record<string, unknown>;
  }): ReconciliationRun {
    const threshold = params.thresholdPercentage ?? 0.01; // default 0.01%
    const variance = Math.abs(params.sourceValue - params.targetValue);
    const denominator = params.sourceValue !== 0 ? Math.abs(params.sourceValue) : 1;
    const variancePercentage = (variance / denominator) * 100;

    const isBalanced = variancePercentage <= threshold;
    const status = isBalanced ? 'BALANCED' : 'DISCREPANCY_FLAGGED';

    const run: ReconciliationRun = {
      id: params.id,
      tenantId: params.tenantId,
      reconciliationType: params.reconciliationType,
      sourceValue: params.sourceValue,
      targetValue: params.targetValue,
      variance,
      variancePercentage: Number(variancePercentage.toFixed(4)),
      thresholdApplied: threshold,
      isBalanced,
      status,
      executedAt: new Date().toISOString(),
      metadata: params.metadata,
    };

    this.runs.set(params.id, run);
    return run;
  }

  public flagDiscrepancy(runId: string, note: string, action: 'INVESTIGATION_REQUIRED' | 'ACCEPTED_VARIANCE'): ReconciliationRun {
    const run = this.runs.get(runId);
    if (!run) {
      throw new Error(`Reconciliation run ${runId} not found`);
    }

    run.status = action;
    run.discrepancyNote = note;
    return run;
  }

  public getRun(id: string): ReconciliationRun | undefined {
    return this.runs.get(id);
  }

  public listRuns(tenantId: string, type?: ReconciliationType): ReconciliationRun[] {
    return Array.from(this.runs.values()).filter((r) => {
      if (r.tenantId !== tenantId) return false;
      if (type && r.reconciliationType !== type) return false;
      return true;
    });
  }
}

export const crossSystemReconciliationService = new CrossSystemReconciliationService();
