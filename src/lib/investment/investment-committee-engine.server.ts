/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Investment Committee Engine (Governance, Multi-Role Memos & Drift Detection)
 *
 * Implements cryptographically bound investment decision memos, multi-role committee votes,
 * and automatic drift invalidation if underlying model parameters change post-submission.
 */

import { createHash } from 'crypto';

export interface CommitteeVote {
  voterRole: 'CHIEF_INVESTMENT_OFFICER' | 'CHIEF_FINANCIAL_OFFICER' | 'GENERAL_COUNSEL' | 'HEAD_OF_ASSET_MGMT';
  voterName: string;
  vote: 'APPROVE' | 'APPROVE_WITH_CONDITIONS' | 'REJECT' | 'ABSTAIN';
  conditions?: string[];
  signatureHash: string;
  votedAt: string;
}

export interface InvestmentCommitteeMemo {
  memoId: string;
  dealId: string;
  dealName: string;
  sponsorName: string;
  submittedAt: string;
  underwritingSnapshotHash: string; // SHA-256 of the model parameters at submission
  underwrittenIrr: number;
  underwrittenEquityMultiple: number;
  requiredEquity: number;
  dueDiligenceCleared: boolean;
  activeBlockerCount: number;
  requiredVotes: number;
  votes: CommitteeVote[];
  decisionStatus: 'DRAFT' | 'SUBMITTED' | 'IN_REVIEW' | 'APPROVED' | 'CONDITIONALLY_APPROVED' | 'REJECTED';
  isModelDriftDetected: boolean;
  driftWarning?: string;
  finalizedAt?: string;
}

export class InvestmentCommitteeEngine {
  private memos: Map<string, InvestmentCommitteeMemo> = new Map();
  private modelSnapshots: Map<string, string> = new Map(); // memoId -> modelJSON

  private computeHash(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  public submitMemo(params: {
    memoId: string;
    dealId: string;
    dealName: string;
    sponsorName: string;
    modelParameters: Record<string, unknown>;
    underwrittenIrr: number;
    underwrittenEquityMultiple: number;
    requiredEquity: number;
    dueDiligenceCleared: boolean;
    activeBlockerCount: number;
    requiredVotes?: number;
  }): InvestmentCommitteeMemo {
    if (params.activeBlockerCount > 0) {
      throw new Error(`Cannot submit memo: ${params.activeBlockerCount} unresolved due diligence blockers exist`);
    }

    const modelString = JSON.stringify(params.modelParameters, Object.keys(params.modelParameters).sort());
    const underwritingSnapshotHash = this.computeHash(modelString);

    const memo: InvestmentCommitteeMemo = {
      memoId: params.memoId,
      dealId: params.dealId,
      dealName: params.dealName,
      sponsorName: params.sponsorName,
      submittedAt: new Date().toISOString(),
      underwritingSnapshotHash,
      underwrittenIrr: params.underwrittenIrr,
      underwrittenEquityMultiple: params.underwrittenEquityMultiple,
      requiredEquity: params.requiredEquity,
      dueDiligenceCleared: params.dueDiligenceCleared,
      activeBlockerCount: params.activeBlockerCount,
      requiredVotes: params.requiredVotes ?? 3,
      votes: [],
      decisionStatus: 'SUBMITTED',
      isModelDriftDetected: false,
    };

    this.memos.set(params.memoId, memo);
    this.modelSnapshots.set(params.memoId, modelString);
    return memo;
  }

  public castVote(params: {
    memoId: string;
    voterRole: CommitteeVote['voterRole'];
    voterName: string;
    vote: CommitteeVote['vote'];
    conditions?: string[];
  }): InvestmentCommitteeMemo {
    const memo = this.memos.get(params.memoId);
    if (!memo) throw new Error(`Investment committee memo ${params.memoId} not found`);

    if (memo.isModelDriftDetected) {
      throw new Error(`Cannot vote on memo ${params.memoId}: underlying financial model state drift detected`);
    }

    if (memo.decisionStatus === 'APPROVED' || memo.decisionStatus === 'REJECTED') {
      throw new Error(`Voting is closed for memo ${params.memoId} (status: ${memo.decisionStatus})`);
    }

    // Check duplicate vote by role
    const existingIndex = memo.votes.findIndex((v) => v.voterRole === params.voterRole);
    const signatureHash = this.computeHash(`${memo.memoId}:${params.voterRole}:${params.voterName}:${params.vote}:${Date.now()}`);

    const voteEntry: CommitteeVote = {
      voterRole: params.voterRole,
      voterName: params.voterName,
      vote: params.vote,
      conditions: params.conditions,
      signatureHash,
      votedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      memo.votes[existingIndex] = voteEntry;
    } else {
      memo.votes.push(voteEntry);
    }

    // Tally votes
    const approveCount = memo.votes.filter((v) => v.vote === 'APPROVE').length;
    const conditionalCount = memo.votes.filter((v) => v.vote === 'APPROVE_WITH_CONDITIONS').length;
    const rejectCount = memo.votes.filter((v) => v.vote === 'REJECT').length;

    if (rejectCount > 0) {
      memo.decisionStatus = 'REJECTED';
      memo.finalizedAt = new Date().toISOString();
    } else if (approveCount + conditionalCount >= memo.requiredVotes) {
      if (conditionalCount > 0) {
        memo.decisionStatus = 'CONDITIONALLY_APPROVED';
      } else {
        memo.decisionStatus = 'APPROVED';
      }
      memo.finalizedAt = new Date().toISOString();
    } else {
      memo.decisionStatus = 'IN_REVIEW';
    }

    return memo;
  }

  /**
   * Check if current model state matches the hash snapshot at submission time
   */
  public verifyModelIntegrity(memoId: string, currentModelParameters: Record<string, unknown>): boolean {
    const memo = this.memos.get(memoId);
    if (!memo) throw new Error(`Memo ${memoId} not found`);

    const currentString = JSON.stringify(currentModelParameters, Object.keys(currentModelParameters).sort());
    const currentHash = this.computeHash(currentString);

    if (currentHash !== memo.underwritingSnapshotHash) {
      memo.isModelDriftDetected = true;
      memo.driftWarning = `CRITICAL DRIFT: Financial model parameters changed after memo submission. Expected hash ${memo.underwritingSnapshotHash.slice(0, 8)}..., got ${currentHash.slice(0, 8)}...`;
      return false;
    }

    memo.isModelDriftDetected = false;
    memo.driftWarning = undefined;
    return true;
  }

  public getMemo(memoId: string): InvestmentCommitteeMemo | undefined {
    return this.memos.get(memoId);
  }

  public reset(): void {
    this.memos.clear();
    this.modelSnapshots.clear();
  }
}

export const investmentCommitteeEngine = new InvestmentCommitteeEngine();
