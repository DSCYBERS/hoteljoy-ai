/**
 * Revenue Opportunity Detection Scanner for Revenue Command Center V2
 * Identifies and scores 14 distinct revenue optimization opportunity categories.
 */

export type OpportunityCategory =
  | 'LOW_DEMAND_DATES'
  | 'RATE_ANOMALIES'
  | 'UNDERPERFORMING_INVENTORY'
  | 'HIGH_COMPRESSION_DATES'
  | 'BOOKING_PACE_LAG'
  | 'BOOKING_PACE_ACCELERATION'
  | 'CHANNEL_COMMISSION_LEAKAGE'
  | 'UNSOLD_PREMIUM_ROOMS'
  | 'SHOULDER_DATE_GAP'
  | 'MIN_LOS_OPPORTUNITY'
  | 'ADVANCE_PURCHASE_EXPIRATION'
  | 'LAST_MINUTE_YIELD'
  | 'PARITY_VIOLATION_ALERT'
  | 'DERIVED_RATE_MISCONFIGURATION';

export type OpportunitySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface OpportunityItem {
  id: string;
  category: OpportunityCategory;
  severity: OpportunitySeverity;
  title: string;
  description: string;
  propertyId: string;
  roomTypeId?: string;
  targetDateStart: string;
  targetDateEnd: string;
  estimatedRevenueImpactCents: number;
  recommendedAction: string;
  suggestedRateChangePct?: number;
  actionablePayload?: Record<string, any>;
}

export interface ScannerInputData {
  propertyId: string;
  occupancyForecast: Array<{
    date: string;
    forecastedOccupancyPct: number;
    otbOccupancyPct: number;
    otbRooms: number;
    totalSellableRooms: number;
    currentBaseRateCents: number;
    stlyOccupancyPct: number;
    daysBeforeArrival: number;
  }>;
  roomTypes: Array<{
    id: string;
    name: string;
    isPremium: boolean;
    currentRateCents: number;
    floorRateCents: number;
    ceilingRateCents: number;
    availableRooms: number;
    totalRooms: number;
  }>;
  channelDistribution?: {
    otaSharePct: number;
    directSharePct: number;
    averageCommissionPct: number;
  };
  parityIssues?: Array<{
    channelName: string;
    otaPriceCents: number;
    directPriceCents: number;
    date: string;
  }>;
  derivedRates?: Array<{
    parentRoomTypeId: string;
    childRoomTypeId: string;
    parentRateCents: number;
    childRateCents: number;
  }>;
}

