// AI HOTEL OS - PHASE 5
// Enterprise Multi-Property Analytics Service
// Aggregates direct vs OTA channel mix, conversion funnels, loyalty liabilities, and chain metrics
// All monetary values in integer minor units (cents / paise)

import { LoyaltyEngineService } from './loyalty-engine.server';
import { DirectBookingEngineService } from './direct-booking.server';

export interface PropertyPerformanceMetric {
  property_id: string;
  property_name: string;
  direct_revenue: number; // minor units
  ota_revenue: number; // minor units
  total_revenue: number; // minor units
  direct_share_percentage: number;
  ota_commission_paid: number; // minor units
  direct_savings: number; // minor units
  direct_bookings_count: number;
  ota_bookings_count: number;
}

export interface PortfolioAnalyticsSummary {
  organization_id: string;
  total_properties: number;
  total_direct_revenue: number; // minor units
  total_ota_revenue: number; // minor units
  total_gross_revenue: number; // minor units
  overall_direct_share_percentage: number;
  estimated_ota_commissions_paid: number; // minor units
  direct_channel_commission_savings: number; // minor units
  loyalty_members_count: number;
  loyalty_liability_amount: number; // minor units
  direct_quotes_count: number;
  direct_conversions_count: number;
  direct_conversion_rate_percentage: number;
  properties: PropertyPerformanceMetric[];
}

export class EnterpriseAnalyticsService {
  public static calculatePortfolioMetrics(params: {
    organizationId: string;
    properties: Array<{ id: string; name: string; directRevenue: number; otaRevenue: number; directBookings: number; otaBookings: number }>;
    avgOtaCommissionRate?: number; // default 0.18 (18%)
  }): PortfolioAnalyticsSummary {
    const otaCommRate = params.avgOtaCommissionRate ?? 0.18;
    const propertyMetrics: PropertyPerformanceMetric[] = [];

    let totalDirectRev = 0;
    let totalOtaRev = 0;
    let totalDirectBookings = 0;
    let totalOtaBookings = 0;
    let totalOtaCommission = 0;

    for (const prop of params.properties) {
      const propTotalRev = prop.directRevenue + prop.otaRevenue;
      const directShare = propTotalRev > 0 ? Math.round((prop.directRevenue / propTotalRev) * 100) : 0;
      const otaComm = Math.round(prop.otaRevenue * otaCommRate);
      const directSaved = Math.round(prop.directRevenue * otaCommRate);

      propertyMetrics.push({
        property_id: prop.id,
        property_name: prop.name,
        direct_revenue: prop.directRevenue,
        ota_revenue: prop.otaRevenue,
        total_revenue: propTotalRev,
        direct_share_percentage: directShare,
        ota_commission_paid: otaComm,
        direct_savings: directSaved,
        direct_bookings_count: prop.directBookings,
        ota_bookings_count: prop.otaBookings,
      });

      totalDirectRev += prop.directRevenue;
      totalOtaRev += prop.otaRevenue;
      totalDirectBookings += prop.directBookings;
      totalOtaBookings += prop.otaBookings;
      totalOtaCommission += otaComm;
    }

    const totalGross = totalDirectRev + totalOtaRev;
    const overallDirectShare = totalGross > 0 ? Math.round((totalDirectRev / totalGross) * 100) : 0;
    const totalDirectSavings = Math.round(totalDirectRev * otaCommRate);

    // Calculate loyalty liability
    const loyaltyLiability = LoyaltyEngineService.getLiability(params.organizationId);

    // Calculate quotes conversion
    const directQuotes = totalDirectBookings * 4; // simulated average 25% conversion
    const conversionRate = directQuotes > 0 ? Math.round((totalDirectBookings / directQuotes) * 100) : 0;

    return {
      organization_id: params.organizationId,
      total_properties: params.properties.length,
      total_direct_revenue: totalDirectRev,
      total_ota_revenue: totalOtaRev,
      total_gross_revenue: totalGross,
      overall_direct_share_percentage: overallDirectShare,
      estimated_ota_commissions_paid: totalOtaCommission,
      direct_channel_commission_savings: totalDirectSavings,
      loyalty_members_count: 0, // can be augmented
      loyalty_liability_amount: loyaltyLiability?.total_monetary_liability || 0,
      direct_quotes_count: directQuotes,
      direct_conversions_count: totalDirectBookings,
      direct_conversion_rate_percentage: conversionRate,
      properties: propertyMetrics,
    };
  }
}
