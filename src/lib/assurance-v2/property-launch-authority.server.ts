/**
 * Phase 15 V2: Property Launch Authority & Machine-Readable GO / NO-GO Engine
 * Evaluates the G01–G12 release acceptance gates, generating property-specific,
 * machine-verifiable GO / NO-GO launch authorization records.
 */

export type GoNoGoDecision = 'GO' | 'NO_GO' | 'CONDITIONAL_GO' | 'INSUFFICIENT_EVIDENCE' | 'EXTERNALLY_BLOCKED';

export interface GateEvaluationDetail {
  gateId: string;
  gateName: string;
  status: 'PASS' | 'FAIL' | 'BLOCKED_EXTERNAL' | 'NOT_RUN';
  evidenceRef?: string;
  notes?: string;
}

export interface PropertyLaunchDecisionRecord {
  decisionId: string;
  releaseCandidateId: string;
  environment: 'SYNTHETIC_SANDBOX' | 'STAGING' | 'LIMITED_PILOT' | 'PRODUCTION';
  propertyId: string;
  propertyName: string;
  sourceRevision: string;
  artifactDigest: string;
  enabledCapabilities: string[];
  disabledCapabilities: string[];
  gateResults: Record<string, GateEvaluationDetail>;
  criticalFindings: string[];
  requiredApprovals: { role: string; signerName?: string; isSigned: boolean }[];
  decision: GoNoGoDecision;
  approvedForProduction: boolean;
  evaluatedAt: string;
}

export class PropertyLaunchAuthorityService {
  private decisions: Map<string, PropertyLaunchDecisionRecord> = new Map(); // propertyId -> decision

  public evaluatePropertyLaunch(params: {
    releaseCandidateId: string;
    environment: PropertyLaunchDecisionRecord['environment'];
    propertyId: string;
    propertyName: string;
    sourceRevision: string;
    artifactDigest: string;
    enabledCapabilities: string[];
    disabledCapabilities: string[];
    gateResults: Record<string, GateEvaluationDetail>;
    approvals: { role: string; signerName?: string; isSigned: boolean }[];
  }): PropertyLaunchDecisionRecord {
    const criticalFindings: string[] = [];

    // Check mandatory gates G01 to G12
    Object.values(params.gateResults).forEach((gate) => {
      if (gate.status === 'FAIL') {
        criticalFindings.push(`Gate ${gate.gateId} (${gate.gateName}) failed: ${gate.notes || 'Requirement unmet'}`);
      }
    });

    const allGatesPassed = Object.values(params.gateResults).every((g) => g.status === 'PASS');
    const allApprovalsSigned = params.approvals.every((a) => a.isSigned);

    let decision: GoNoGoDecision = 'GO';
    let approvedForProduction = false;

    if (criticalFindings.length > 0) {
      decision = 'NO_GO';
    } else if (!allApprovalsSigned) {
      decision = 'INSUFFICIENT_EVIDENCE';
    } else if (allGatesPassed && allApprovalsSigned) {
      decision = 'GO';
      approvedForProduction = true;
    } else {
      decision = 'CONDITIONAL_GO';
    }

    const record: PropertyLaunchDecisionRecord = {
      decisionId: `dec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      releaseCandidateId: params.releaseCandidateId,
      environment: params.environment,
      propertyId: params.propertyId,
      propertyName: params.propertyName,
      sourceRevision: params.sourceRevision,
      artifactDigest: params.artifactDigest,
      enabledCapabilities: params.enabledCapabilities,
      disabledCapabilities: params.disabledCapabilities,
      gateResults: params.gateResults,
      criticalFindings,
      requiredApprovals: params.approvals,
      decision,
      approvedForProduction,
      evaluatedAt: new Date().toISOString(),
    };

    this.decisions.set(params.propertyId, record);
    return record;
  }

  public getDecision(propertyId: string): PropertyLaunchDecisionRecord | undefined {
    return this.decisions.get(propertyId);
  }

  public reset(): void {
    this.decisions.clear();
  }
}

export const propertyLaunchAuthority = new PropertyLaunchAuthorityService();
