/**
 * Multi-Property Portfolio Console Service for Revenue Command Center V2
 * Aggregates portfolio KPIs, benchmarks properties, and strictly enforces organization tenant boundaries.
 */

import { DataQualityService, type MetricDenominatorParams } from './data-quality.server';

export interface PropertyPerformanceSummary {
  propertyId: string;
  propertyName: string;
  organizationId: string;
  currency: string;
  sellableInventory: number;
  paidOccupiedRooms: number;
  occupancyRatePct: number;
  adrCents: number;
  revparCents: number;
  trevparCents: number;
  netRevparCents: number;
  totalRevenueCents: number;
}

export interface PortfolioKpiOverview {
  organizationId: string;
  currency: string;
  propertiesCount: number;
  totalSellableInventory: number;
  totalPaidOccupiedRooms: number;
  portfolioOccupancyRatePct: number;
  portfolioAdrCents: number;
  portfolioRevparCents: number;
  portfolioTotalRevenueCents: number;
  propertyBreakdowns: PropertyPerformanceSummary[];
}

export class PortfolioRevenueService {
  /**
   * Aggregates portfolio metrics across properties belonging to a specific organization.
   * Rejects any property data whose organizationId does not match (tenant boundary enforcement).
   */
  static aggregatePortfolio(
    organizationId: string,
    properties: Array<{
      propertyId: string;
      propertyName: string;
      organizationId: string;
      currency?: string;
      metrics: MetricDenominatorParams;
    }>
  ): PortfolioKpiOverview {
    // 1. Strict Tenancy Boundary Filter
    const authorizedProps = properties.filter((p) => p.organizationId === organizationId);
    
    if (authorizedProps.length === 0) {
      return {
        organizationId,
        currency: 'USD',
        propertiesCount: 0,
        totalSellableInventory: 0,
        totalPaidOccupiedRooms: 0,
        portfolioOccupancyRatePct: 0,
        portfolioAdrCents: 0,
        portfolioRevparCents: 0,
        portfolioTotalRevenueCents: 0,
        propertyBreakdowns: [],
      };
    }

    const baseCurrency = authorizedProps[0].currency || 'USD';
    let totalSellable = 0;
    let totalPaidOccupied = 0;
    let totalGrossRevenue = 0;

    const propertyBreakdowns: PropertyPerformanceSummary[] = authorizedProps.map((p) => {
      const normalized = DataQualityService.computeNormalizedMetrics(p.metrics);
      totalSellable += normalized.sellableInventory;
      totalPaidOccupied += normalized.paidOccupiedRooms;
      totalGrossRevenue += p.metrics.totalRoomRevenueCents + p.metrics.totalAncillaryRevenueCents;

      return {
        propertyId: p.propertyId,
        propertyName: p.propertyName,
        organizationId: p.organizationId,
        currency: p.currency || baseCurrency,
        sellableInventory: normalized.sellableInventory,
        paidOccupiedRooms: normalized.paidOccupiedRooms,
        occupancyRatePct: normalized.occupancyRatePct,
        adrCents: normalized.adrCents,
        revparCents: normalized.revparCents,
        trevparCents: normalized.trevparCents,
        netRevparCents: normalized.netRevparCents,
        totalRevenueCents: p.metrics.totalRoomRevenueCents + p.metrics.totalAncillaryRevenueCents,
      };
    });

    const portfolioOccupancy = totalSellable > 0
      ? Math.round((totalPaidOccupied / totalSellable) * 10000) / 100
      : 0;

    const portfolioAdr = totalPaidOccupied > 0
      ? Math.round(totalGrossRevenue / totalPaidOccupied)
      : 0;

    const portfolioRevpar = totalSellable > 0
      ? Math.round(totalGrossRevenue / totalSellable)
      : 0;

    return {
      organizationId,
      currency: baseCurrency,
      propertiesCount: authorizedProps.length,
      totalSellableInventory: totalSellable,
      totalPaidOccupiedRooms: totalPaidOccupied,
      portfolioOccupancyRatePct: portfolioOccupancy,
      portfolioAdrCents: portfolioAdr,
      portfolioRevparCents: portfolioRevpar,
      portfolioTotalRevenueCents: totalGrossRevenue,
      propertyBreakdowns,
    };
  }
}
