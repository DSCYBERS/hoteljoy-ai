/**
 * Phase 17: Hospitality Sales CRM & Opportunity Pipeline
 * Manages 15-stage B2B sales state machine, buying committee roles, tasks, and activity logging.
 * Enforces stage transition prerequisites and optimistic concurrency.
 */

export type OpportunityStage =
  | 'NEW'
  | 'QUALIFYING'
  | 'QUALIFIED'
  | 'DISCOVERY_SCHEDULED'
  | 'DISCOVERY_COMPLETED'
  | 'DEMO_SCHEDULED'
  | 'DEMO_COMPLETED'
  | 'SOLUTION_REVIEW'
  | 'PROPOSAL_DRAFT'
  | 'PROPOSAL_SENT'
  | 'NEGOTIATION'
  | 'LEGAL_REVIEW'
  | 'CONTRACT_PENDING'
  | 'CLOSED_WON'
  | 'CLOSED_LOST'
  | 'ON_HOLD';

export interface CommercialOpportunity {
  id: string;
  accountId: string;
  opportunityName: string;
  stage: OpportunityStage;
  fulfillmentStatus: 'HANDOFF_PENDING' | 'ONBOARDING_STARTED' | 'PILOT_ACTIVE' | 'PRODUCTION_ACTIVE' | 'NOT_APPLICABLE';
  ownerId: string;
  currency: string;
  contractTermMonths: number;
  version: number;
  closeDateTarget?: string;
  actualCloseDate?: string;
  lossReason?: string;
  hasValidatedSolutionReview: boolean;
  hasExecutedContract: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BuyingCommitteeMember {
  contactId: string;
  opportunityId: string;
  fullName: string;
  role: 'HOTEL_GENERAL_MANAGER' | 'HOTEL_OWNER' | 'OPERATIONS_DIRECTOR' | 'REVENUE_MANAGER' | 'IT_MANAGER' | 'CFO' | 'PROCUREMENT_MANAGER' | 'AUTHORIZED_SIGNATORY' | 'IMPLEMENTATION_CONTACT';
  isSignatoryAuthorized: boolean;
  isPrimary: boolean;
}

export interface SalesActivity {
  id: string;
  opportunityId?: string;
  accountId: string;
  contactId?: string;
  channel: 'INBOUND_EMAIL' | 'OUTBOUND_EMAIL' | 'SALES_CALL' | 'DISCOVERY_MEETING' | 'DEMO_SESSION' | 'PROPOSAL_REVIEW' | 'CONTRACT_DISCUSSION';
  purpose: string;
  senderId: string;
  eligibilityResult: string;
  providerAcknowledged: boolean;
  providerEventId?: string;
  notes?: string;
  occurredAt: string;
}

export class CrmOpportunityPipeline {
  private opportunities = new Map<string, CommercialOpportunity>();
  private committee = new Map<string, BuyingCommitteeMember[]>(); // oppId -> members
  private activities: SalesActivity[] = [];

  public createOpportunity(params: {
    id: string;
    accountId: string;
    opportunityName: string;
    ownerId: string;
    currency?: string;
    contractTermMonths?: number;
    closeDateTarget?: string;
  }): CommercialOpportunity {
    const now = new Date().toISOString();
    const opp: CommercialOpportunity = {
      id: params.id,
      accountId: params.accountId,
      opportunityName: params.opportunityName.trim(),
      stage: 'NEW',
      fulfillmentStatus: 'HANDOFF_PENDING',
      ownerId: params.ownerId,
      currency: params.currency ?? 'USD',
      contractTermMonths: params.contractTermMonths ?? 12,
      version: 1,
      closeDateTarget: params.closeDateTarget,
      hasValidatedSolutionReview: false,
      hasExecutedContract: false,
      createdAt: now,
      updatedAt: now,
    };

    this.opportunities.set(opp.id, opp);
    return opp;
  }

  public getOpportunity(id: string): CommercialOpportunity | undefined {
    return this.opportunities.get(id);
  }

  public addCommitteeMember(member: BuyingCommitteeMember): void {
    const list = this.committee.get(member.opportunityId) ?? [];
    list.push(member);
    this.committee.set(member.opportunityId, list);
  }

  public getCommittee(opportunityId: string): BuyingCommitteeMember[] {
    return this.committee.get(opportunityId) ?? [];
  }

  public logActivity(activity: SalesActivity): void {
    this.activities.push(activity);
  }

  public getActivitiesForOpportunity(opportunityId: string): SalesActivity[] {
    return this.activities.filter(a => a.opportunityId === opportunityId);
  }

  public markSolutionReviewCompleted(opportunityId: string): void {
    const opp = this.opportunities.get(opportunityId);
    if (!opp) throw new Error(`Opportunity ${opportunityId} not found`);
    opp.hasValidatedSolutionReview = true;
    opp.version += 1;
    opp.updatedAt = new Date().toISOString();
  }

  public markContractExecuted(opportunityId: string): void {
    const opp = this.opportunities.get(opportunityId);
    if (!opp) throw new Error(`Opportunity ${opportunityId} not found`);
    opp.hasExecutedContract = true;
    opp.version += 1;
    opp.updatedAt = new Date().toISOString();
  }

  public transitionStage(params: {
    id: string;
    targetStage: OpportunityStage;
    expectedVersion: number;
    actorId: string;
    lossReason?: string;
  }): CommercialOpportunity {
    const opp = this.opportunities.get(params.id);
    if (!opp) throw new Error(`Opportunity ${params.id} not found`);

    // 1. Optimistic Concurrency Check
    if (opp.version !== params.expectedVersion) {
      throw new Error(`Concurrency Conflict: Opportunity version ${opp.version} does not match expected ${params.expectedVersion}. Refresh required.`);
    }

    // 2. Business Invariant: Solution Review Prerequisite for Proposals
    if (['PROPOSAL_SENT', 'NEGOTIATION', 'CONTRACT_PENDING'].includes(params.targetStage)) {
      if (!opp.hasValidatedSolutionReview) {
        throw new Error(`Stage Transition Blocked: Cannot transition to ${params.targetStage} without a validated Solution Engineering Fit review!`);
      }
    }

    // 3. Business Invariant: Closed-Won requires verified contract execution
    if (params.targetStage === 'CLOSED_WON') {
      if (!opp.hasExecutedContract) {
        throw new Error(`Commercial Compliance Violation: Cannot mark opportunity CLOSED_WON without an executed and verified contract!`);
      }
      opp.actualCloseDate = new Date().toISOString();
    }

    if (params.targetStage === 'CLOSED_LOST') {
      opp.lossReason = params.lossReason ?? 'Unspecified';
      opp.actualCloseDate = new Date().toISOString();
      opp.fulfillmentStatus = 'NOT_APPLICABLE';
    }

    opp.stage = params.targetStage;
    opp.version += 1;
    opp.updatedAt = new Date().toISOString();

    return opp;
  }

  public clear(): void {
    this.opportunities.clear();
    this.committee.clear();
    this.activities = [];
  }
}

export const crmOpportunityPipeline = new CrmOpportunityPipeline();
