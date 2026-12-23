/**
 * Phase 9 — Human Approval Center & Canonical Execution Engine
 * Proposal drafting, supervisor authorization, state revalidation, optimistic concurrency & canonical service dispatch.
 */

export type ProposalStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'EXECUTED'
  | 'FAILED';

export interface ActionProposal {
  id: string;
  propertyId: string;
  tenantId: string;
  agentName: string;
  actionType: string;
  targetEntityType: 'ROOM' | 'HOUSEKEEPING_TASK' | 'MAINTENANCE_TICKET' | 'RESERVATION' | 'STAFF_SHIFT';
  targetEntityId: string;
  beforeState: Record<string, any>;
  proposedState: Record<string, any>;
  expectedBenefit: string;
  riskScore: number;
  autonomyTier: number;
  status: ProposalStatus;
  resourceVersion: string;
  reviewerUserId?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  executionError?: string;
  executedAt?: string;
  createdAt: string;
  expiresAt: string;
}

class HumanApprovalCenterStore {
  private proposals = new Map<string, ActionProposal>();
  private executedKeys = new Set<string>();

  public reset(): void {
    this.proposals.clear();
    this.executedKeys.clear();
  }

  /**
   * Create an action proposal awaiting human review
   */
  public createProposal(params: Omit<ActionProposal, 'id' | 'status' | 'createdAt'>): ActionProposal {
    const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const proposal: ActionProposal = {
      ...params,
      id,
      status: 'PENDING_REVIEW',
      createdAt: new Date().toISOString()
    };
    this.proposals.set(id, proposal);
    return proposal;
  }

  public getProposal(id: string): ActionProposal | undefined {
    return this.proposals.get(id);
  }

  public listProposals(propertyId?: string): ActionProposal[] {
    const list = Array.from(this.proposals.values());
    if (propertyId) return list.filter(p => p.propertyId === propertyId);
    return list;
  }

  /**
   * Record human review decision (Authorize or Reject)
   */
  public reviewProposal(params: {
    proposalId: string;
    reviewerUserId: string;
    reviewerRole: 'STAFF' | 'SUPERVISOR' | 'MANAGER' | 'ADMIN';
    decision: 'APPROVE' | 'REJECT';
    reason?: string;
  }): ActionProposal {
    const proposal = this.proposals.get(params.proposalId);
    if (!proposal) throw new Error(`Proposal ${params.proposalId} not found.`);

    if (params.reviewerRole === 'STAFF') {
      throw new Error(`InsufficientAuthority: Role '${params.reviewerRole}' cannot approve operational proposals. Requires SUPERVISOR, MANAGER, or ADMIN.`);
    }

    if (new Date(proposal.expiresAt).getTime() < Date.now()) {
      proposal.status = 'EXPIRED';
      throw new Error('ApprovalExpiredError: Proposal approval window has expired.');
    }

    if (params.decision === 'APPROVE') {
      proposal.status = 'APPROVED';
      proposal.reviewerUserId = params.reviewerUserId;
      proposal.reviewedAt = new Date().toISOString();
    } else {
      proposal.status = 'REJECTED';
      proposal.reviewerUserId = params.reviewerUserId;
      proposal.rejectionReason = params.reason || 'Rejected by supervisor';
      proposal.reviewedAt = new Date().toISOString();
    }

    return proposal;
  }

  /**
   * Execute approved proposal through canonical PMS services
   * Enforces optimistic concurrency, state revalidation & idempotency
   */
  public executeApprovedProposal(params: {
    proposalId: string;
    currentLiveResourceVersion: string;
    canonicalServiceExecutor?: (proposal: ActionProposal) => boolean;
  }): { executed: boolean; status: ProposalStatus; message?: string } {
    const proposal = this.proposals.get(params.proposalId);
    if (!proposal) throw new Error(`Proposal ${params.proposalId} not found.`);

    // 1. Idempotency Check
    if (proposal.status === 'EXECUTED') {
      return { executed: true, status: 'EXECUTED', message: 'Action already completed idempotently.' };
    }

    // 2. Status verification
    if (proposal.status !== 'APPROVED') {
      throw new Error(`ExecutionRejected: Proposal is in state '${proposal.status}', not 'APPROVED'.`);
    }

    // 3. Expiry verification
    if (new Date(proposal.expiresAt).getTime() < Date.now()) {
      proposal.status = 'EXPIRED';
      throw new Error('ExecutionRejected: Approval validity has expired prior to execution dispatch.');
    }

    // 4. Optimistic Concurrency check
    if (params.currentLiveResourceVersion !== proposal.resourceVersion) {
      proposal.status = 'FAILED';
      proposal.executionError = `ConcurrencyConflict: Target resource changed from version ${proposal.resourceVersion} to ${params.currentLiveResourceVersion}.`;
      return { executed: false, status: 'FAILED', message: proposal.executionError };
    }

    // 5. Canonical service call
    try {
      if (params.canonicalServiceExecutor) {
        const success = params.canonicalServiceExecutor(proposal);
        if (!success) {
          proposal.status = 'FAILED';
          proposal.executionError = 'Canonical service execution failed.';
          return { executed: false, status: 'FAILED', message: proposal.executionError };
        }
      }
      proposal.status = 'EXECUTED';
      proposal.executedAt = new Date().toISOString();
      return { executed: true, status: 'EXECUTED', message: 'Applied to canonical operational state.' };
    } catch (err: any) {
      proposal.status = 'FAILED';
      proposal.executionError = err.message || 'Execution error';
      return { executed: false, status: 'FAILED', message: proposal.executionError };
    }
  }
}

export const humanApprovalCenter = new HumanApprovalCenterStore();
