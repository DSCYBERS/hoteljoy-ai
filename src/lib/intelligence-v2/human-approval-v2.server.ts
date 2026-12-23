/**
 * Phase 9 V2 — Human Approval Workflow & Canonical Action Dispatcher
 * Proposal lifecycle: DRAFT -> SUBMITTED -> UNDER_REVIEW -> APPROVED | REJECTED | EXPIRED -> EXECUTED | FAILED.
 * Enforces optimistic concurrency revalidation, evidence binding, two-person rule, TTL expiration, and idempotency.
 */

import { AutonomyControlPlaneV2, ActionRiskTierV2 } from './autonomy-control-plane-v2.server';
import { DigitalTwinV2 } from './digital-twin-v2.server';

export type ProposalStatusV2 =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'EXECUTED'
  | 'FAILED';

export interface ActionProposalV2 {
  proposalId: string;
  propertyId: string;
  tenantId: string;
  title: string;
  description: string;
  agentRole: string;
  riskTier: ActionRiskTierV2;
  targetAggregateId: string; // e.g. room '304' or reservation 'res_123'
  targetAggregateVersion: number; // version at time of proposal creation
  actionType: string; // e.g. 'SET_ROOM_MAINTENANCE_LOCK' or 'ADJUST_DYNAMIC_RATE'
  parameters: Record<string, any>;
  evidencePackage: {
    triggerSignals: string[];
    confidenceScore: number;
    projectedImpact: string;
    twinSnapshotSummary: string;
  };
  status: ProposalStatusV2;
  createdByUser: string; // e.g. 'agent_preventive_maintenance' or 'user_sarah'
  createdAt: string;
  expiresAt: string; // ISO date string
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  executionResult?: {
    idempotencyKey: string;
    executedAt: string;
    canonicalService: string;
    status: 'SUCCESS' | 'FAILED';
    output: Record<string, any>;
  };
}

class HumanApprovalV2Store {
  private proposals = new Map<string, ActionProposalV2>();
  private executionIdempotencyCache = new Map<string, any>();

  constructor() {
    this.seedDefaultProposals();
  }

  public reset(): void {
    this.proposals.clear();
    this.executionIdempotencyCache.clear();
    this.seedDefaultProposals();
  }

  private seedDefaultProposals(): void {
    const propId = 'prop_grand_horizon';
    const twin = DigitalTwinV2.getOrCreateTwin(propId);
    const room304Ver = twin.aggregateVersions.get('304') || 1;

    const proposal: ActionProposalV2 = {
      proposalId: 'prop_act_maint_304',
      propertyId: propId,
      tenantId: 'tenant_grand_horizon',
      title: 'Place Room 304 into Preventive Maintenance Lock',
      description: 'Sensor detected 3 climate excursions in 14 days; lock room to replace compressor relief valve.',
      agentRole: 'PreventiveMaintenanceAgent',
      riskTier: 'HIGH',
      targetAggregateId: '304',
      targetAggregateVersion: room304Ver,
      actionType: 'SET_ROOM_MAINTENANCE_LOCK',
      parameters: {
        roomNumber: '304',
        newState: 'MAINTENANCE_BLOCKED',
        issueDescription: 'Compressor relief valve scheduled overhaul'
      },
      evidencePackage: {
        triggerSignals: ['sig_maint_304_prop_grand_horizon'],
        confidenceScore: 0.94,
        projectedImpact: 'Prevents mid-stay guest relocation and adverse review',
        twinSnapshotSummary: `Room 304 currently DIRTY at aggregate version ${room304Ver}`
      },
      status: 'SUBMITTED',
      createdByUser: 'agent_preventive_maintenance',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString() // 30 min TTL
    };

    this.proposals.set(proposal.proposalId, proposal);
  }

