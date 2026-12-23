/**
 * Phase 9 V2 — Portfolio Intelligence & ML Model Registry
 * Multi-property portfolio analytics with strict tenant isolation.
 * Enterprise ML Model Registry: Stage lifecycle (EXPERIMENTAL -> SHADOW -> CANARY -> DEPLOYED -> DEPRECATED),
 * evaluation metrics tracking (MAE, RMSE, bias), and safe one-click rollback.
 */

export interface PropertyKpiSummaryV2 {
  propertyId: string;
  propertyName: string;
  tenantId: string;
  occupancyPct: number;
  adr: number;
  revPar: number;
  activeStaffCount: number;
  guestSatisfactionScore: number;
  operationalRiskCount: number;
}

export type ModelStageV2 = 'EXPERIMENTAL' | 'SHADOW' | 'CANARY' | 'DEPLOYED' | 'DEPRECATED';

export interface ModelRegistryEntryV2 {
  modelId: string;
  modelName: string;
  version: string;
  domain: 'OCCUPANCY_FORECAST' | 'RATE_OPTIMIZATION' | 'TURNOVER_PREDICTION' | 'ENERGY_PREDICTION';
  stage: ModelStageV2;
  accuracyMetrics: {
    mae: number; // Mean Absolute Error
    rmse: number; // Root Mean Square Error
    biasPct: number; // Prediction bias (+ is over-predicting, - is under-predicting)
    sampleSize: number;
    lastEvaluatedAt: string;
  };
  deployedAt?: string;
  previousStableVersion?: string;
}

