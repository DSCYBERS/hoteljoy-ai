// AI HOTEL OS - PHASE 5
// AI Growth Agent & Direct Booking Optimization
// Generates data-driven growth recommendations with verifiable evidence and mandatory human approval

export interface GrowthRecommendation {
  id: string;
  organization_id: string;
  property_id?: string | null;
  category: 'CHANNEL_MIX_SHIFT' | 'ABANDONED_CART_RECOVERY' | 'LOYALTY_INCENTIVE' | 'PARITY_DEFENSE';
  title: string;
  rationale: string;
  evidence_data: {
    direct_share_percentage: number;
    ota_commission_paid: number; // minor units
    abandoned_quotes_count: number;
    potential_commission_savings: number; // minor units
  };
  proposed_action: {
    action_type: 'CREATE_PROMOTION' | 'ACTIVATE_LOYALTY_PERK' | 'SCHEDULE_RECOVERY_CAMPAIGN';
    parameters: Record<string, any>;
  };
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'APPLIED';
  created_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

export class AiGrowthAgentService {
  private static recommendations = new Map<string, GrowthRecommendation>();

  public static generateGrowthPlan(params: {
    organizationId: string;
    propertyId?: string | null;
    channelMix: {
      directRevenue: number; // minor units
      otaRevenue: number; // minor units
      avgOtaCommissionRate: number; // e.g. 0.18 (18%)
      abandonedQuotesCount: number;
    };
  }): GrowthRecommendation[] {
    const totalRev = params.channelMix.directRevenue + params.channelMix.otaRevenue;
    const directShare = totalRev > 0 ? Math.round((params.channelMix.directRevenue / totalRev) * 100) : 0;
    const otaCommissionPaid = Math.round(params.channelMix.otaRevenue * params.channelMix.avgOtaCommissionRate);
    const potentialSavings = Math.round(otaCommissionPaid * 0.35); // shifting 35% of OTA to direct

    const recs: GrowthRecommendation[] = [];

    // 1. Direct Share Shift Recommendation
    if (directShare < 50) {
      const rec1Id = `gro_${Date.now()}_1`;
      const rec1: GrowthRecommendation = {
        id: rec1Id,
        organization_id: params.organizationId,
        property_id: params.propertyId || null,
        category: 'CHANNEL_MIX_SHIFT',
        title: 'Launch "Book Direct & Save" Loyalty Incentive',
        rationale: `Direct booking share is currently only ${directShare}%. An estimated ${(otaCommissionPaid / 100).toFixed(2)} was paid in OTA commissions. Offering a 5% loyalty discount with free breakfast can save up to ${(potentialSavings / 100).toFixed(2)} in net distributor commission.`,
        evidence_data: {
          direct_share_percentage: directShare,
          ota_commission_paid: otaCommissionPaid,
          abandoned_quotes_count: params.channelMix.abandonedQuotesCount,
          potential_commission_savings: potentialSavings,
        },
        proposed_action: {
          action_type: 'CREATE_PROMOTION',
          parameters: {
            code: 'DIRECTSAVE5',
            discountType: 'PERCENTAGE',
            discountValue: 5,
            perk: 'Complimentary High-Speed WiFi & Breakfast',
          },
        },
        risk_level: 'LOW',
        status: 'PENDING_REVIEW',
        created_at: new Date().toISOString(),
      };
      this.recommendations.set(rec1Id, rec1);
      recs.push(rec1);
    }

    // 2. Abandoned Quote Recovery
    if (params.channelMix.abandonedQuotesCount > 5) {
      const rec2Id = `gro_${Date.now()}_2`;
      const rec2: GrowthRecommendation = {
        id: rec2Id,
        organization_id: params.organizationId,
        property_id: params.propertyId || null,
        category: 'ABANDONED_CART_RECOVERY',
        title: 'Automate Opted-In Checkout Salvage Notification',
        rationale: `Detected ${params.channelMix.abandonedQuotesCount} recent abandoned booking quotes within the 15-minute TTL. Triggering a 10% flash discount to opted-in guest profiles can recover an estimated 15-20% of lost reservations.`,
        evidence_data: {
          direct_share_percentage: directShare,
          ota_commission_paid: otaCommissionPaid,
          abandoned_quotes_count: params.channelMix.abandonedQuotesCount,
          potential_commission_savings: Math.round(potentialSavings * 0.2),
        },
        proposed_action: {
          action_type: 'SCHEDULE_RECOVERY_CAMPAIGN',
          parameters: {
            couponCode: 'RETURN10',
            channel: 'EMAIL',
            audience: 'ABANDONED_QUOTES',
          },
        },
        risk_level: 'LOW',
        status: 'PENDING_REVIEW',
        created_at: new Date().toISOString(),
      };
      this.recommendations.set(rec2Id, rec2);
      recs.push(rec2);
    }

    return recs;
  }

  public static reviewRecommendation(
    recommendationId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewedBy: string
  ): GrowthRecommendation {
    const rec = this.recommendations.get(recommendationId);
    if (!rec) throw new Error('Growth recommendation not found');

    rec.status = decision;
    rec.reviewed_at = new Date().toISOString();
    rec.reviewed_by = reviewedBy;
    return rec;
  }

  public static listRecommendations(organizationId: string): GrowthRecommendation[] {
    return Array.from(this.recommendations.values()).filter(r => r.organization_id === organizationId);
  }

  public static clear(): void {
    this.recommendations.clear();
  }
}
