/**
 * Phase 16 V2: SLI/SLO Engine 2.0 & Error Budget Operations
 * Computes good/total event SLIs, handles zero-data scenarios, calculates burn rates, and enforces release freezes.
 */

export interface SLIEvaluationResult {
  sliName: string;
  goodEvents: number;
  totalEvents: number;
  observedSliPct: number | null;
  targetSliPct: number;
  status: 'MET' | 'BREACHED' | 'INSUFFICIENT_SAMPLE';
  sampleCoverageValid: boolean;
  evaluatedAt: string;
}

export interface ErrorBudgetStatus {
  sliName: string;
  allowedErrorBudgetPct: number;
  consumedErrorBudgetPct: number;
  remainingErrorBudgetPct: number;
  burnRate: number; // 1.0 = steady, 14.4 = 2% per hr
  isDeploymentFreezeActive: boolean;
  evaluatedAt: string;
}

class SLISLOEngineV2 {
  private sliTargets = new Map<string, number>();

  constructor() {
    this.sliTargets.set('PMS_RESERVATION_COMMIT_SUCCESS', 99.95);
    this.sliTargets.set('DIRECT_BOOKING_COMPLETION', 99.90);
    this.sliTargets.set('OTA_ARI_QUEUE_DELIVERY', 99.80);
    this.sliTargets.set('PAYMENT_VERIFICATION_SUCCESS', 99.99);
  }

  public registerTarget(sliName: string, targetPct: number): void {
    this.sliTargets.set(sliName, targetPct);
  }

  public evaluateSLI(params: {
    sliName: string;
    goodEvents: number;
    totalEvents: number;
  }): SLIEvaluationResult {
    const target = this.sliTargets.get(params.sliName) ?? 99.90;
    const nowIso = new Date().toISOString();

    // Rule: Missing data cannot imply 100% health
    if (params.totalEvents === 0) {
      return {
        sliName: params.sliName,
        goodEvents: 0,
        totalEvents: 0,
        observedSliPct: null,
        targetSliPct: target,
        status: 'INSUFFICIENT_SAMPLE',
        sampleCoverageValid: false,
        evaluatedAt: nowIso,
      };
    }

    const observedSliPct = Math.round((params.goodEvents / params.totalEvents) * 10000) / 100;
    const status = observedSliPct >= target ? 'MET' : 'BREACHED';

    return {
      sliName: params.sliName,
      goodEvents: params.goodEvents,
      totalEvents: params.totalEvents,
      observedSliPct,
      targetSliPct: target,
      status,
      sampleCoverageValid: true,
      evaluatedAt: nowIso,
    };
  }

  public calculateErrorBudget(params: {
    sliName: string;
    goodEvents: number;
    totalEvents: number;
    measurementHours?: number;
  }): ErrorBudgetStatus {
    const target = this.sliTargets.get(params.sliName) ?? 99.90;
    const allowedErrorBudgetPct = Math.round((100 - target) * 100) / 100;

    if (params.totalEvents === 0) {
      return {
        sliName: params.sliName,
        allowedErrorBudgetPct,
        consumedErrorBudgetPct: 0,
        remainingErrorBudgetPct: allowedErrorBudgetPct,
        burnRate: 0,
        isDeploymentFreezeActive: false,
        evaluatedAt: new Date().toISOString(),
      };
    }

    const badEvents = params.totalEvents - params.goodEvents;
    const observedErrorRatePct = Math.round((badEvents / params.totalEvents) * 10000) / 100;
    const consumedErrorBudgetPct = Math.round((observedErrorRatePct / allowedErrorBudgetPct) * 10000) / 100;
    const remainingErrorBudgetPct = Math.max(0, Math.round((100 - consumedErrorBudgetPct) * 100) / 100);

    // Burn rate calculation relative to standard window
    const burnRate = Math.round((observedErrorRatePct / (allowedErrorBudgetPct || 0.01)) * 100) / 100;
    const isDeploymentFreezeActive = burnRate >= 14.4;

    return {
      sliName: params.sliName,
      allowedErrorBudgetPct,
      consumedErrorBudgetPct,
      remainingErrorBudgetPct,
      burnRate,
      isDeploymentFreezeActive,
      evaluatedAt: new Date().toISOString(),
    };
  }

  public reset(): void {
    // Keep targets
  }
}

export const sliSloEngineV2 = new SLISLOEngineV2();