class PortfolioIntelligenceV2Store {
  private propertyKpis = new Map<string, PropertyKpiSummaryV2>();
  private modelRegistry = new Map<string, ModelRegistryEntryV2>();

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.propertyKpis.clear();
    this.modelRegistry.clear();
    this.seedDefaults();
  }

  private seedDefaults(): void {
    // Default properties for Grand Horizon Hospitality tenant
    this.propertyKpis.set('prop_grand_horizon', {
      propertyId: 'prop_grand_horizon',
      propertyName: 'Grand Horizon Resort & Spa',
      tenantId: 'tenant_grand_horizon',
      occupancyPct: 78.5,
      adr: 185.0,
      revPar: 145.2,
      activeStaffCount: 24,
      guestSatisfactionScore: 92.4,
      operationalRiskCount: 2
    });

    this.propertyKpis.set('prop_horizon_city', {
      propertyId: 'prop_horizon_city',
      propertyName: 'Horizon City Suites Downtown',
      tenantId: 'tenant_grand_horizon',
      occupancyPct: 84.2,
      adr: 220.0,
      revPar: 185.2,
      activeStaffCount: 18,
      guestSatisfactionScore: 90.1,
      operationalRiskCount: 1
    });

    // Another tenant's property (for cross-tenant boundary verification)
    this.propertyKpis.set('prop_azure_bay', {
      propertyId: 'prop_azure_bay',
      propertyName: 'Azure Bay Boutique Inn',
      tenantId: 'tenant_azure_coastal',
      occupancyPct: 65.0,
      adr: 280.0,
      revPar: 182.0,
      activeStaffCount: 10,
      guestSatisfactionScore: 94.5,
      operationalRiskCount: 0
    });

    // Default ML Model entries
    this.modelRegistry.set('occ_forecast_v2', {
      modelId: 'occ_forecast_v2',
      modelName: 'OccupancyHorizonNet',
      version: '2.1.0',
      domain: 'OCCUPANCY_FORECAST',
      stage: 'DEPLOYED',
      accuracyMetrics: {
        mae: 2.1,
        rmse: 3.4,
        biasPct: +0.2,
        sampleSize: 1500,
        lastEvaluatedAt: '2026-11-15T12:00:00Z'
      },
      deployedAt: '2026-11-10T00:00:00Z',
      previousStableVersion: '2.0.4'
    });

    this.modelRegistry.set('rate_opt_v3', {
      modelId: 'rate_opt_v3',
      modelName: 'ElasticRateOptimizer',
      version: '3.0.0-rc2',
      domain: 'RATE_OPTIMIZATION',
      stage: 'CANARY',
      accuracyMetrics: {
        mae: 3.5,
        rmse: 5.1,
        biasPct: -0.4,
        sampleSize: 850,
        lastEvaluatedAt: '2026-11-17T18:00:00Z'
      },
      deployedAt: '2026-11-17T00:00:00Z',
      previousStableVersion: '2.8.2'
    });
  }

  /**
   * Portfolio KPI aggregation with tenant boundary enforcement.
   * INVARIANT: Never leaks properties belonging to another tenantId.
   */
  public getPortfolioKpis(tenantId: string): {
    properties: PropertyKpiSummaryV2[];
    portfolioAverageOccupancyPct: number;
    portfolioAverageAdr: number;
    portfolioAverageRevPar: number;
    portfolioAverageGss: number;
    totalOpenRisks: number;
  } {
    const properties = Array.from(this.propertyKpis.values()).filter(p => p.tenantId === tenantId);

    if (properties.length === 0) {
      return {
        properties: [],
        portfolioAverageOccupancyPct: 0,
        portfolioAverageAdr: 0,
        portfolioAverageRevPar: 0,
        portfolioAverageGss: 0,
        totalOpenRisks: 0
      };
    }

    const totalOcc = properties.reduce((sum, p) => sum + p.occupancyPct, 0);
    const totalAdr = properties.reduce((sum, p) => sum + p.adr, 0);
    const totalRevPar = properties.reduce((sum, p) => sum + p.revPar, 0);
    const totalGss = properties.reduce((sum, p) => sum + p.guestSatisfactionScore, 0);
    const totalRisks = properties.reduce((sum, p) => sum + p.operationalRiskCount, 0);

    return {
      properties,
      portfolioAverageOccupancyPct: Math.round((totalOcc / properties.length) * 10) / 10,
      portfolioAverageAdr: Math.round((totalAdr / properties.length) * 100) / 100,
      portfolioAverageRevPar: Math.round((totalRevPar / properties.length) * 100) / 100,
      portfolioAverageGss: Math.round((totalGss / properties.length) * 10) / 10,
      totalOpenRisks: totalRisks
    };
  }

  public getAllModels(): ModelRegistryEntryV2[] {
    return Array.from(this.modelRegistry.values());
  }

  public getModel(modelId: string): ModelRegistryEntryV2 | undefined {
    return this.modelRegistry.get(modelId);
  }

  public registerModel(entry: ModelRegistryEntryV2): void {
    this.modelRegistry.set(entry.modelId, entry);
  }

  /**
   * Safely rolls back a model version to its previous stable version.
   */
  public rollbackModel(modelId: string): { success: boolean; rolledBackToVersion?: string; error?: string } {
    const model = this.modelRegistry.get(modelId);
    if (!model) {
      return { success: false, error: 'Model not found in registry.' };
    }

    if (!model.previousStableVersion) {
      return { success: false, error: 'No previous stable version recorded for rollback.' };
    }

    const previousVer = model.previousStableVersion;
    model.version = previousVer;
    model.stage = 'DEPLOYED';
    model.accuracyMetrics.lastEvaluatedAt = new Date().toISOString();

    return {
      success: true,
      rolledBackToVersion: previousVer
    };
  }

  /**
   * Evaluates model predictions against ground truth actuals.
   * Calculates Mean Absolute Error, Root Mean Square Error, and Bias.
   */
  public evaluateModelAgainstActuals(
    modelId: string,
    pairs: Array<{ predicted: number; actual: number }>
  ): { mae: number; rmse: number; biasPct: number; sampleSize: number } {
    if (pairs.length === 0) {
      return { mae: 0, rmse: 0, biasPct: 0, sampleSize: 0 };
    }

    let absoluteErrorsSum = 0;
    let squaredErrorsSum = 0;
    let signedErrorSum = 0;
    let actualsSum = 0;

    for (const p of pairs) {
      const error = p.predicted - p.actual;
      absoluteErrorsSum += Math.abs(error);
      squaredErrorsSum += error * error;
      signedErrorSum += error;
      actualsSum += p.actual;
    }

    const n = pairs.length;
    const mae = Math.round((absoluteErrorsSum / n) * 100) / 100;
    const rmse = Math.round(Math.sqrt(squaredErrorsSum / n) * 100) / 100;
    const meanActual = actualsSum / n || 1;
    const biasPct = Math.round(((signedErrorSum / n) / meanActual) * 1000) / 10;

    const model = this.modelRegistry.get(modelId);
    if (model) {
      model.accuracyMetrics = {
        mae,
        rmse,
        biasPct,
        sampleSize: n,
        lastEvaluatedAt: new Date().toISOString()
      };
    }

    return { mae, rmse, biasPct, sampleSize: n };
  }
}

export const PortfolioIntelligenceV2 = new PortfolioIntelligenceV2Store();
