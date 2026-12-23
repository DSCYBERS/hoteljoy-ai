/**
 * Phase 16: Operations FinOps & Capacity Planning Engine
 * Computes granular unit cost attribution across compute, DB storage, queues, and AI tokens.
 */

export interface PropertyCostAttribution {
  id: string;
  organizationId: string;
  propertyId: string;
  billingPeriod: string;
  computeCost: number;
  dbStorageCost: number;
  queueBandwidthCost: number;
  aiTokensCost: number;
  totalAttributedCost: number;
  currency: string;
  generatedAt: string;
}

export interface CapacityForecast {
  forecastHorizonDays: number;
  projectedP95Rps: number;
  projectedDbIops: number;
  projectedStorageGb: number;
  recommendedNodes: number;
  estimatedCostDelta: number;
  createdAt: string;
}

class FinOpsCapacityPlanner {
  private attributions = new Map<string, PropertyCostAttribution>(); // key = propertyId:period

  public recordUsageAndAttributeCost(params: {
    organizationId: string;
    propertyId: string;
    billingPeriod: string;
    apiRequestsCount: number;
    dbStorageGb: number;
    queueMessagesCount: number;
    aiTokensTotal: number;
    currency?: string;
  }): PropertyCostAttribution {
    // Standard cloud unit rates
    const computeCost = Math.round((params.apiRequestsCount / 100000) * 2.5 * 100) / 100; // $2.50 per 100k requests
    const dbStorageCost = Math.round(params.dbStorageGb * 0.15 * 100) / 100; // $0.15 per GB-month
    const queueBandwidthCost = Math.round((params.queueMessagesCount / 50000) * 0.5 * 100) / 100;
    const aiTokensCost = Math.round((params.aiTokensTotal / 1000000) * 1.5 * 100) / 100; // $1.50 per 1M blended tokens

    const totalAttributedCost = Math.round((computeCost + dbStorageCost + queueBandwidthCost + aiTokensCost) * 100) / 100;

    const key = `${params.propertyId}:${params.billingPeriod}`;
    const record: PropertyCostAttribution = {
      id: `fop_${Math.random().toString(36).substring(2, 11)}`,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      billingPeriod: params.billingPeriod,
      computeCost,
      dbStorageCost,
      queueBandwidthCost,
      aiTokensCost,
      totalAttributedCost,
      currency: params.currency ?? 'USD',
      generatedAt: new Date().toISOString(),
    };

    this.attributions.set(key, record);
    return record;
  }

  public forecastCapacity(params: {
    horizonDays: number;
    currentActiveProperties: number;
    currentFleetP95Rps: number;
  }): CapacityForecast {
    const growthRate = params.horizonDays === 90 ? 1.45 : 1.15;
    const projectedP95Rps = Math.round(params.currentFleetP95Rps * growthRate);
    const projectedDbIops = Math.round(projectedP95Rps * 3.5);
    const projectedStorageGb = Math.round(params.currentActiveProperties * 45 * growthRate);
    const recommendedNodes = Math.max(3, Math.ceil(projectedP95Rps / 250));
    const estimatedCostDelta = Math.round((recommendedNodes * 120 - 360) * 100) / 100;

    return {
      forecastHorizonDays: params.horizonDays,
      projectedP95Rps,
      projectedDbIops,
      projectedStorageGb,
      recommendedNodes,
      estimatedCostDelta,
      createdAt: new Date().toISOString(),
    };
  }

  public getCostAttribution(propertyId: string, billingPeriod: string): PropertyCostAttribution | null {
    return this.attributions.get(`${propertyId}:${billingPeriod}`) || null;
  }

  public reset(): void {
    this.attributions.clear();
  }
}

export const finOpsCapacityPlanner = new FinOpsCapacityPlanner();
