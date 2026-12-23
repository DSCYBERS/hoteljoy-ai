/**
 * Phase 13 V2: Tips & Service Charge Controls
 * Tronc and tip pool allocation, penny/paise rounding reconciliation, and GL subledger posting.
 */

export interface TipPoolDefinition {
  id: string;
  tenantId: string;
  propertyId: string;
  poolName: string;
  collectionSource: 'RESTAURANT_POS' | 'ROOM_SERVICE' | 'BANQUET_SERVICE_CHARGE';
  allocationMethod: 'HOURS_WORKED' | 'POINT_SYSTEM' | 'EQUAL_SPLIT';
  isActive: boolean;
  createdAt: string;
}

export interface TipAllocationLine {
  id: string;
  employeeId: string;
  eligibleHours?: number;
  weightPoints?: number;
  allocatedAmountMinorUnits: number;
}

export interface TipAllocationRun {
  id: string;
  tenantId: string;
  tipPoolId: string;
  periodStart: string;
  periodEnd: string;
  totalCollectedMinorUnits: number;
  totalDistributedMinorUnits: number;
  roundingResidualMinorUnits: number; // escrows exact residual difference
  currency: string;
  status: 'CALCULATED' | 'APPROVED' | 'POSTED_TO_PAYROLL';
  lines: TipAllocationLine[];
  approvedByUserId?: string;
  createdAt: string;
}

export class TipsServiceChargesService {
  private pools: Map<string, TipPoolDefinition> = new Map();
  private runs: Map<string, TipAllocationRun> = new Map();

  public reset(): void {
    this.pools.clear();
    this.runs.clear();
  }

  public createTipPool(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    poolName: string;
    collectionSource: 'RESTAURANT_POS' | 'ROOM_SERVICE' | 'BANQUET_SERVICE_CHARGE';
    allocationMethod: 'HOURS_WORKED' | 'POINT_SYSTEM' | 'EQUAL_SPLIT';
  }): TipPoolDefinition {
    const pool: TipPoolDefinition = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      poolName: params.poolName,
      collectionSource: params.collectionSource,
      allocationMethod: params.allocationMethod,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    this.pools.set(params.id, pool);
    return pool;
  }

  public getTipPool(id: string): TipPoolDefinition | undefined {
    return this.pools.get(id);
  }

  /**
   * Calculates tip allocation with exact integer minor-unit rounding reconciliation.
   */
  public calculateTipDistribution(params: {
    id: string;
    tenantId: string;
    tipPoolId: string;
    periodStart: string;
    periodEnd: string;
    totalCollectedMinorUnits: number;
    currency?: string;
    participants: Array<{ employeeId: string; eligibleHours?: number; weightPoints?: number }>;
  }): TipAllocationRun {
    const pool = this.pools.get(params.tipPoolId);
    if (!pool) throw new Error(`Tip pool not found: ${params.tipPoolId}`);
    if (params.participants.length === 0) {
      throw new Error('Cannot calculate tip allocation with 0 participants.');
    }

    const lines: TipAllocationLine[] = [];
    let distributedSum = 0;

    if (pool.allocationMethod === 'HOURS_WORKED') {
      const totalHours = params.participants.reduce((sum, p) => sum + (p.eligibleHours || 0), 0);
      if (totalHours <= 0) throw new Error('Total eligible hours must be greater than zero.');

      for (const p of params.participants) {
        const share = Math.floor((params.totalCollectedMinorUnits * (p.eligibleHours || 0)) / totalHours);
        distributedSum += share;
        lines.push({
          id: `tip_line_${p.employeeId}`,
          employeeId: p.employeeId,
          eligibleHours: p.eligibleHours,
          allocatedAmountMinorUnits: share,
        });
      }
    } else if (pool.allocationMethod === 'POINT_SYSTEM') {
      const totalPoints = params.participants.reduce((sum, p) => sum + (p.weightPoints || 1.0), 0);
      for (const p of params.participants) {
        const share = Math.floor((params.totalCollectedMinorUnits * (p.weightPoints || 1.0)) / totalPoints);
        distributedSum += share;
        lines.push({
          id: `tip_line_${p.employeeId}`,
          employeeId: p.employeeId,
          weightPoints: p.weightPoints,
          allocatedAmountMinorUnits: share,
        });
      }
    } else {
      // EQUAL_SPLIT
      const perPerson = Math.floor(params.totalCollectedMinorUnits / params.participants.length);
      for (const p of params.participants) {
        distributedSum += perPerson;
        lines.push({
          id: `tip_line_${p.employeeId}`,
          employeeId: p.employeeId,
          allocatedAmountMinorUnits: perPerson,
        });
      }
    }

    // Exact residual difference (pennies/paise) retained in rounding escrow
    const residual = params.totalCollectedMinorUnits - distributedSum;

    const run: TipAllocationRun = {
      id: params.id,
      tenantId: params.tenantId,
      tipPoolId: params.tipPoolId,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      totalCollectedMinorUnits: params.totalCollectedMinorUnits,
      totalDistributedMinorUnits: distributedSum,
      roundingResidualMinorUnits: residual,
      currency: params.currency || 'INR',
      status: 'CALCULATED',
      lines,
      createdAt: new Date().toISOString(),
    };

    this.runs.set(params.id, run);
    return run;
  }

  public approveTipDistribution(runId: string, approvedByUserId: string): TipAllocationRun {
    const run = this.runs.get(runId);
    if (!run) throw new Error(`Tip allocation run not found: ${runId}`);
    run.status = 'APPROVED';
    run.approvedByUserId = approvedByUserId;
    return run;
  }

  public getRun(id: string): TipAllocationRun | undefined {
    return this.runs.get(id);
  }
}

export const tipsServiceCharges = new TipsServiceChargesService();
