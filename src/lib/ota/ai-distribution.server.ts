// AI Distribution Assistant & Revenue Optimization Engine
// Analyzes channel performance, commission leaks, rate parity breaches,
// and recommends dynamic inventory and rate allocations.

export interface ChannelPerformance {
  connectionId: string;
  channelName: string;
  providerSlug: string;
  commissionPct: number;
  bookingsCount: number;
  grossRevenue: number;
  commissionPaid: number;
  netRevenue: number;
  cancellationRatePct: number;
  avgDailyRate: number;
  currentStopSell: boolean;
}

export interface ChannelRecommendation {
  connectionId: string;
  channelName: string;
  action: "BOOST_INVENTORY" | "MAINTAIN" | "THROTTLE" | "STOP_SELL" | "INCREASE_RATE";
  reason: string;
  suggestedMarkupPct?: number;
  priorityScore: number; // 0 to 100
}

export interface DistributionAnalysis {
  directBookingSharePct: number;
  blendedCommissionPct: number;
  totalCommissionPaid: number;
  highRiskChannels: string[];
  recommendations: ChannelRecommendation[];
}

/**
 * Computes channel recommendations based on occupancy, commission margins, and cancellation rates.
 */
export function analyzeDistributionChannels(
  channels: ChannelPerformance[],
  currentOccupancyPct: number,
  directBookingsRevenue: number
): DistributionAnalysis {
  const totalGrossOta = channels.reduce((sum, c) => sum + c.grossRevenue, 0);
  const totalCommission = channels.reduce((sum, c) => sum + c.commissionPaid, 0);
  const totalRevenue = totalGrossOta + directBookingsRevenue;
  const directShare = totalRevenue > 0 ? Math.round((directBookingsRevenue / totalRevenue) * 100) : 0;
  const blendedCommission = totalGrossOta > 0 ? Math.round((totalCommission / totalGrossOta) * 100) : 0;

  const recommendations: ChannelRecommendation[] = [];
  const highRiskChannels: string[] = [];

  for (const ch of channels) {
    const netYieldPct = (100 - ch.commissionPct) * (1 - ch.cancellationRatePct / 100);

    // If occupancy is very high (>80%), protect direct margins by throttling high-commission OTAs
    if (currentOccupancyPct >= 80 && ch.commissionPct >= 18) {
      recommendations.push({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        action: "THROTTLE",
        reason: `High property occupancy (${currentOccupancyPct}%). Throttle allocation to save ${ch.commissionPct}% commission; reserve rooms for direct direct booking engine.`,
        suggestedMarkupPct: ch.commissionPct,
        priorityScore: 90,
      });
      highRiskChannels.push(ch.channelName);
    } else if (ch.cancellationRatePct > 35) {
      recommendations.push({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        action: "INCREASE_RATE",
        reason: `High cancellation rate (${ch.cancellationRatePct}%). Apply non-refundable rate plan or increase advance deposit rules.`,
        suggestedMarkupPct: Math.round(ch.commissionPct + 5),
        priorityScore: 75,
      });
      highRiskChannels.push(ch.channelName);
    } else if (ch.commissionPct <= 12 && ch.cancellationRatePct < 15) {
      recommendations.push({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        action: "BOOST_INVENTORY",
        reason: `Low commission (${ch.commissionPct}%) and dependable conversion (${ch.cancellationRatePct}% cancel). Increase allocation to maximize net yield.`,
        priorityScore: 85,
      });
    } else {
      recommendations.push({
        connectionId: ch.connectionId,
        channelName: ch.channelName,
        action: "MAINTAIN",
        reason: "Performance metrics within balanced distribution parameters.",
        priorityScore: 50,
      });
    }
  }

  // Sort recommendations by priority descending
  recommendations.sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    directBookingSharePct: directShare,
    blendedCommissionPct: blendedCommission,
    totalCommissionPaid: totalCommission,
    highRiskChannels,
    recommendations,
  };
}
