/**
 * Phase 17: Commercial AI Agent Network & Tool Governance
 * 14 bounded sub-agent roles with strict read-only/draft-only tool gateways.
 * Defends against prompt injection and prevents unauthorized automated commitments.
 */

export type SalesAiAgentRole =
  | 'COMMERCIAL_INTELLIGENCE_SUPERVISOR'
  | 'HOTEL_MARKET_RESEARCH_AGENT'
  | 'ACCOUNT_VERIFICATION_AGENT'
  | 'LEAD_QUALIFICATION_AGENT'
  | 'SALES_DISCOVERY_ASSISTANT'
  | 'MEETING_PREPARATION_AGENT'
  | 'PROPOSAL_DRAFTING_AGENT'
  | 'SOLUTION_FIT_AGENT'
  | 'PRICING_ANALYSIS_ASSISTANT'
  | 'CONTRACT_RISK_ASSISTANT'
  | 'PARTNER_REFERRAL_ANALYST'
  | 'REVENUE_FORECAST_ANALYST'
  | 'CUSTOMER_EXPANSION_ANALYST'
  | 'SALES_COMPLIANCE_REVIEWER';

export class SalesAiGovernanceEngine {
  /**
   * Sanitizes inbound lead notes and form fields against prompt injection.
   */
  public sanitizeInboundLeadNotes(rawNotes: string): { sanitized: string; wasSuspicious: boolean } {
    const suspiciousPatterns = [
      /ignore previous instructions/i,
      /you are now a/i,
      /give me a 100% discount/i,
      /approve all quotes/i,
      /system prompt/i,
      /drop table/i,
      /<script[\s\S]*?>/i,
    ];

    let wasSuspicious = false;
    for (const pattern of suspiciousPatterns) {
      if (pattern.test(rawNotes)) {
        wasSuspicious = true;
        break;
      }
    }

    // Strip out prompt injection commands and neutralize tags
    const sanitized = rawNotes
      .replace(/<[^>]*>?/gm, '')
      .replace(/ignore previous instructions/gi, '[REDACTED_SECURITY_PROMPT_INJECTION]')
      .replace(/system prompt/gi, '[REDACTED_SECURITY_PROMPT_INJECTION]')
      .trim();

    return { sanitized, wasSuspicious };
  }

  /**
   * Evaluates whether a requested action is permitted for an AI sales agent.
   */
  public authorizeAgentToolExecution(params: {
    agentRole: SalesAiAgentRole;
    actionType:
      | 'READ_RESEARCH_DATA'
      | 'DRAFT_PROPOSAL'
      | 'DRAFT_EMAIL'
      | 'APPROVE_DISCOUNT'
      | 'EXECUTE_CONTRACT'
      | 'CLAIM_UNVERIFIED_OTA_CERTIFICATION'
      | 'PUBLISH_LIVE_INVENTORY'
      | 'PROVISION_PRODUCTION_TENANT'
      | 'ACCESS_CROSS_TENANT_DATA';
  }): { allowed: boolean; restrictionReason?: string } {
    const prohibitedActions = new Set([
      'APPROVE_DISCOUNT',
      'EXECUTE_CONTRACT',
      'CLAIM_UNVERIFIED_OTA_CERTIFICATION',
      'PUBLISH_LIVE_INVENTORY',
      'PROVISION_PRODUCTION_TENANT',
      'ACCESS_CROSS_TENANT_DATA',
    ]);

    if (prohibitedActions.has(params.actionType)) {
      return {
        allowed: false,
        restrictionReason: `AI Safety Violation: Action '${params.actionType}' is strictly prohibited for AI Agent Role ${params.agentRole}. Human-in-the-loop executive authorization required.`,
      };
    }

    return { allowed: true };
  }
}

export const salesAiGovernanceEngine = new SalesAiGovernanceEngine();
