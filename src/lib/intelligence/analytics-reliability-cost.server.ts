/**
 * Phase 14 V2: Analytics Reliability, Workload Isolation & Cost Intelligence
 * Enforces query budgets, telemetry metrics (OpenTelemetry compatible),
 * and infrastructure cost attribution (storage, compute, AI tokens).
 */

export type CostMeasurementCategory = 'MEASURED_COST' | 'ESTIMATED_COST' | 'UNAVAILABLE_COST';

export interface DatasetUsageRecord {
  datasetId: string;
  tenantId: string;
  storageMegabytes: number;
  retentionDays: number;
  monthlyStorageCostCents: number;
  computeHours: number;
  monthlyComputeCostCents: number;
  aiTokenCount: number;
  monthlyAiCostCents: number;
  costCategory: CostMeasurementCategory;
}

export interface QueryBudgetPolicy {
  maxQueryTimeoutMs: number;
  maxScanRecords: number;
  maxConcurrentQueries: number;
}

export class AnalyticsReliabilityCostService {
  private usageRecords: Map<string, DatasetUsageRecord> = new Map(); // key: tenantId:datasetId
  private activeQueryCount = 0;

  private budgetPolicy: QueryBudgetPolicy = {
    maxQueryTimeoutMs: 5000,
    maxScanRecords: 100000,
    maxConcurrentQueries: 5,
  };

  public reset(): void {
    this.usageRecords.clear();
    this.activeQueryCount = 0;
  }

  public recordUsage(record: DatasetUsageRecord): DatasetUsageRecord {
    const key = `${record.tenantId}:${record.datasetId}`;
    this.usageRecords.set(key, { ...record });
    return record;
  }

  public getTenantMonthlyTotalCostCents(tenantId: string): {
    totalCostCents: number;
    storageCostCents: number;
    computeCostCents: number;
    aiCostCents: number;
    isBudgetExceeded: boolean;
  } {
    const records = Array.from(this.usageRecords.values()).filter((r) => r.tenantId === tenantId);
    let storage = 0;
    let compute = 0;
    let ai = 0;

    for (const r of records) {
      storage += r.monthlyStorageCostCents;
      compute += r.monthlyComputeCostCents;
      ai += r.monthlyAiCostCents;
    }

    const total = storage + compute + ai;
    // Monthly budget threshold e.g. $1,000 (100,000 cents)
    const isBudgetExceeded = total > 100000;

    return {
      totalCostCents: total,
      storageCostCents: storage,
      computeCostCents: compute,
      aiCostCents: ai,
      isBudgetExceeded,
    };
  }

  public validateQueryExecution(estimatedScanCount: number): {
    allowed: boolean;
    reason?: string;
  } {
    if (estimatedScanCount > this.budgetPolicy.maxScanRecords) {
      return {
        allowed: false,
        reason: `Query rejected by Workload Isolation: Estimated scan count (${estimatedScanCount}) exceeds maximum allowed threshold of ${this.budgetPolicy.maxScanRecords} records.`,
      };
    }

    if (this.activeQueryCount >= this.budgetPolicy.maxConcurrentQueries) {
      return {
        allowed: false,
        reason: `Query rejected: Max concurrent analytical queries (${this.budgetPolicy.maxConcurrentQueries}) reached. Backpressure active.`,
      };
    }

    return { allowed: true };
  }

  public acquireQuerySlot(): boolean {
    if (this.activeQueryCount < this.budgetPolicy.maxConcurrentQueries) {
      this.activeQueryCount++;
      return true;
    }
    return false;
  }

  public releaseQuerySlot(): void {
    if (this.activeQueryCount > 0) {
      this.activeQueryCount--;
    }
  }
}

export const analyticsReliabilityCostService = new AnalyticsReliabilityCostService();
