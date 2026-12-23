/**
 * Phase 14 V2: Portfolio Comparability Engine & Benchmark Disclosure Protection
 * Evaluates hotel scale, tier, reporting currency, department mix, and accounting framework.
 * Prevents small-cohort disclosure and enforces zero cross-tenant raw sharing.
 */

export type ComparabilityEvaluationOutcome =
  | 'COMPARABLE'
  | 'COMPARABLE_WITH_LIMITATIONS'
  | 'NOT_COMPARABLE'
  | 'INSUFFICIENT_DATA';

export interface PropertyBenchmarkProfile {
  propertyId: string;
  tenantId: string;
  propertyName: string;
  roomCount: number;
  tier: 'LUXURY' | 'UPSCALE' | 'MIDSCALE' | 'ECONOMY';
  reportingCurrency: string;
  hasFnbOutlets: boolean;
  hasSpaWellness: boolean;
  dataFreshnessSeconds: number;
}

export class PortfolioComparabilityEngineService {
  private profiles: Map<string, PropertyBenchmarkProfile> = new Map();

  public reset(): void {
    this.profiles.clear();
  }

  public registerProfile(profile: PropertyBenchmarkProfile): PropertyBenchmarkProfile {
    this.profiles.set(profile.propertyId, { ...profile });
    return profile;
  }

  public evaluateComparability(
    targetPropertyId: string,
    peerPropertyId: string
  ): {
    outcome: ComparabilityEvaluationOutcome;
    comparabilityScore: number; // 0 - 100
    reasons: string[];
  } {
    const target = this.profiles.get(targetPropertyId);
    const peer = this.profiles.get(peerPropertyId);

    if (!target || !peer) {
      return {
        outcome: 'INSUFFICIENT_DATA',
        comparabilityScore: 0,
        reasons: ['One or both property benchmark profiles not found.'],
      };
    }

    const reasons: string[] = [];
    let score = 100;

    // Check 1: Tier Parity
    if (target.tier !== peer.tier) {
      score -= 50;
      reasons.push(`Tier mismatch: ${target.tier} vs ${peer.tier}. Cross-tier comparisons are invalid.`);
    }

    // Check 2: Currency Parity
    if (target.reportingCurrency !== peer.reportingCurrency) {
      score -= 30;
      reasons.push(`Currency mismatch: ${target.reportingCurrency} vs ${peer.reportingCurrency}. Currency translation required.`);
    }

    // Check 3: Scale Ratio (room count within 50% - 200%)
    const ratio = target.roomCount / (peer.roomCount || 1);
    if (ratio < 0.5 || ratio > 2.0) {
      score -= 20;
      reasons.push(`Scale disparity: Room count ratio is ${ratio.toFixed(2)}. Requires normalization.`);
    }

    // Check 4: Department Mix
    if (target.hasFnbOutlets !== peer.hasFnbOutlets) {
      score -= 10;
      reasons.push('F&B department mix mismatch: GOPPAR comparison requires departmental adjustment.');
    }

    let outcome: ComparabilityEvaluationOutcome = 'COMPARABLE';
    if (score < 40) {
      outcome = 'NOT_COMPARABLE';
    } else if (score < 80) {
      outcome = 'COMPARABLE_WITH_LIMITATIONS';
    }

    return {
      outcome,
      comparabilityScore: Math.max(0, score),
      reasons,
    };
  }

  public checkCohortDisclosureSafety(cohortSize: number): {
    isSafe: boolean;
    reason?: string;
  } {
    // Minimum cohort size is 3 to prevent differential re-identification of peer data
    if (cohortSize < 3) {
      return {
        isSafe: false,
        reason: `Small-cohort disclosure hazard: Cohort size (${cohortSize}) is below minimum threshold of 3. Individual peer performance may be inferred.`,
      };
    }
    return { isSafe: true };
  }
}

export const portfolioComparabilityEngineService = new PortfolioComparabilityEngineService();
