// Multi-Property Control Center — Phase 2.5
// Portfolio-level distribution management across hotel groups with strict multi-tenant data boundaries.

export interface PropertyDistributionOverview {
  propertyId: string;
  propertyName: string;
  city: string;
  totalRooms: number;
  connectedChannelsCount: number;
  healthyChannelsCount: number;
  staleChannelsCount: number;
  openConflictsCount: number;
  thirtyDayGrossOtaRevenue: number;
  thirtyDayDirectRevenue: number;
  blendedCommissionPct: number;
  distributionHealth: "HEALTHY" | "DEGRADED" | "CRITICAL";
}

export interface PortfolioDistributionSummary {
  organizationId: string;
  propertiesCount: number;
  totalRoomsInPortfolio: number;
  totalActiveChannels: number;
  totalGrossRevenue: number;
  totalCommissionPaid: number;
  averageCommissionRate: number;
  directBookingRatioPct: number;
  properties: PropertyDistributionOverview[];
}

/**
 * Aggregates portfolio-wide distribution metrics across authorized hotels in an organization.
 */
export function aggregatePortfolioDistribution(
  organizationId: string,
  properties: PropertyDistributionOverview[]
): PortfolioDistributionSummary {
  const totalRooms = properties.reduce((s, p) => s + p.totalRooms, 0);
  const totalChannels = properties.reduce((s, p) => s + p.connectedChannelsCount, 0);
  const totalOtaRev = properties.reduce((s, p) => s + p.thirtyDayGrossOtaRevenue, 0);
  const totalDirectRev = properties.reduce((s, p) => s + p.thirtyDayDirectRevenue, 0);
  const totalRev = totalOtaRev + totalDirectRev;

  const totalCommission = properties.reduce(
    (s, p) => s + Math.round(p.thirtyDayGrossOtaRevenue * (p.blendedCommissionPct / 100)),
    0
  );

  const avgCommission = totalOtaRev > 0 ? Math.round((totalCommission / totalOtaRev) * 100) : 0;
  const directRatio = totalRev > 0 ? Math.round((totalDirectRev / totalRev) * 100) : 0;

  return {
    organizationId,
    propertiesCount: properties.length,
    totalRoomsInPortfolio: totalRooms,
    totalActiveChannels: totalChannels,
    totalGrossRevenue: totalRev,
    totalCommissionPaid: totalCommission,
    averageCommissionRate: avgCommission,
    directBookingRatioPct: directRatio,
    properties,
  };
}
