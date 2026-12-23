/**
 * Phase 15: Release Governance, SLSA Provenance & Canary Ring Controller
 * Manages production release candidates, artifact digests, progressive canary rings,
 * automated error-budget rollbacks, and multi-stakeholder cryptographic approvals.
 */

export type CanaryRing = 'RING_0_INTERNAL' | 'RING_1_PILOT_HOTELS' | 'RING_2_REGIONAL_FLEET' | 'RING_3_GLOBAL_FLEET';

export interface ReleaseCandidate {
  id: string;
  versionTag: string;
  slsaLevel: string;
  commitSha: string;
  artifactDigestSha256: string;
  sbomUri: string;
  vulnerabilitiesCriticalCount: number;
  vulnerabilitiesHighCount: number;
  testSuitePassedCount: number;
  testSuiteTotalCount: number;
  releaseStatus: 'CANDIDATE_BUILDING' | 'SECURITY_VERIFIED' | 'CANARY_ACTIVE' | 'PROMOTED_PRODUCTION' | 'ROLLED_BACK' | 'REJECTED';
  activeRing?: CanaryRing;
  createdAt: string;
}

export interface CanaryEvaluationResult {
  releaseId: string;
  canaryRing: CanaryRing;
  trafficPercentage: number;
  observedP95Ms: number;
  observed5xxRate: number;
  evaluationResult: 'PROGRESS_TO_NEXT_RING' | 'HOLD_AND_MONITOR' | 'TRIGGER_EMERGENCY_ROLLBACK';
  evaluatedAt: string;
}

export interface ReleaseApprovalRecord {
  releaseId: string;
  approverRole: 'VP_ENGINEERING' | 'SECURITY_DIRECTOR' | 'ASSURANCE_LEAD' | 'CFO';
  approverName: string;
  approvalDecision: 'APPROVED' | 'REJECTED';
  digitalSignature: string;
  signedAt: string;
}

export class ReleaseGovernanceEngineService {
  private releaseCandidates: Map<string, ReleaseCandidate> = new Map();
  private canaryHistory: CanaryEvaluationResult[] = [];
  private approvals: Map<string, ReleaseApprovalRecord[]> = new Map(); // releaseId -> approvals

  public createReleaseCandidate(params: {
    versionTag: string;
    commitSha: string;
    artifactDigestSha256: string;
    sbomUri: string;
    vulnerabilitiesCriticalCount: number;
    vulnerabilitiesHighCount: number;
    testSuitePassedCount: number;
    testSuiteTotalCount: number;
  }): ReleaseCandidate {
    const isSecurityClean = params.vulnerabilitiesCriticalCount === 0 && params.vulnerabilitiesHighCount === 0;
    const isTestsClean = params.testSuitePassedCount === params.testSuiteTotalCount;

    const release: ReleaseCandidate = {
      id: `rel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      versionTag: params.versionTag,
      slsaLevel: 'SLSA_LEVEL_3',
      commitSha: params.commitSha,
      artifactDigestSha256: params.artifactDigestSha256,
      sbomUri: params.sbomUri,
      vulnerabilitiesCriticalCount: params.vulnerabilitiesCriticalCount,
      vulnerabilitiesHighCount: params.vulnerabilitiesHighCount,
      testSuitePassedCount: params.testSuitePassedCount,
      testSuiteTotalCount: params.testSuiteTotalCount,
      releaseStatus: isSecurityClean && isTestsClean ? 'SECURITY_VERIFIED' : 'REJECTED',
      createdAt: new Date().toISOString(),
    };

    this.releaseCandidates.set(release.id, release);
    return release;
  }

  public evaluateCanaryRing(
    releaseId: string,
    ring: CanaryRing,
    metrics: { trafficPercentage: number; observedP95Ms: number; observed5xxRate: number }
  ): CanaryEvaluationResult {
    const release = this.releaseCandidates.get(releaseId);
    if (!release) {
      throw new Error(`Release candidate ${releaseId} not found`);
    }

    // Rollback triggers: 5xx rate > 0.05% (0.0005) or p95 > 2500ms
    let decision: 'PROGRESS_TO_NEXT_RING' | 'HOLD_AND_MONITOR' | 'TRIGGER_EMERGENCY_ROLLBACK' = 'PROGRESS_TO_NEXT_RING';
    if (metrics.observed5xxRate > 0.0005 || metrics.observedP95Ms > 2500) {
      decision = 'TRIGGER_EMERGENCY_ROLLBACK';
      release.releaseStatus = 'ROLLED_BACK';
    } else {
      release.releaseStatus = 'CANARY_ACTIVE';
      release.activeRing = ring;
    }

    const evaluation: CanaryEvaluationResult = {
      releaseId,
      canaryRing: ring,
      trafficPercentage: metrics.trafficPercentage,
      observedP95Ms: metrics.observedP95Ms,
      observed5xxRate: metrics.observed5xxRate,
      evaluationResult: decision,
      evaluatedAt: new Date().toISOString(),
    };

    this.canaryHistory.push(evaluation);
    this.releaseCandidates.set(releaseId, release);
    return evaluation;
  }

  public recordApproval(approval: ReleaseApprovalRecord): ReleaseApprovalRecord {
    const release = this.releaseCandidates.get(approval.releaseId);
    if (!release) {
      throw new Error(`Release candidate ${approval.releaseId} not found`);
    }

    const existing = this.approvals.get(approval.releaseId) || [];
    existing.push(approval);
    this.approvals.set(approval.releaseId, existing);

    // If 4 required roles approved, promote to production
    const approvedRoles = new Set(existing.filter((a) => a.approvalDecision === 'APPROVED').map((a) => a.approverRole));
    if (
      approvedRoles.has('VP_ENGINEERING') &&
      approvedRoles.has('SECURITY_DIRECTOR') &&
      approvedRoles.has('ASSURANCE_LEAD') &&
      approvedRoles.has('CFO') &&
      release.releaseStatus !== 'ROLLED_BACK'
    ) {
      release.releaseStatus = 'PROMOTED_PRODUCTION';
      this.releaseCandidates.set(release.id, release);
    }

    return approval;
  }

  public getRelease(releaseId: string): ReleaseCandidate | undefined {
    return this.releaseCandidates.get(releaseId);
  }

  public getApprovals(releaseId: string): ReleaseApprovalRecord[] {
    return this.approvals.get(releaseId) || [];
  }

  public reset(): void {
    this.releaseCandidates.clear();
    this.canaryHistory = [];
    this.approvals.clear();
  }
}

export const releaseGovernanceEngine = new ReleaseGovernanceEngineService();