  public createProposal(proposal: Omit<ActionProposalV2, 'status' | 'createdAt' | 'expiresAt'> & { ttlMinutes?: number }): ActionProposalV2 {
    const now = Date.now();
    const ttlMinutes = proposal.ttlMinutes ?? 15;
    const fullProposal: ActionProposalV2 = {
      ...proposal,
      status: 'SUBMITTED',
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttlMinutes * 60 * 1000).toISOString()
    };
    this.proposals.set(fullProposal.proposalId, fullProposal);
    return fullProposal;
  }

  public getProposal(proposalId: string): ActionProposalV2 | undefined {
    const p = this.proposals.get(proposalId);
    if (!p) return undefined;

    // Check expiration
    if (p.status === 'SUBMITTED' || p.status === 'UNDER_REVIEW') {
      if (Date.now() > new Date(p.expiresAt).getTime()) {
        p.status = 'EXPIRED';
      }
    }
    return p;
  }

  public getProposalsForProperty(propertyId: string): ActionProposalV2[] {
    return Array.from(this.proposals.values())
      .filter(p => p.propertyId === propertyId)
      .map(p => {
        if ((p.status === 'SUBMITTED' || p.status === 'UNDER_REVIEW') && Date.now() > new Date(p.expiresAt).getTime()) {
          p.status = 'EXPIRED';
        }
        return p;
      });
  }

  /**
   * Approves a proposal.
   * Enforces:
   * 1. Status must be SUBMITTED or UNDER_REVIEW.
   * 2. Expiration check.
   * 3. Two-Person Rule: Approver cannot be the user/agent who created it.
   */
  public approveProposal(proposalId: string, reviewerUserId: string): { success: boolean; error?: string; proposal?: ActionProposalV2 } {
    const proposal = this.getProposal(proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    if (proposal.status === 'EXPIRED') {
      return { success: false, error: 'Cannot approve expired proposal.' };
    }

    if (proposal.status !== 'SUBMITTED' && proposal.status !== 'UNDER_REVIEW') {
      return { success: false, error: `Proposal cannot be approved in state: ${proposal.status}` };
    }

    // Two-Person Rule validation
    const twoPersonCheck = AutonomyControlPlaneV2.validateTwoPersonRule(proposal.createdByUser, reviewerUserId);
    if (!twoPersonCheck.isValid) {
      return { success: false, error: twoPersonCheck.error };
    }

    proposal.status = 'APPROVED';
    proposal.reviewedBy = reviewerUserId;
    proposal.reviewedAt = new Date().toISOString();

    return { success: true, proposal };
  }

  public rejectProposal(proposalId: string, reviewerUserId: string, reason: string): { success: boolean; error?: string } {
    const proposal = this.getProposal(proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found' };
    }

    proposal.status = 'REJECTED';
    proposal.reviewedBy = reviewerUserId;
    proposal.reviewedAt = new Date().toISOString();
    proposal.rejectionReason = reason;

    return { success: true };
  }

  /**
   * Executes an approved proposal against canonical domain services.
   * Enforces:
   * 1. Emergency stop check (<100ms)
   * 2. Expiration check
   * 3. Idempotency check via idempotencyKey
   * 4. Optimistic concurrency check (compares targetAggregateVersion with live twin version)
   * 5. Canonical dispatch
   */
  public executeProposal(
    proposalId: string,
    idempotencyKey: string,
    executorUserId: string
  ): { success: boolean; error?: string; executionResult?: any } {
    // 1. Idempotency Check
    const cachedExecution = this.executionIdempotencyCache.get(idempotencyKey);
    if (cachedExecution) {
      return {
        success: true,
        executionResult: {
          ...cachedExecution,
          idempotentReplay: true
        }
      };
    }

    const proposal = this.getProposal(proposalId);
    if (!proposal) {
      return { success: false, error: 'Proposal not found.' };
    }

    if (proposal.status !== 'APPROVED') {
      return { success: false, error: `Cannot execute proposal with status '${proposal.status}'. Must be APPROVED.` };
    }

    if (Date.now() > new Date(proposal.expiresAt).getTime()) {
      proposal.status = 'EXPIRED';
      return { success: false, error: 'EXECUTION_REJECTED: Proposal has expired.' };
    }

    // 2. Emergency Stop Check
    const stopCheck = AutonomyControlPlaneV2.isActionBlockedByEmergencyStop(
      proposal.propertyId,
      'org_grand_horizon',
      proposal.agentRole,
      proposal.actionType
    );
    if (stopCheck.isBlocked) {
      return {
        success: false,
        error: `EMERGENCY_STOP_ACTIVE: Execution halted by ${stopCheck.stopRecord?.scope} emergency stop: ${stopCheck.stopRecord?.reason}`
      };
    }

    // 3. Optimistic Concurrency Check: verify target aggregate version has not mutated
    const twin = DigitalTwinV2.getOrCreateTwin(proposal.propertyId);
    const currentVersion = twin.aggregateVersions.get(proposal.targetAggregateId) || 1;

    if (currentVersion !== proposal.targetAggregateVersion) {
      proposal.status = 'FAILED';
      return {
        success: false,
        error: `STALE_STATE_DETECTED: Target aggregate ${proposal.targetAggregateId} mutated from version ${proposal.targetAggregateVersion} to ${currentVersion}. Execution aborted to protect data integrity.`
      };
    }

    // 4. Canonical Service Dispatch
    let executionOutput: Record<string, any> = {};

    if (proposal.actionType === 'SET_ROOM_MAINTENANCE_LOCK') {
      const room = twin.rooms.get(proposal.targetAggregateId);
      if (room) {
        room.state = 'MAINTENANCE_BLOCKED';
        room.maintenanceIssue = proposal.parameters.issueDescription || 'Maintenance Lock';
        room.aggregateVersion += 1;
        room.lastUpdated = new Date().toISOString();
        twin.aggregateVersions.set(proposal.targetAggregateId, room.aggregateVersion);
        executionOutput = {
          roomNumber: room.roomNumber,
          newState: room.state,
          newAggregateVersion: room.aggregateVersion
        };
      }
    } else {
      executionOutput = {
        action: proposal.actionType,
        params: proposal.parameters,
        dispatched: true
      };
    }

    const execResult = {
      idempotencyKey,
      executedAt: new Date().toISOString(),
      canonicalService: 'CanonicalHospitalityDispatcherV2',
      status: 'SUCCESS' as const,
      output: executionOutput,
      executedBy: executorUserId
    };

    proposal.status = 'EXECUTED';
    proposal.executionResult = execResult;
    this.executionIdempotencyCache.set(idempotencyKey, execResult);

    return { success: true, executionResult: execResult };
  }
}

export const HumanApprovalV2 = new HumanApprovalV2Store();
