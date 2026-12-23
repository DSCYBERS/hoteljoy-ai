// AI HOTEL OS — PHASE 6
// Platform SLOs, Error Budgets & SLA Compliance Engine

export type SloTier = 'STARTER' | 'BUSINESS' | 'ENTERPRISE';

export interface SloDefinition {
  id: string;
  serviceName: string;
  metricType: 'AVAILABILITY' | 'LATENCY_P95' | 'QUEUE_DELAY' | 'BACKUP_INTEGRITY';
  targetPercentage: number; // e.g. 99.95
  targetLatencyMs?: number; // e.g. 250
  tier: SloTier;
}

export interface ErrorBudgetSnapshot {
  sloId: string;
  serviceName: string;
  totalAllowedDowntimeMinutes: number;
  spentDowntimeMinutes: number;
  remainingBudgetPercentage: number;
  burnRateMultiplier: number;
  isBreached: boolean;
}

export class SloErrorBudgetService {
  private static slos: Map<string, SloDefinition> = new Map();
  private static budgetRecords: Map<string, { spentMinutes: number; totalMinutes: number }> = new Map();

  static registerSlo(slo: SloDefinition): void {
    this.slos.set(slo.id, slo);
    // 30-day window total minutes = 43,200 minutes. At 99.95% availability, error budget is 21.6 minutes.
    const allowedDowntimeMinutes = Number(((100 - slo.targetPercentage) * 432).toFixed(2));
    this.budgetRecords.set(slo.id, {
      spentMinutes: 0,
      totalMinutes: Math.max(1, allowedDowntimeMinutes),
    });
  }

  static recordOutage(sloId: string, durationMinutes: number): ErrorBudgetSnapshot {
    const slo = this.slos.get(sloId);
    if (!slo) throw new Error('SLO definition not found');

    const budget = this.budgetRecords.get(sloId) ?? { spentMinutes: 0, totalMinutes: 21.6 };
    budget.spentMinutes += durationMinutes;
    this.budgetRecords.set(sloId, budget);

    const remaining = Math.max(0, budget.totalMinutes - budget.spentMinutes);
    const remainingPct = Number(((remaining / budget.totalMinutes) * 100).toFixed(2));
    const burnRate = Number((budget.spentMinutes / Math.max(1, durationMinutes)).toFixed(2));

    return {
      sloId,
      serviceName: slo.serviceName,
      totalAllowedDowntimeMinutes: budget.totalMinutes,
      spentDowntimeMinutes: budget.spentMinutes,
      remainingBudgetPercentage: remainingPct,
      burnRateMultiplier: burnRate,
      isBreached: budget.spentMinutes > budget.totalMinutes,
    };
  }

  static getBudgetStatus(sloId: string): ErrorBudgetSnapshot | undefined {
    const slo = this.slos.get(sloId);
    if (!slo) return undefined;

    const budget = this.budgetRecords.get(sloId) ?? { spentMinutes: 0, totalMinutes: 21.6 };
    const remaining = Math.max(0, budget.totalMinutes - budget.spentMinutes);
    const remainingPct = Number(((remaining / budget.totalMinutes) * 100).toFixed(2));

    return {
      sloId,
      serviceName: slo.serviceName,
      totalAllowedDowntimeMinutes: budget.totalMinutes,
      spentDowntimeMinutes: budget.spentMinutes,
      remainingBudgetPercentage: remainingPct,
      burnRateMultiplier: 1.0,
      isBreached: budget.spentMinutes > budget.totalMinutes,
    };
  }

  static listAllSlos(): SloDefinition[] {
    return Array.from(this.slos.values());
  }

  static reset(): void {
    this.slos.clear();
    this.budgetRecords.clear();
  }
}
