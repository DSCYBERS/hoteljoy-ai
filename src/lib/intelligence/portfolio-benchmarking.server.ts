/**
 * Phase 14: Portfolio Benchmarking & Fair Normalization
 * Multi-property comparative analytics, cohort comparability checks, and normalized indexes.
 * Invariant: Zero cross-tenant raw sharing. Fair comparisons require minimum cohort size.
 */

export type HotelTier = 'LUXURY' | 'UPSCALE' | 'MIDSCALE' | 'ECONOMY';

export interface PropertyProfile {
  propertyId: string;
  tenantId: string;
  propertyName: string;
  roomCount: number;
  tier: HotelTier;
  region: string;
}

export interface BenchmarkCohortResult {
  tenantId: string;
  propertyId: string;
  metricCode: string;
  propertyValue: number;
  cohortSize: number;
  cohortMedian: number;
  indexVsCohort: number; // 100 = parity, >100 = outperforming
  isComparable: boolean;
  comparabilityStatus: 'COMPARABLE' | 'INSUFFICIENT_COMPARABILITY';
  tier: HotelTier;
}

export class PortfolioBenchmarkingService {
  private profiles: Map<string, PropertyProfile> = new Map(); // key: propertyId

  public reset(): void {
    this.profiles.clear();
  }

  public registerProperty(profile: PropertyProfile): PropertyProfile {
    this.profiles.set(profile.propertyId, { ...profile });
    return profile;
  }

  public getProperty(propertyId: string): PropertyProfile | undefined {
    return this.profiles.get(propertyId);
  }

  public listProperties(tenantId: string): PropertyProfile[] {
    return Array.from(this.profiles.values()).filter((p) => p.tenantId === tenantId);
  }

  public calculateBenchmarkIndex(params: {
    tenantId: string;
    propertyId: string;
    metricCode: string;
    propertyValue: number;
    peerValues: Array<{ propertyId: string; value: number }>;
  }): BenchmarkCohortResult {
    const targetProp = this.profiles.get(params.propertyId);
    if (!targetProp || targetProp.tenantId !== params.tenantId) {
      throw new Error(`Property ${params.propertyId} not found in tenant`);
    }

    // Filter peers strictly in the same tenant and same tier
    const sameTierPeers = params.peerValues.filter((pv) => {
      const peerProfile = this.profiles.get(pv.propertyId);
      return peerProfile && peerProfile.tenantId === params.tenantId && peerProfile.tier === targetProp.tier;
    });

    // Comparability requires at least 2 properties in the cohort (target + at least 1 peer)
    const cohortSize = sameTierPeers.length;
    if (cohortSize < 2) {
      return {
        tenantId: params.tenantId,
        propertyId: params.propertyId,
        metricCode: params.metricCode,
        propertyValue: params.propertyValue,
        cohortSize,
        cohortMedian: params.propertyValue,
        indexVsCohort: 100,
        isComparable: false,
        comparabilityStatus: 'INSUFFICIENT_COMPARABILITY',
        tier: targetProp.tier,
      };
    }

    // Compute cohort median
    const sortedValues = sameTierPeers.map((p) => p.value).sort((a, b) => a - b);
    const mid = Math.floor(sortedValues.length / 2);
    const median = sortedValues.length % 2 !== 0
      ? sortedValues[mid]
      : (sortedValues[mid - 1] + sortedValues[mid]) / 2;

    const index = median > 0 ? Number(((params.propertyValue / median) * 100).toFixed(1)) : 100;

    return {
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      metricCode: params.metricCode,
      propertyValue: params.propertyValue,
      cohortSize,
      cohortMedian: median,
      indexVsCohort: index,
      isComparable: true,
      comparabilityStatus: 'COMPARABLE',
      tier: targetProp.tier,
    };
  }

  public rankPortfolioProperties(
    tenantId: string,
    propertyMetrics: Array<{ propertyId: string; value: number }>
  ): Array<{ rank: number; propertyId: string; propertyName: string; value: number; tier: HotelTier }> {
    const valid = propertyMetrics
      .map((pm) => {
        const profile = this.profiles.get(pm.propertyId);
        if (!profile || profile.tenantId !== tenantId) return null;
        return {
          propertyId: pm.propertyId,
          propertyName: profile.propertyName,
          value: pm.value,
          tier: profile.tier,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.value - a.value);

    return valid.map((item, index) => ({
      rank: index + 1,
      ...item,
    }));
  }
}

export const portfolioBenchmarkingService = new PortfolioBenchmarkingService();
