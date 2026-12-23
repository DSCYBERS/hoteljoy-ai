/**
 * Data Quality & Freshness Engine for Revenue Command Center V2
 * Evaluates telemetry freshness, sync lag, and data reconciliation integrity.
 */

export type DataFreshnessStatus = 'FRESH' | 'DELAYED' | 'STALE' | 'PARTIAL' | 'UNAVAILABLE';

export interface DataQualityReport {
  propertyId: string;
  status: DataFreshnessStatus;
  lastSyncedAt: string;
  lagSeconds: number;
  unreconciledFolios: number;
  pendingSyncJobs: number;
  dataConfidenceScore: number; // 0 - 100
  warnings: string[];
}

export interface MetricDenominatorParams {
  totalPhysicalRooms: number;
  outOfServiceRooms: number;
  outOfOrderRooms: number;
  paidOccupiedRooms: number;
  complimentaryRooms: number;
  houseUseRooms: number;
  totalRoomRevenueCents: number;
  totalAncillaryRevenueCents: number;
  totalOtaCommissionCents: number;
  operatingExpensesCents?: number;
}

export interface NormalizedRevenueMetrics {
  sellableInventory: number;
  totalInventory: number;
  outOfServiceRooms: number;
  outOfOrderRooms: number;
  paidOccupiedRooms: number;
  complimentaryRooms: number;
  houseUseRooms: number;
  totalOccupiedRooms: number;
  occupancyRatePct: number;
  adrCents: number;
  revparCents: number;
  trevparCents: number;
  netRevparCents: number;
  gopparCents: number;
}

export class DataQualityService {
  /**
   * Evaluates the data freshness and confidence score for a property.
   */
  static assessFreshness(params: {
    propertyId: string;
    lastSyncedAt: Date | string;
    now?: Date;
    unreconciledFolios?: number;
    pendingSyncJobs?: number;
    hasChannelErrors?: boolean;
  }): DataQualityReport {
    const now = params.now ? new Date(params.now) : new Date();
    const lastSync = new Date(params.lastSyncedAt);
    const lagSeconds = Math.max(0, Math.floor((now.getTime() - lastSync.getTime()) / 1000));
    
    const warnings: string[] = [];
    let status: DataFreshnessStatus = 'FRESH';
    let confidence = 100;

    if (lagSeconds > 3600) {
      status = 'STALE';
      confidence -= 40;
      warnings.push(`Sync lag is ${Math.round(lagSeconds / 60)} minutes behind real-time`);
    } else if (lagSeconds > 600) {
      status = 'DELAYED';
      confidence -= 15;
      warnings.push(`Sync lag is ${Math.round(lagSeconds / 60)} minutes behind real-time`);
    }

    if (params.unreconciledFolios && params.unreconciledFolios > 0) {
      confidence -= Math.min(25, params.unreconciledFolios * 5);
      warnings.push(`${params.unreconciledFolios} unclosed folios pending night audit settlement`);
    }

    if (params.pendingSyncJobs && params.pendingSyncJobs > 5) {
      confidence -= 15;
      warnings.push(`${params.pendingSyncJobs} outbox sync jobs in backpressure queue`);
    }

    if (params.hasChannelErrors) {
      status = status === 'STALE' ? 'STALE' : 'PARTIAL';
      confidence -= 20;
      warnings.push('One or more connected OTA channels reported synchronization warnings');
    }

    return {
      propertyId: params.propertyId,
      status,
      lastSyncedAt: lastSync.toISOString(),
      lagSeconds,
      unreconciledFolios: params.unreconciledFolios || 0,
      pendingSyncJobs: params.pendingSyncJobs || 0,
      dataConfidenceScore: Math.max(0, confidence),
      warnings,
    };
  }

  /**
   * Computes exact revenue metrics respecting strict hotel domain exclusions:
   * - Out-of-service (OOS) excluded from sellable denominator
   * - Out-of-order (OOO) remains in denominator
   * - Complimentary & House Use excluded from ADR revenue-producing denominator
   */
  static computeNormalizedMetrics(params: MetricDenominatorParams): NormalizedRevenueMetrics {
    const sellable = Math.max(0, params.totalPhysicalRooms - params.outOfServiceRooms);
    const totalOccupied = params.paidOccupiedRooms + params.complimentaryRooms + params.houseUseRooms;
    
    const occupancyRatePct = sellable > 0 
      ? Math.round((totalOccupied / sellable) * 10000) / 100 
      : 0;

    const adrCents = params.paidOccupiedRooms > 0 
      ? Math.round(params.totalRoomRevenueCents / params.paidOccupiedRooms) 
      : 0;

    const revparCents = sellable > 0 
      ? Math.round(params.totalRoomRevenueCents / sellable) 
      : 0;

    const totalRevenueCents = params.totalRoomRevenueCents + params.totalAncillaryRevenueCents;
    const trevparCents = sellable > 0 
      ? Math.round(totalRevenueCents / sellable) 
      : 0;

    const netRoomRevenueCents = Math.max(0, params.totalRoomRevenueCents - params.totalOtaCommissionCents);
    const netRevparCents = sellable > 0 
      ? Math.round(netRoomRevenueCents / sellable) 
      : 0;

    const grossOperatingProfitCents = (totalRevenueCents - (params.operatingExpensesCents || 0));
    const gopparCents = sellable > 0 
      ? Math.round(grossOperatingProfitCents / sellable) 
      : 0;

    return {
      sellableInventory: sellable,
      totalInventory: params.totalPhysicalRooms,
      outOfServiceRooms: params.outOfServiceRooms,
      outOfOrderRooms: params.outOfOrderRooms,
      paidOccupiedRooms: params.paidOccupiedRooms,
      complimentaryRooms: params.complimentaryRooms,
      houseUseRooms: params.houseUseRooms,
      totalOccupiedRooms: totalOccupied,
      occupancyRatePct,
      adrCents,
      revparCents,
      trevparCents,
      netRevparCents,
      gopparCents,
    };
  }
}
