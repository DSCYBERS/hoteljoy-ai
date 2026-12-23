/**
 * Pricing Proposal Risk Classification Service for Revenue Command Center V2
 * Deterministically evaluates pricing proposals and assigns risk tiers: LOW, MEDIUM, HIGH, CRITICAL.
 */

export type RiskTier = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ProposalLineItemInput {
  roomTypeId: string;
  roomTypeName?: string;
  startDate: string;
  endDate: string;
  currentRateCents: number;
  proposedRateCents: number;
  floorRateCents?: number;
  ceilingRateCents?: number;
  channels: string[]; // e.g. ["DIRECT", "BOOKING_COM", "EXPEDIA"]
  projectedRoomNights?: number;
}

export interface RiskEvaluationResult {
  tier: RiskTier;
  riskScore: number; // 0 - 100
  requiredApprovals: number; // 1 for Low/Med/High, 2 for Critical
  minimumApproverRank: number; // 60 for Low/Med, 80 for High/Critical
  reasons: string[];
  maxAbsPriceDeltaPct: number;
  totalEstimatedRevenueImpactCents: number;
  channelExposureCount: number;
  maxDateSpanDays: number;
  violatesFloorOrCeiling: boolean;
}

export class PricingRiskService {
  /**
   * Deterministically calculates proposal risk based on price shift, revenue exposure, channel breadth, and date spans.
   */
  static evaluateRisk(lines: ProposalLineItemInput[]): RiskEvaluationResult {
    const reasons: string[] = [];
    let riskScore = 0;
    let maxAbsPriceDeltaPct = 0;
    let totalEstimatedRevenueImpactCents = 0;
    const channelSet = new Set<string>();
    let maxDateSpanDays = 0;
    let violatesFloorOrCeiling = false;

    for (const line of lines) {
      line.channels.forEach((c) => channelSet.add(c));

      // Calculate date span
      const start = new Date(line.startDate).getTime();
      const end = new Date(line.endDate).getTime();
      const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
      if (days > maxDateSpanDays) maxDateSpanDays = days;

      // Price delta
      const deltaCents = line.proposedRateCents - line.currentRateCents;
      const deltaPct = line.currentRateCents > 0
        ? Math.round((deltaCents / line.currentRateCents) * 10000) / 100
        : 0;
      const absDeltaPct = Math.abs(deltaPct);
      if (absDeltaPct > maxAbsPriceDeltaPct) {
        maxAbsPriceDeltaPct = absDeltaPct;
      }

      // Check floor and ceiling
      if (line.floorRateCents && line.proposedRateCents < line.floorRateCents) {
        violatesFloorOrCeiling = true;
        reasons.push(`Proposed rate $${(line.proposedRateCents / 100).toFixed(2)} breaches minimum floor of $${(line.floorRateCents / 100).toFixed(2)}`);
      }
      if (line.ceilingRateCents && line.proposedRateCents > line.ceilingRateCents) {
        violatesFloorOrCeiling = true;
        reasons.push(`Proposed rate $${(line.proposedRateCents / 100).toFixed(2)} breaches maximum ceiling of $${(line.ceilingRateCents / 100).toFixed(2)}`);
      }

      // Estimated revenue impact
      const roomNights = line.projectedRoomNights || days * 10;
      totalEstimatedRevenueImpactCents += Math.abs(deltaCents) * roomNights;
    }

    const channelExposureCount = channelSet.size;

    // Score components
    // Delta contribution (up to 40 pts)
    riskScore += Math.min(40, Math.round(maxAbsPriceDeltaPct * 1.2));
    
    // Revenue impact contribution (up to 30 pts: $10,000 impact = 30 pts)
    const impactDollars = totalEstimatedRevenueImpactCents / 100;
    riskScore += Math.min(30, Math.round((impactDollars / 10000) * 30));

    // Channel exposure contribution (up to 15 pts)
    riskScore += Math.min(15, channelExposureCount * 5);

    // Date span contribution (up to 15 pts)
    riskScore += Math.min(15, Math.round((maxDateSpanDays / 30) * 15));

    if (violatesFloorOrCeiling) {
      riskScore = Math.max(riskScore, 90);
    }

    // Determine Tier
    let tier: RiskTier = 'LOW';
    let requiredApprovals = 1;
    let minimumApproverRank = 60; // Revenue Manager

    if (riskScore >= 75 || maxAbsPriceDeltaPct >= 30 || impactDollars >= 10000 || violatesFloorOrCeiling) {
      tier = 'CRITICAL';
      requiredApprovals = 2; // Dual approval mandatory
      minimumApproverRank = 80; // General Manager
      reasons.push('CRITICAL RISK: Requires dual authorized approvals (Rank 80+)');
    } else if (riskScore >= 50 || maxAbsPriceDeltaPct >= 15 || impactDollars >= 5000) {
      tier = 'HIGH';
      requiredApprovals = 1;
      minimumApproverRank = 80; // General Manager
      reasons.push('HIGH RISK: Requires General Manager approval (Rank 80+)');
    } else if (riskScore >= 25 || maxAbsPriceDeltaPct >= 8 || impactDollars >= 1500) {
      tier = 'MEDIUM';
      requiredApprovals = 1;
      minimumApproverRank = 60; // Revenue Manager
      reasons.push('MEDIUM RISK: Standard Revenue Manager review required (Rank 60+)');
    } else {
      tier = 'LOW';
      requiredApprovals = 1;
      minimumApproverRank = 60;
      reasons.push('LOW RISK: Minimal variance within standard operating bounds');
    }

    return {
      tier,
      riskScore: Math.min(100, Math.max(0, riskScore)),
      requiredApprovals,
      minimumApproverRank,
      reasons,
      maxAbsPriceDeltaPct,
      totalEstimatedRevenueImpactCents,
      channelExposureCount,
      maxDateSpanDays,
      violatesFloorOrCeiling,
    };
  }
}
