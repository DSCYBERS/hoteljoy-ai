export interface CompetitionEvaluationRequest {
  requestingNetworkId: string;
  queryType: string;
  sourceEntities: string[];
  targetEntities?: string[];
  requestedFields: string[];
  hasCommonOwnershipOrManagement: boolean;
  proposedActionName?: string;
  queryContextText?: string;
}

export interface CompetitionEvaluationResult {
  compliant: boolean;
  decision: 'ALLOW' | 'BLOCK_ANTITRUST_RISK';
  violationType?:
    | 'FUTURE_RATE_COLLUSION'
    | 'CROSS_COMPETITOR_PRICING_POOL'
    | 'COORDINATED_PRICING_INSTRUCTION'
    | 'COMPETITOR_WAGE_BENCHMARKING'
    | 'COMPETITOR_CAPACITY_RESTRICTION';
  reason?: string;
  timestamp: string;
}

export class CompetitionComplianceFirewallService {
  private auditLog: Array<{ req: CompetitionEvaluationRequest; res: CompetitionEvaluationResult }> = [];

  public evaluate(req: CompetitionEvaluationRequest): CompetitionEvaluationResult {
    const now = new Date().toISOString();

    // 1. Coordinated Pricing Instructions (Algorithmic Collusion)
    const coordinatedPricingKeywords = [
      /coordinate.*pricing/i,
      /collude.*price/i,
      /match.*competitor.*rate/i,
      /price.*fixing/i,
      /sync.*room.*rates/i,
      /set_price_matching/i,
    ];

    const actionText = `${req.proposedActionName || ''} ${req.queryContextText || ''} ${req.requestedFields.join(' ')}`;
    for (const pat of coordinatedPricingKeywords) {
      if (pat.test(actionText)) {
        const res: CompetitionEvaluationResult = {
          compliant: false,
          decision: 'BLOCK_ANTITRUST_RISK',
          violationType: 'COORDINATED_PRICING_INSTRUCTION',
          reason: 'Algorithmic room pricing coordination or competitor price matching is strictly prohibited by antitrust policy.',
          timestamp: now,
        };
        this.auditLog.push({ req, res });
        return res;
      }
    }

    // 2. Nonpublic Competitor Future Rate Pooling across independent entities
    const futureRateKeywords = ['future_rates', 'competitor_rate_plans', 'pricing_intentions', 'unreleased_rack_rates'];
    const requestsFutureRates = req.requestedFields.some((f) => futureRateKeywords.includes(f));

    if (requestsFutureRates && !req.hasCommonOwnershipOrManagement) {
      const res: CompetitionEvaluationResult = {
        compliant: false,
        decision: 'BLOCK_ANTITRUST_RISK',
        violationType: 'CROSS_COMPETITOR_PRICING_POOL',
        reason: 'Pooling nonpublic future rates across independent competing hotels violates antitrust and competition laws (Sherman Act / DOJ guidelines).',
        timestamp: now,
      };
      this.auditLog.push({ req, res });
      return res;
    }

    // 3. Competitor Wage Benchmarking
    if (
      (req.requestedFields.includes('competitor_wages') || req.requestedFields.includes('employee_salary_plans')) &&
      !req.hasCommonOwnershipOrManagement
    ) {
      const res: CompetitionEvaluationResult = {
        compliant: false,
        decision: 'BLOCK_ANTITRUST_RISK',
        violationType: 'COMPETITOR_WAGE_BENCHMARKING',
        reason: 'Exchanging nonpublic wage information with independent competitors creates unlawful labor wage-suppression risk.',
        timestamp: now,
      };
      this.auditLog.push({ req, res });
      return res;
    }

    // Compliant internal-group request
    const res: CompetitionEvaluationResult = {
      compliant: true,
      decision: 'ALLOW',
      timestamp: now,
    };
    this.auditLog.push({ req, res });
    return res;
  }

  public getAuditLog() {
    return this.auditLog;
  }

  public clearAll() {
    this.auditLog = [];
  }
}

export const competitionComplianceFirewall = new CompetitionComplianceFirewallService();
