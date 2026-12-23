// AI HOTEL OS — PHASE 5 ULTIMATE V3
// AI Growth Agent System, Authority Boundaries & Campaign Approval State Machine
import { GuestCrmService } from './guest-crm.server';

export type GrowthAgentRole =
  | 'DirectBookingAnalyst'
  | 'ConversionResearchAgent'
  | 'LoyaltyInsightsAgent'
  | 'PromotionStrategyAgent'
  | 'GuestExperienceAnalyst'
  | 'CorporateSalesAnalyst'
  | 'BrandContentAssistant'
  | 'PortfolioGrowthSupervisor';

export interface GrowthAgentDescriptor {
  role: GrowthAgentRole;
  description: string;
  allowedActions: string[];
  restrictedActions: string[];
}

export const GROWTH_AGENTS_CATALOG: Record<GrowthAgentRole, GrowthAgentDescriptor> = {
  DirectBookingAnalyst: {
    role: 'DirectBookingAnalyst',
    description: 'Analyzes direct booking conversion rates, abandoned checkout patterns, and channel mix.',
    allowedActions: ['readFunnelMetrics', 'calculateChannelMix', 'draftOfferRecommendation'],
    restrictedActions: ['publishPromotion', 'alterNightlyRate', 'sendMarketingMessage'],
  },
  ConversionResearchAgent: {
    role: 'ConversionResearchAgent',
    description: 'Formulates A/B experiment hypotheses for booking funnel optimization.',
    allowedActions: ['readExperimentResults', 'draftAbTestHypothesis'],
    restrictedActions: ['modifyPricingPolicy', 'deployLiveCode'],
  },
  LoyaltyInsightsAgent: {
    role: 'LoyaltyInsightsAgent',
    description: 'Monitors member engagement, tier progression, and reward liabilities.',
    allowedActions: ['readLoyaltyStats', 'calculateProgramLiability', 'draftRewardIncentive'],
    restrictedActions: ['grantManualPoints', 'modifyLedger', 'waivePolicyRestrictions'],
  },
  PromotionStrategyAgent: {
    role: 'PromotionStrategyAgent',
    description: 'Simulates promotional campaigns and estimates net distributor commission savings.',
    allowedActions: ['simulatePromotionImpact', 'draftCouponCampaign'],
    restrictedActions: ['publishCoupon', 'changeInventoryAllotment'],
  },
  GuestExperienceAnalyst: {
    role: 'GuestExperienceAnalyst',
    description: 'Summarizes verified guest preferences and pre-arrival service requests.',
    allowedActions: ['readAggregatedPreferences', 'draftPersonalizedGreeting'],
    restrictedActions: ['sharePiiCrossTenant', 'alterGuestConsent'],
  },
  CorporateSalesAnalyst: {
    role: 'CorporateSalesAnalyst',
    description: 'Audits corporate contract rate utilization and credit exposure risks.',
    allowedActions: ['readContractUtilization', 'highlightCreditRisk'],
    restrictedActions: ['alterCreditLimit', 'approveOverdueReceivables'],
  },
  BrandContentAssistant: {
    role: 'BrandContentAssistant',
    description: 'Drafts multilingual property descriptions, SEO metadata, and dining showcases.',
    allowedActions: ['generateDraftCopy', 'suggestSeoKeywords', 'formatJsonLdSchema'],
    restrictedActions: ['publishWebsiteLive', 'injectRawJavaScript'],
  },
  PortfolioGrowthSupervisor: {
    role: 'PortfolioGrowthSupervisor',
    description: 'Synthesizes portfolio-wide direct revenue opportunities and cross-property synergy.',
    allowedActions: ['aggregatePortfolioMetrics', 'compileGrowthReport'],
    restrictedActions: ['executeFinancialPayout', 'modifyTenantPlan'],
  },
};

export type CampaignWorkflowState =
  | 'DRAFT'
  | 'VALIDATING'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'SCHEDULED'
  | 'SENDING'
  | 'PARTIALLY_DELIVERED'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export interface V3MarketingCampaign {
  id: string;
  organizationId: string;
  propertyId?: string;
  name: string;
  subject: string;
  body: string;
  targetGuestIds: string[];
  status: CampaignWorkflowState;
  approvedBy?: string;
  sentAt?: string;
  deliveredCount: number;
  suppressedCount: number;
  createdAt: string;
}

export class AiGrowthAgentsV3Service {
  private static campaigns: Map<string, V3MarketingCampaign> = new Map();

  /**
   * Enforces AI operational authority boundaries. Rejects any attempt by AI to perform restricted actions.
   */
  static evaluateAgentAction(agentRole: GrowthAgentRole, attemptedAction: string): { permitted: boolean; reason?: string } {
    const descriptor = GROWTH_AGENTS_CATALOG[agentRole];
    if (!descriptor) return { permitted: false, reason: 'Unknown agent role' };

    if (descriptor.restrictedActions.includes(attemptedAction)) {
      return {
        permitted: false,
        reason: `Operational Authority Boundary Violation: ${agentRole} is strictly prohibited from executing '${attemptedAction}'. Human manager authorization required.`,
      };
    }

    if (!descriptor.allowedActions.includes(attemptedAction)) {
      return {
        permitted: false,
        reason: `Action '${attemptedAction}' is outside the authorized scope of ${agentRole}.`,
      };
    }

    return { permitted: true };
  }

  static createCampaignDraft(params: {
    organizationId: string;
    propertyId?: string;
    name: string;
    subject: string;
    body: string;
    targetGuestIds: string[];
  }): V3MarketingCampaign {
    const id = `cmp_v3_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const campaign: V3MarketingCampaign = {
      id,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      name: params.name,
      subject: params.subject,
      body: params.body,
      targetGuestIds: params.targetGuestIds,
      status: 'PENDING_APPROVAL',
      deliveredCount: 0,
      suppressedCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.campaigns.set(id, campaign);
    return campaign;
  }

  static approveCampaign(campaignId: string, managerUserId: string): V3MarketingCampaign {
    const campaign = this.campaigns.get(campaignId);
    if (!campaign) throw new Error('Campaign not found');

    campaign.status = 'APPROVED';
    campaign.approvedBy = managerUserId;
    return campaign;
  }

  /**
   * Dispatches campaign with dynamic send-time consent re-validation.
   * Invariant: Any guest who unsubscribed after approval MUST be dynamically suppressed.
   */
  static dispatchCampaign(campaignId: string): { sent: number; suppressed: number; status: CampaignWorkflowState } {
    const campaign = this.campaigns.get(campaignId);
    if (!campaign) throw new Error('Campaign not found');

    if (campaign.status !== 'APPROVED') {
      throw new Error(`Cannot dispatch campaign in state '${campaign.status}'. Must be APPROVED first.`);
    }

    campaign.status = 'SENDING';
    let sentCount = 0;
    let suppressedCount = 0;

    for (const guestId of campaign.targetGuestIds) {
      // Re-validate consent right at send time
      const isPermitted = GuestCrmService.isMarketingPermitted(guestId);
      if (isPermitted) {
        sentCount++;
      } else {
        suppressedCount++;
      }
    }

    campaign.status = 'COMPLETED';
    campaign.sentAt = new Date().toISOString();
    campaign.deliveredCount = sentCount;
    campaign.suppressedCount = suppressedCount;

    return {
      sent: sentCount,
      suppressed: suppressedCount,
      status: campaign.status,
    };
  }

  static reset(): void {
    this.campaigns.clear();
  }
}
