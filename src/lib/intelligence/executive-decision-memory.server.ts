/**
 * Phase 14 V2: Executive Decision Memory & 11-State Governance Workflow
 * 11-state decision case lifecycle, immutable approved version snapshots,
 * non-mutating operational hand-off, and business outcome tracking.
 */

export type DecisionCaseState =
  | 'DRAFT'
  | 'EVIDENCE_GATHERING'
  | 'SIMULATION_READY'
  | 'PENDING_REVIEW'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'IMPLEMENTATION_TRACKING'
  | 'OUTCOME_EVALUATION'
  | 'CLOSED';

export type OutcomeClassification =
  | 'PROJECTED_BENEFIT'
  | 'OBSERVED_CHANGE'
  | 'VERIFIED_OUTCOME'
  | 'CAUSAL_ESTIMATE';

export interface DecisionCaseRecord {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  category: 'REVENUE_PRICING' | 'CAPITAL_EXPENDITURE' | 'OPERATIONAL_EFFICIENCY' | 'MARKETING_ACQUISITION' | 'RISK_MITIGATION';
  currentState: DecisionCaseState;
  proposerId: string;
  targetKpiCode: string;
  baselineValue: number;
  targetDelta: number;
  observedActualValue?: number;
  outcomeClassification?: OutcomeClassification;
  outcomeStatus?: 'TARGET_MET' | 'TARGET_MISSED' | 'PENDING';
  approvedVersionNumber?: number;
  immutableSnapshotSha256?: string;
  canonicalDispatchIntent?: {
    targetDomainService: 'PHASE_3_REVENUE' | 'PHASE_4_OPERATIONS' | 'PHASE_10_INFRASTRUCTURE' | 'PHASE_11_FINANCE' | 'PHASE_13_WORKFORCE';
    intentPayload: Record<string, any>;
    idempotencyKey: string;
    isDispatched: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export class ExecutiveDecisionMemoryService {
  private cases: Map<string, DecisionCaseRecord> = new Map();

  public reset(): void {
    this.cases.clear();
  }

  public createCase(params: {
    id: string;
    tenantId: string;
    title: string;
    description: string;
    category: DecisionCaseRecord['category'];
    proposerId: string;
    targetKpiCode: string;
    baselineValue: number;
    targetDelta: number;
  }): DecisionCaseRecord {
    const now = new Date().toISOString();
    const record: DecisionCaseRecord = {
      id: params.id,
      tenantId: params.tenantId,
      title: params.title,
      description: params.description,
      category: params.category,
      currentState: 'DRAFT',
      proposerId: params.proposerId,
      targetKpiCode: params.targetKpiCode,
      baselineValue: params.baselineValue,
      targetDelta: params.targetDelta,
      outcomeStatus: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };

    this.cases.set(params.id, record);
    return record;
  }

  public transitionState(caseId: string, nextState: DecisionCaseState): DecisionCaseRecord {
    const record = this.cases.get(caseId);
    if (!record) throw new Error(`Decision case ${caseId} not found`);

    record.currentState = nextState;
    record.updatedAt = new Date().toISOString();
    return record;
  }

  public approveCase(
    caseId: string,
    approverId: string,
    sha256Seal: string,
    dispatchIntent?: DecisionCaseRecord['canonicalDispatchIntent']
  ): DecisionCaseRecord {
    const record = this.cases.get(caseId);
    if (!record) throw new Error(`Decision case ${caseId} not found`);

    record.currentState = 'APPROVED';
    record.approvedVersionNumber = (record.approvedVersionNumber || 0) + 1;
    record.immutableSnapshotSha256 = sha256Seal;
    record.canonicalDispatchIntent = dispatchIntent;
    record.updatedAt = new Date().toISOString();

    return record;
  }

  public trackObservedOutcome(
    caseId: string,
    observedActualValue: number,
    classification: OutcomeClassification
  ): DecisionCaseRecord {
    const record = this.cases.get(caseId);
    if (!record) throw new Error(`Decision case ${caseId} not found`);

    record.observedActualValue = observedActualValue;
    record.outcomeClassification = classification;

    const achievedDelta = observedActualValue - record.baselineValue;
    const isTargetMet = record.targetDelta >= 0
      ? achievedDelta >= record.targetDelta
      : achievedDelta <= record.targetDelta;

    record.outcomeStatus = isTargetMet ? 'TARGET_MET' : 'TARGET_MISSED';
    record.currentState = 'OUTCOME_EVALUATION';
    record.updatedAt = new Date().toISOString();

    return record;
  }

  public getCase(id: string): DecisionCaseRecord | undefined {
    return this.cases.get(id);
  }

  public listCases(tenantId: string): DecisionCaseRecord[] {
    return Array.from(this.cases.values()).filter((c) => c.tenantId === tenantId);
  }
}

export const executiveDecisionMemoryService = new ExecutiveDecisionMemoryService();