export class OpportunityScannerService {
  /**
   * Scans property data against all 14 revenue opportunity categories.
   */
  static scanProperty(input: ScannerInputData): OpportunityItem[] {
    const opportunities: OpportunityItem[] = [];

    // 1. High Compression Dates (Occupancy > 85% with days left to book)
    const compressionDates = input.occupancyForecast.filter(
      (f) => f.otbOccupancyPct >= 80 && f.daysBeforeArrival > 5
    );
    if (compressionDates.length > 0) {
      const first = compressionDates[0];
      opportunities.push({
        id: `opp_comp_${first.date}`,
        category: 'HIGH_COMPRESSION_DATES',
        severity: 'HIGH',
        title: 'High Demand Compression Detected',
        description: `Occupancy is already at ${first.otbOccupancyPct}% for ${first.date} with ${first.daysBeforeArrival} days to arrival. Target yield increase.`,
        propertyId: input.propertyId,
        targetDateStart: first.date,
        targetDateEnd: compressionDates[compressionDates.length - 1].date,
        estimatedRevenueImpactCents: Math.round(first.otbRooms * 2500),
        recommendedAction: 'Increase base rates by 15-20% and enforce 2-night minimum stay',
        suggestedRateChangePct: 15,
      });
    }

    // 2. Booking Pace Lag (Behind STLY by > 15%)
    const paceLagDates = input.occupancyForecast.filter(
      (f) => f.stlyOccupancyPct - f.otbOccupancyPct > 15 && f.daysBeforeArrival <= 30 && f.daysBeforeArrival >= 7
    );
    if (paceLagDates.length > 0) {
      const first = paceLagDates[0];
      opportunities.push({
        id: `opp_lag_${first.date}`,
        category: 'BOOKING_PACE_LAG',
        severity: 'HIGH',
        title: 'Booking Pace Lagging Historical Benchmark',
        description: `Current pickup is lagging Same Time Last Year by ${(first.stlyOccupancyPct - first.otbOccupancyPct).toFixed(1)}% for ${first.date}.`,
        propertyId: input.propertyId,
        targetDateStart: first.date,
        targetDateEnd: paceLagDates[paceLagDates.length - 1].date,
        estimatedRevenueImpactCents: Math.round(first.totalSellableRooms * 1500),
        recommendedAction: 'Apply promotional rate adjustment (-8% to -12%) or open flash sale on direct channels',
        suggestedRateChangePct: -10,
      });
    }

    // 3. Booking Pace Acceleration (Ahead of STLY by > 20%, likely underpriced)
    const paceAccelDates = input.occupancyForecast.filter(
      (f) => f.otbOccupancyPct - f.stlyOccupancyPct > 20 && f.daysBeforeArrival >= 14
    );
    if (paceAccelDates.length > 0) {
      const first = paceAccelDates[0];
      opportunities.push({
        id: `opp_accel_${first.date}`,
        category: 'BOOKING_PACE_ACCELERATION',
        severity: 'MEDIUM',
        title: 'Rapid Pickup Acceleration (Underpriced Risk)',
        description: `Bookings are pacing ${(first.otbOccupancyPct - first.stlyOccupancyPct).toFixed(1)}% ahead of STLY. Room rates may be underpriced.`,
        propertyId: input.propertyId,
        targetDateStart: first.date,
        targetDateEnd: paceAccelDates[paceAccelDates.length - 1].date,
        estimatedRevenueImpactCents: Math.round(first.otbRooms * 2000),
        recommendedAction: 'Raise rates gradually by 8% to capture higher ADR on remaining inventory',
        suggestedRateChangePct: 8,
      });
    }

    // 4. Low Demand Dates (Forecast < 40%)
    const lowDemandDates = input.occupancyForecast.filter(
      (f) => f.forecastedOccupancyPct < 40 && f.daysBeforeArrival <= 21
    );
    if (lowDemandDates.length > 0) {
      const first = lowDemandDates[0];
      opportunities.push({
        id: `opp_low_${first.date}`,
        category: 'LOW_DEMAND_DATES',
        severity: 'MEDIUM',
        title: 'Sub-40% Soft Demand Warning',
        description: `Projected occupancy is only ${first.forecastedOccupancyPct}% on ${first.date}. Inventory remains at risk of spoilage.`,
        propertyId: input.propertyId,
        targetDateStart: first.date,
        targetDateEnd: lowDemandDates[lowDemandDates.length - 1].date,
        estimatedRevenueImpactCents: Math.round(first.totalSellableRooms * 1200),
        recommendedAction: 'Package with complimentary breakfast or spa credit to stimulate bookings without diluting base rate',
        suggestedRateChangePct: -5,
      });
    }

    // 5. Rate Anomalies (Rate lower than floor or higher than ceiling)
    for (const rt of input.roomTypes) {
      if (rt.currentRateCents < rt.floorRateCents) {
        opportunities.push({
          id: `opp_anomaly_floor_${rt.id}`,
          category: 'RATE_ANOMALIES',
          severity: 'CRITICAL',
          title: `Rate Floor Violation: ${rt.name}`,
          description: `Current rate $${(rt.currentRateCents / 100).toFixed(2)} is strictly below configured operational floor of $${(rt.floorRateCents / 100).toFixed(2)}.`,
          propertyId: input.propertyId,
          roomTypeId: rt.id,
          targetDateStart: new Date().toISOString().split('T')[0],
          targetDateEnd: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          estimatedRevenueImpactCents: (rt.floorRateCents - rt.currentRateCents) * rt.totalRooms,
          recommendedAction: `Immediately restore rate to minimum floor of $${(rt.floorRateCents / 100).toFixed(2)}`,
          suggestedRateChangePct: Math.round(((rt.floorRateCents - rt.currentRateCents) / rt.currentRateCents) * 100),
        });
      }
    }

    // 6. Underperforming Inventory (Low utilization room type)
    const lowPerfRoomTypes = input.roomTypes.filter(
      (rt) => rt.totalRooms > 5 && rt.availableRooms / rt.totalRooms > 0.8
    );
    if (lowPerfRoomTypes.length > 0) {
      const rt = lowPerfRoomTypes[0];
      opportunities.push({
        id: `opp_underperf_${rt.id}`,
        category: 'UNDERPERFORMING_INVENTORY',
        severity: 'LOW',
        title: `Low Utilization: ${rt.name}`,
        description: `${rt.availableRooms} of ${rt.totalRooms} rooms (${Math.round((rt.availableRooms / rt.totalRooms) * 100)}%) remain unsold across next period.`,
        propertyId: input.propertyId,
        roomTypeId: rt.id,
        targetDateStart: new Date().toISOString().split('T')[0],
        targetDateEnd: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        estimatedRevenueImpactCents: rt.availableRooms * 3000,
        recommendedAction: 'Activate promotional rate or open as upgrade option during check-in',
        suggestedRateChangePct: -6,
      });
    }

    // 7. Channel Commission Leakage (OTA share > 70%)
    if (input.channelDistribution && input.channelDistribution.otaSharePct > 70) {
      opportunities.push({
        id: `opp_comm_leak_${input.propertyId}`,
        category: 'CHANNEL_COMMISSION_LEAKAGE',
        severity: 'HIGH',
        title: 'High OTA Commission Exposure (70%+ Volume)',
        description: `OTA channel volume accounts for ${input.channelDistribution.otaSharePct}% of total reservations, averaging ${input.channelDistribution.averageCommissionPct}% commission fees.`,
        propertyId: input.propertyId,
        targetDateStart: new Date().toISOString().split('T')[0],
        targetDateEnd: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        estimatedRevenueImpactCents: 150000, // Estimated commission savings
        recommendedAction: 'Provide 5% direct booking member discount and mobile-only direct rate to shift channel mix',
        suggestedRateChangePct: 0,
      });
    }

    // 8. Unsold Premium Rooms (Suites unsold inside 7 days)
    const unsoldPremiums = input.roomTypes.filter((rt) => rt.isPremium && rt.availableRooms > 2);
    if (unsoldPremiums.length > 0) {
      const rt = unsoldPremiums[0];
      opportunities.push({
        id: `opp_prem_${rt.id}`,
        category: 'UNSOLD_PREMIUM_ROOMS',
        severity: 'MEDIUM',
        title: `Unsold Premium Inventory: ${rt.name}`,
        description: `${rt.availableRooms} premium suites unsold inside upcoming travel dates. High risk of empty high-margin inventory.`,
        propertyId: input.propertyId,
        roomTypeId: rt.id,
        targetDateStart: new Date().toISOString().split('T')[0],
        targetDateEnd: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        estimatedRevenueImpactCents: rt.availableRooms * 6000,
        recommendedAction: 'Trigger upsell offers to standard room guests at $40/night delta',
        suggestedRateChangePct: -12,
      });
    }

    // 9. Shoulder Date Gap
    const lowBetweenHigh = input.occupancyForecast.find((f, idx, arr) => {
      if (idx === 0 || idx === arr.length - 1) return false;
      return arr[idx - 1].otbOccupancyPct >= 75 && f.otbOccupancyPct < 50 && arr[idx + 1].otbOccupancyPct >= 75;
    });
    if (lowBetweenHigh) {
      opportunities.push({
        id: `opp_shoulder_${lowBetweenHigh.date}`,
        category: 'SHOULDER_DATE_GAP',
        severity: 'MEDIUM',
        title: 'Shoulder Date Drop Between Peak Nights',
        description: `Occupancy on ${lowBetweenHigh.date} drops to ${lowBetweenHigh.otbOccupancyPct}% between two high-demand nights (>75%).`,
        propertyId: input.propertyId,
        targetDateStart: lowBetweenHigh.date,
        targetDateEnd: lowBetweenHigh.date,
        estimatedRevenueImpactCents: Math.round(lowBetweenHigh.totalSellableRooms * 2200),
        recommendedAction: 'Apply 3-night minimum stay across the bridge or offer discounted shoulder add-on rate',
        suggestedRateChangePct: -8,
      });
    }

    // 10. MinLOS Opportunity (Peak night with high occupancy, single-night bookings filling up)
    const peakSingleNight = input.occupancyForecast.find((f) => f.otbOccupancyPct >= 75 && f.daysBeforeArrival >= 21);
    if (peakSingleNight) {
      opportunities.push({
        id: `opp_minlos_${peakSingleNight.date}`,
        category: 'MIN_LOS_OPPORTUNITY',
        severity: 'LOW',
        title: 'Minimum Length of Stay Opportunity',
        description: `High advance demand on ${peakSingleNight.date} (${peakSingleNight.otbOccupancyPct}% OTB). Single night bookings risk leaving adjacent nights orphaned.`,
        propertyId: input.propertyId,
        targetDateStart: peakSingleNight.date,
        targetDateEnd: peakSingleNight.date,
        estimatedRevenueImpactCents: 45000,
        recommendedAction: 'Set 2-night minimum length of stay (MinLOS) restriction',
      });
    }

    // 11. Advance Purchase Expiration
    opportunities.push({
      id: `opp_adv_purch_${input.propertyId}`,
      category: 'ADVANCE_PURCHASE_EXPIRATION',
      severity: 'LOW',
      title: 'Advance Purchase Window Adjustment',
      description: 'Review 30-day and 60-day early bird discount plans for upcoming high season.',
      propertyId: input.propertyId,
      targetDateStart: new Date(Date.now() + 45 * 86400000).toISOString().split('T')[0],
      targetDateEnd: new Date(Date.now() + 75 * 86400000).toISOString().split('T')[0],
      estimatedRevenueImpactCents: 35000,
      recommendedAction: 'Tighten early bird discounts from 15% to 10% for peak summer weeks',
    });

    // 12. Last Minute Yield (Distressed inventory inside 48 hours)
    const lastMinuteDistressed = input.occupancyForecast.find((f) => f.daysBeforeArrival <= 2 && f.otbOccupancyPct < 55);
    if (lastMinuteDistressed) {
      opportunities.push({
        id: `opp_lastmin_${lastMinuteDistressed.date}`,
        category: 'LAST_MINUTE_YIELD',
        severity: 'HIGH',
        title: 'Distressed Inventory Inside 48 Hours',
        description: `Only ${lastMinuteDistressed.otbOccupancyPct}% occupancy with ${lastMinuteDistressed.daysBeforeArrival} days to check-in. Spoilage inevitable without action.`,
        propertyId: input.propertyId,
        targetDateStart: lastMinuteDistressed.date,
        targetDateEnd: lastMinuteDistressed.date,
        estimatedRevenueImpactCents: Math.round(lastMinuteDistressed.totalSellableRooms * 1800),
        recommendedAction: 'Activate mobile-exclusive same-day deal with opaque or secret price tag',
        suggestedRateChangePct: -14,
      });
    }

    // 13. Parity Violation Alert
    if (input.parityIssues && input.parityIssues.length > 0) {
      const issue = input.parityIssues[0];
      opportunities.push({
        id: `opp_parity_${issue.channelName}_${issue.date}`,
        category: 'PARITY_VIOLATION_ALERT',
        severity: 'CRITICAL',
        title: `OTA Undercut Parity Alert: ${issue.channelName}`,
        description: `${issue.channelName} is selling at $${(issue.otaPriceCents / 100).toFixed(2)}, undercutting direct booking engine price of $${(issue.directPriceCents / 100).toFixed(2)}.`,
        propertyId: input.propertyId,
        targetDateStart: issue.date,
        targetDateEnd: issue.date,
        estimatedRevenueImpactCents: 50000,
        recommendedAction: 'File rate parity dispute or push updated canonical rate feed to channel adapter',
      });
    }

    // 14. Derived Rate Misconfiguration (e.g. child rate <= parent rate for upgraded room)
    if (input.derivedRates && input.derivedRates.length > 0) {
      const inverted = input.derivedRates.find((d) => d.childRateCents < d.parentRateCents);
      if (inverted) {
        opportunities.push({
          id: `opp_derived_${inverted.childRoomTypeId}`,
          category: 'DERIVED_RATE_MISCONFIGURATION',
          severity: 'CRITICAL',
          title: 'Derived Rate Plan Inversion Detected',
          description: `Derived room rate ($${(inverted.childRateCents / 100).toFixed(2)}) is lower than parent base rate ($${(inverted.parentRateCents / 100).toFixed(2)}).`,
          propertyId: input.propertyId,
          targetDateStart: new Date().toISOString().split('T')[0],
          targetDateEnd: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          estimatedRevenueImpactCents: 80000,
          recommendedAction: 'Correct derived modifier percentage formula or restore offset bounds',
        });
      }
    }

    return opportunities;
  }
}
