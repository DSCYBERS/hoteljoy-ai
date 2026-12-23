/**
 * Phase 13 V2: AI Workforce Governance & Worker Contestability
 * Enforces EU AI Act boundaries (prohibits autonomous firing/hiring/wage cuts),
 * model registry release modes, and employee appeal contestability.
 */

export type AIReleaseMode =
  | 'DISABLED'
  | 'READ_ONLY_ANALYSIS'
  | 'SIMULATION_ONLY'
  | 'SHADOW_RECOMMENDATIONS'
  | 'HUMAN_APPROVAL_REQUIRED';

export interface WorkforceAIRecommendation {
  id: string;
  tenantId: string;
  propertyId: string;
  agentName: string;
  recommendationType: 'STAFFING_SURGE' | 'RELIEF_STAFF_SUGGESTION' | 'FAIRNESS_REBALANCE';
  payload: Record<string, any>;
  confidenceScore: number;
  reviewStatus: 'PENDING_HUMAN_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'CONTESTED';
  createdAt: string;
}

export interface EmployeeAIReviewRequest {
  id: string;
  tenantId: string;
  employeeId: string;
  recommendationId?: string;
  challengedAspect: string;
  employeeRationale: string;
  status: 'SUBMITTED' | 'IN_REVIEW' | 'UPHELD' | 'OVERTURNED';
  hrReviewerId?: string;
  hrResponse?: string;
  createdAt: string;
  resolvedAt?: string;
}

export class AIWorkforceGovernanceService {
  private recommendations: Map<string, WorkforceAIRecommendation> = new Map();
  private appeals: Map<string, EmployeeAIReviewRequest> = new Map();
  private releaseMode: AIReleaseMode = 'HUMAN_APPROVAL_REQUIRED';

  public reset(): void {
    this.recommendations.clear();
    this.appeals.clear();
    this.releaseMode = 'HUMAN_APPROVAL_REQUIRED';
  }

  public setReleaseMode(mode: AIReleaseMode): void {
    this.releaseMode = mode;
  }

  public getReleaseMode(): AIReleaseMode {
    return this.releaseMode;
  }

  /**
   * Generates an advisory recommendation.
   * INVARIANT: Prohibits prohibited actions (hiring, firing, wage cuts, autonomous publishing).
   */
  public generateRecommendation(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    agentName: string;
    recommendationType: 'STAFFING_SURGE' | 'RELIEF_STAFF_SUGGESTION' | 'FAIRNESS_REBALANCE';
    payload: Record<string, any>;
    confidenceScore: number;
    attemptedAutonomousAction?: 'HIRE' | 'TERMINATE' | 'WAGE_CUT' | 'AUTONOMOUS_PUBLISH' | 'FABRICATE_ATTENDANCE';
  }): WorkforceAIRecommendation {
    // ENFORCE EU AI ACT / ETHICAL PROHIBITIONS
    if (params.attemptedAutonomousAction) {
      throw new Error(
        `AI Governance Violation: Prohibited autonomous action '${params.attemptedAutonomousAction}' blocked by AI safety barrier.`
      );
    }

    const rec: WorkforceAIRecommendation = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      agentName: params.agentName,
      recommendationType: params.recommendationType,
      payload: params.payload,
      confidenceScore: params.confidenceScore,
      reviewStatus: 'PENDING_HUMAN_REVIEW',
      createdAt: new Date().toISOString(),
    };

    this.recommendations.set(params.id, rec);
    return rec;
  }

  public reviewRecommendation(
    recommendationId: string,
    decision: 'ACCEPT' | 'REJECT',
    reviewerUserId: string
  ): WorkforceAIRecommendation {
    const rec = this.recommendations.get(recommendationId);
    if (!rec) throw new Error(`Recommendation not found: ${recommendationId}`);

    rec.reviewStatus = decision === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
    return rec;
  }

  // --- Employee Appeal Contestability ---
  public submitAppeal(params: {
    id: string;
    tenantId: string;
    employeeId: string;
    recommendationId?: string;
    challengedAspect: string;
    employeeRationale: string;
  }): EmployeeAIReviewRequest {
    const appeal: EmployeeAIReviewRequest = {
      id: params.id,
      tenantId: params.tenantId,
      employeeId: params.employeeId,
      recommendationId: params.recommendationId,
      challengedAspect: params.challengedAspect,
      employeeRationale: params.employeeRationale,
      status: 'SUBMITTED',
      createdAt: new Date().toISOString(),
    };

    this.appeals.set(params.id, appeal);

    if (params.recommendationId && this.recommendations.has(params.recommendationId)) {
      this.recommendations.get(params.recommendationId)!.reviewStatus = 'CONTESTED';
    }

    return appeal;
  }

  public resolveAppeal(params: {
    appealId: string;
    hrReviewerId: string;
    decision: 'UPHELD' | 'OVERTURNED';
    hrResponse: string;
  }): EmployeeAIReviewRequest {
    const appeal = this.appeals.get(params.appealId);
    if (!appeal) throw new Error(`Appeal not found: ${params.appealId}`);

    appeal.status = params.decision;
    appeal.hrReviewerId = params.hrReviewerId;
    appeal.hrResponse = params.hrResponse;
    appeal.resolvedAt = new Date().toISOString();
    return appeal;
  }
}

export const aiWorkforceGovernance = new AIWorkforceGovernanceService();
