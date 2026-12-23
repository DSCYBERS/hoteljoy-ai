import { networkTrustGateway, type NetworkAccessRequest } from './network-trust-gateway.server';

export interface RegionalPropertyMetrics {
  propertyId: string;
  region: string;
  metricVersion: number;
  currency: string;
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  roomRevenue: number;
  laborExpense: number;
  energyKwh: number;
  cohortCount?: number;
  freshnessSeconds: number;
  isOnline: boolean;
}

export interface FederatedPortfolioQuery {
  networkId: string;
  requestingPrincipal: string;
  requestedMetricIds: string[];
  period: { start: string; end: string };
  expectedMetricVersion?: number;
  targetCurrency?: string;
  regions?: string[];
}

export interface FederatedPortfolioResult {
  networkId: string;
  coverageRatio: number; // percentage of properties reporting
  totalAvailableRooms: number;
  totalOccupiedRooms: number;
  totalRoomRevenueUSD: number;
  portfolioOccupancy: number; // calculated as sum(occupied)/sum(available)
  portfolioADR: number; // sum(revenue)/sum(occupied)
  portfolioRevPAR: number; // sum(revenue)/sum(available)
  lineage: {
    propertyCount: number;
    reportingRegions: string[];
    missingRegions: string[];
    dataFreshnessAvgSeconds: number;
    kAnonymityApplied: boolean;
  };
  warnings: string[];
}

export class FederatedAnalyticsEngineService {
  private propertyMetrics = new Map<string, RegionalPropertyMetrics>(); // key: propertyId

  public registerPropertyMetrics(metrics: RegionalPropertyMetrics): void {
    this.propertyMetrics.set(metrics.propertyId, metrics);
  }

  public queryPortfolioMetrics(
    query: FederatedPortfolioQuery,
    accessRequest: NetworkAccessRequest
  ): FederatedPortfolioResult {
    // 1. Evaluate Trust Gateway
    const evalResult = networkTrustGateway.evaluateRequest(accessRequest);
    if (evalResult.decision === 'DENY') {
      throw new Error(`Federated Query Denied by Trust Gateway: ${evalResult.reason}`);
    }

    const targetCurrency = query.targetCurrency || 'USD';
    const warnings: string[] = [];
    const reportingRegions = new Set<string>();
    const missingRegions = new Set<string>(query.regions || []);

    let sumAvailable = 0;
    let sumOccupied = 0;
    let sumRevenue = 0;
    let totalFreshness = 0;
    let reportedProps = 0;
    const allProps = accessRequest.sourcePropertyIds;

    for (const propId of allProps) {
      const pm = this.propertyMetrics.get(propId);
      if (!pm || !pm.isOnline) {
        warnings.push(`Property ${propId} is offline or missing telemetry: marked as UNAVAILABLE.`);
        continue;
      }

      // Check metric version compatibility
      if (query.expectedMetricVersion && pm.metricVersion !== query.expectedMetricVersion) {
        throw new Error(
          `Incompatible Metric Version for property ${propId}: expected v${query.expectedMetricVersion}, found v${pm.metricVersion}`
        );
      }

      // K-Anonymity defense on cohort count if present
      if (pm.cohortCount !== undefined && pm.cohortCount > 0 && pm.cohortCount < 5) {
        warnings.push(`Property ${propId} cohort count ${pm.cohortCount} < 5; suppressed for k-anonymity.`);
        continue;
      }

      // Currency conversion (synthetic rates: EUR = 1.08 USD, GBP = 1.25 USD, USD = 1.0)
      let revUSD = pm.roomRevenue;
      if (pm.currency === 'EUR') revUSD = pm.roomRevenue * 1.08;
      else if (pm.currency === 'GBP') revUSD = pm.roomRevenue * 1.25;

      sumAvailable += pm.availableRooms;
      sumOccupied += pm.occupiedRooms;
      sumRevenue += revUSD;
      totalFreshness += pm.freshnessSeconds;
      reportedProps++;

      reportingRegions.add(pm.region);
      missingRegions.delete(pm.region);
    }

    const coverageRatio = allProps.length > 0 ? reportedProps / allProps.length : 0;
    if (coverageRatio < 1.0) {
      warnings.push(`Partial portfolio data coverage: ${(coverageRatio * 100).toFixed(1)}% properties reported.`);
    }

    // Weighted calculations - NEVER AVERAGE RATIOS DIRECTLY
    const portfolioOccupancy = sumAvailable > 0 ? (sumOccupied / sumAvailable) * 100 : 0;
    const portfolioADR = sumOccupied > 0 ? sumRevenue / sumOccupied : 0;
    const portfolioRevPAR = sumAvailable > 0 ? sumRevenue / sumAvailable : 0;

    return {
      networkId: query.networkId,
      coverageRatio: Number(coverageRatio.toFixed(3)),
      totalAvailableRooms: sumAvailable,
      totalOccupiedRooms: sumOccupied,
      totalRoomRevenueUSD: Number(sumRevenue.toFixed(2)),
      portfolioOccupancy: Number(portfolioOccupancy.toFixed(2)),
      portfolioADR: Number(portfolioADR.toFixed(2)),
      portfolioRevPAR: Number(portfolioRevPAR.toFixed(2)),
      lineage: {
        propertyCount: reportedProps,
        reportingRegions: Array.from(reportingRegions),
        missingRegions: Array.from(missingRegions),
        dataFreshnessAvgSeconds: reportedProps > 0 ? Math.round(totalFreshness / reportedProps) : 0,
        kAnonymityApplied: true,
      },
      warnings,
    };
  }

  public clearAll(): void {
    this.propertyMetrics.clear();
  }
}

export const federatedAnalyticsEngine = new FederatedAnalyticsEngineService();
