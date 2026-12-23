/**
 * Phase 9 — AI Evaluation, Observability & Shadow-Mode Engine
 * Accuracy scoring (MAE/MAPE), drift detection, shadow mode tracking & model rollbacks.
 */

export interface ModelAccuracyMetric {
  metricName: string;
  mae: number;
  mape: number;
  sampleCount: number;
  evaluatedAt: string;
}

export interface ShadowModeDecisionLog {
  id: string;
  propertyId: string;
  agentName: string;
  suggestedAction: string;
  humanActualAction: string;
  agreement: boolean;
  loggedAt: string;
}

class ModelEvaluationObservabilityStore {
  private shadowLogs: ShadowModeDecisionLog[] = [];
  private activeModelVersions = new Map<string, string>();

  constructor() {
    this.activeModelVersions.set('housekeeping_turnaround', 'v1.4.0');
    this.activeModelVersions.set('maintenance_risk', 'v1.1.2');
  }

  public reset(): void {
    this.shadowLogs = [];
    this.activeModelVersions.clear();
    this.activeModelVersions.set('housekeeping_turnaround', 'v1.4.0');
    this.activeModelVersions.set('maintenance_risk', 'v1.1.2');
  }

  /**
   * Compute standard forecast error metrics (MAE & MAPE)
   */
  public computeForecastAccuracy(predictions: number[], actuals: number[], metricName = 'TurnaroundMinutes'): ModelAccuracyMetric {
    if (predictions.length === 0 || predictions.length !== actuals.length) {
      return {
        metricName,
        mae: 0,
        mape: 0,
        sampleCount: 0,
        evaluatedAt: new Date().toISOString()
      };
    }

    let sumAbsError = 0;
    let sumPercentageError = 0;

    for (let i = 0; i < predictions.length; i++) {
      const error = Math.abs(predictions[i] - actuals[i]);
      sumAbsError += error;
      const actual = actuals[i] || 1;
      sumPercentageError += (error / actual) * 100;
    }

    const mae = Number((sumAbsError / predictions.length).toFixed(2));
    const mape = Number((sumPercentageError / predictions.length).toFixed(2));

    return {
      metricName,
      mae,
      mape,
      sampleCount: predictions.length,
      evaluatedAt: new Date().toISOString()
    };
  }

  /**
   * Record shadow-mode decision comparison
   */
  public logShadowDecision(params: Omit<ShadowModeDecisionLog, 'id' | 'loggedAt'>): ShadowModeDecisionLog {
    const log: ShadowModeDecisionLog = {
      ...params,
      id: `shd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      loggedAt: new Date().toISOString()
    };
    this.shadowLogs.push(log);
    return log;
  }

  public getShadowLogs(propertyId?: string): ShadowModeDecisionLog[] {
    if (propertyId) return this.shadowLogs.filter(s => s.propertyId === propertyId);
    return [...this.shadowLogs];
  }

  /**
   * Drift Detection:
   * Flags if agreement between AI shadow recommendations and actual human decisions drops below 70%
   */
  public checkOperationalDrift(): { hasDrift: boolean; agreementRate: number; alertMessage?: string } {
    if (this.shadowLogs.length < 5) {
      return { hasDrift: false, agreementRate: 1.0 };
    }

    const agreements = this.shadowLogs.filter(s => s.agreement).length;
    const rate = Number((agreements / this.shadowLogs.length).toFixed(2));
    const hasDrift = rate < 0.70;

    return {
      hasDrift,
      agreementRate: rate,
      alertMessage: hasDrift
        ? `Model Drift Alert: Shadow agreement rate has fallen to ${(rate * 100).toFixed(0)}% (threshold 70%). Model rollback recommended.`
        : undefined
    };
  }

  /**
   * Model Rollback
   */
  public rollbackModel(modelKey: string, previousVersion: string): void {
    this.activeModelVersions.set(modelKey, previousVersion);
  }

  public getModelVersion(modelKey: string): string {
    return this.activeModelVersions.get(modelKey) || 'v1.0.0';
  }
}

export const modelEvaluationObservability = new ModelEvaluationObservabilityStore();
