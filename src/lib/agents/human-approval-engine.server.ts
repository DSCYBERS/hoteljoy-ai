/**
 * Phase 19: Human Approval Center & Snapshot Binding Server
 * 
 * Manages human approval lifecycles for R2/R3 agent action proposals.
 * Cryptographically binds approvals to exact payload digests and resource versions to prevent drift.
 */

import crypto from 'node:crypto';

export interface ActionProposal {
  proposalId: string;
  runId: string;
  agentId: string;
  agentVersion: string;
  tenantId: string;
  propertyId: string;
  actionType: string;
  targetResourceId: string;
  expectedResourceVersion: string;
  proposedPayload: Record<string, any>;
  payloadDigest: string; // SHA-256
  riskTier: 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'EXECUTED_VERIFIED' | 'REVOKED';
  expiresAt: string;
  approvedByUserId?: string;
  approvedAt?: string;
  executionOutcome?: Record<string, any>;
  createdAt: string;
}

export class HumanApprovalEngineService {
  private proposals = new Map<string, ActionProposal>();
  // Mock canonical resource store to test state-drift detection
  private canonicalResourceVersions = new Map<string, string>(); // resourceId -> currentVersion

  public createProposal(params: {
    proposalId: string;
    runId: string;
    agentId: string;
    agentVersion: string;
    tenantId: string;
    propertyId: string;
    actionType: string;
    targetResourceId: string;
    expectedResourceVersion: string;
    proposedPayload: Record<string, any>;
    riskTier?: 'R2_BOUNDED_ACTION' | 'R3_HIGH_IMPACT_APPROVAL';
    ttlMinutes?: number;
  }): ActionProposal {
    if (this.proposals.has(params.proposalId)) {
      throw new Error(`Duplicate proposal ID: ${params.proposalId}`);
    }

    const payloadDigest = crypto
      .createHash('sha256')
      .update(JSON.stringify(params.proposedPayload))
      .digest('hex');

    const now = new Date();
    const expiresAt = new Date(now.getTime() + (params.ttlMinutes ?? 60) * 60000).toISOString();

    const proposal: ActionProposal = {
      proposalId: params.proposalId,
      runId: params.runId,
      agentId: params.agentId,
      agentVersion: params.agentVersion,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      actionType: params.actionType,
      targetResourceId: params.targetResourceId,
      expectedResourceVersion: params.expectedResourceVersion,
      proposedPayload: params.proposedPayload,
      payloadDigest,
      riskTier: params.riskTier ?? 'R2_BOUNDED_ACTION',
      status: 'PENDING',
      expiresAt,
      createdAt: now.toISOString(),
    };

    this.proposals.set(proposal.proposalId, proposal);
    this.canonicalResourceVersions.set(params.targetResourceId, params.expectedResourceVersion);
    return proposal;
  }

  public recordApproval(params: {
    proposalId: string;
    approverUserId: string;
    approverRole: string;
    approverTenantId: string;
    submittedPayloadDigest?: string;
  }): ActionProposal {
    const proposal = this.proposals.get(params.proposalId);
    if (!proposal) {
      throw new Error(`Proposal ${params.proposalId} not found`);
    }

    // 1. Tenant Verification
    if (proposal.tenantId !== params.approverTenantId) {
      throw new Error(`Approval Denied: Approver tenant ${params.approverTenantId} does not match proposal tenant ${proposal.tenantId}`);
    }

    // 2. Approver Role Verification
    const authorizedRoles = ['HOTEL_OWNER', 'HOTEL_GENERAL_MANAGER', 'HOUSEKEEPING_SUPERVISOR', 'OPERATIONS_MANAGER'];
    if (!authorizedRoles.includes(params.approverRole)) {
      throw new Error(`Unauthorized Approver: Role ${params.approverRole} is not permitted to authorize ${proposal.riskTier} actions`);
    }

    // 3. Expiration Check
    if (new Date() > new Date(proposal.expiresAt)) {
      proposal.status = 'EXPIRED';
      throw new Error(`Approval Expired: Proposal ${params.proposalId} expired at ${proposal.expiresAt}`);
    }

    // 4. Payload Tampering / Digest Verification
    if (params.submittedPayloadDigest && params.submittedPayloadDigest !== proposal.payloadDigest) {
      throw new Error('Approval Security Violation: Submitted payload digest does not match proposal cryptographic digest');
    }

    // 5. Canonical Resource Drift Verification
    const currentVersion = this.canonicalResourceVersions.get(proposal.targetResourceId);
    if (currentVersion && currentVersion !== proposal.expectedResourceVersion) {
      throw new Error(`Resource State Conflict: Target resource ${proposal.targetResourceId} changed from version ${proposal.expectedResourceVersion} to ${currentVersion} prior to execution`);
    }

    const now = new Date().toISOString();
    proposal.status = 'APPROVED';
    proposal.approvedByUserId = params.approverUserId;
    proposal.approvedAt = now;

    // Simulate canonical domain execution
    proposal.status = 'EXECUTED_VERIFIED';
    proposal.executionOutcome = {
      verified: true,
      appliedAt: now,
      action: proposal.actionType,
      targetId: proposal.targetResourceId,
    };

    return proposal;
  }

  public rejectProposal(proposalId: string, rejectorUserId: string, reason: string): ActionProposal {
    const proposal = this.proposals.get(proposalId);
    if (!proposal) throw new Error(`Proposal ${proposalId} not found`);
    proposal.status = 'REJECTED';
    return proposal;
  }

  public setCanonicalResourceVersion(resourceId: string, version: string): void {
    this.canonicalResourceVersions.set(resourceId, version);
  }

  public getProposal(proposalId: string): ActionProposal | undefined {
    return this.proposals.get(proposalId);
  }

  public listPendingProposals(tenantId: string, propertyId?: string): ActionProposal[] {
    return Array.from(this.proposals.values()).filter(
      (p) => p.tenantId === tenantId && (!propertyId || p.propertyId === propertyId) && p.status === 'PENDING'
    );
  }

  public clear(): void {
    this.proposals.clear();
    this.canonicalResourceVersions.clear();
  }
}

export const humanApprovalEngine = new HumanApprovalEngineService();
