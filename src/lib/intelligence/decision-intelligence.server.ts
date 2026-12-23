/**
 * Phase 14: Enterprise Decision Intelligence & Initiative Governance
 * 12-state decision lifecycle, immutable approved versions, and outcome tracking.
 */

export type DecisionLifecycleState =
  | 'DRAFT'
  | 'UNDER_ANALYSIS'
  | 'PROPOSED'
  | 'STAKEHOLDER_REVIEW'
  | 'APPROVED'
  | 'IMPLEMENTATION_PLANNED'
  | 'IN_EXECUTION'
  | 'MONITORING'
  | 'TARGET_MET'
  | 'TARGET_MISSED'
  | 'AMENDED'
  | 'CLOSED';

export interface DecisionRecord {
  id: string;
  tenantId: string;
  title: string;
  description: string;
  category: 'REVENUE_PRICING' | 'CAPITAL_EXPENDITURE' | 'OPERATIONAL_EFFICIENCY' | 'MARKETING_ACQUISITION' | 'RISK_MITIGATION';
  currentState: DecisionLifecycleState;
  ownerId: string;
  targetKpiCode: string;
  baselineValue: number;
  targetDelta: number;
  observedActualValue?: number;
  outcomeStatus?: 'TARGET_MET' | 'TARGET_MISSED' | 'PENDING';
  approvedVersionNumber?: number;
  immutableSnapshot?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  history: Array<{
    fromState: DecisionLifecycleState;
    toState: DecisionLifecycleState;
    actorId: string;
    timestamp: string;
    note?: string;
  }>;
}

export class DecisionIntelligenceService {
  private decisions: Map<string, DecisionRecord> = new Map();

  public reset(): void {
    this.decisions.clear();
  }

  public createDecision(params: {
    id: string;
    tenantId: string;
    title: string;
    description: string;
    category: DecisionRecord['category'];
    ownerId: string;
    targetKpiCode: string;
    baselineValue: number;
    targetDelta: number;
  }): DecisionRecord {
    const now = new Date().toISOString();
    const decision: DecisionRecord = {
      id: params.id,
      tenantId: params.tenantId,
      title: params.title,
      description: params.description,
      category: params.category,
      currentState: 'DRAFT',
      ownerId: params.ownerId,
      targetKpiCode: params.targetKpiCode,
      baselineValue: params.baselineValue,
      targetDelta: params.targetDelta,
      outcomeStatus: 'PENDING',
      createdAt: now,
      updatedAt: now,
      history: [
        {
          fromState: 'DRAFT',
          toState: 'DRAFT',
          actorId: params.ownerId,
          timestamp: now,
          note: 'Initiative drafted',
        },
      ],
    };

    this.decisions.set(params.id, decision);
    return decision;
  }

  public transitionState(
    decisionId: string,
    nextState: DecisionLifecycleState,
    actorId: string,
    note?: string
  ): DecisionRecord {
    const decision = this.decisions.get(decisionId);
    if (!decision) {
      throw new Error(`Decision ${decisionId} not found`);
    }

    const prevState = decision.currentState;
    decision.currentState = nextState;
    decision.updatedAt = new Date().toISOString();
    decision.history.push({
      fromState: prevState,
      toState: nextState,
      actorId,
      timestamp: decision.updatedAt,
      note,
    });

    return decision;
  }

  public approveDecision(
    decisionId: string,
    approverId: string,
    snapshotData: Record<string, unknown>
  ): DecisionRecord {
    const decision = this.decisions.get(decisionId);
    if (!decision) {
      throw new Error(`Decision ${decisionId} not found`);
    }

    decision.approvedVersionNumber = (decision.approvedVersionNumber || 0) + 1;
    decision.immutableSnapshot = {
      ...snapshotData,
      version: decision.approvedVersionNumber,
      approvedBy: approverId,
      approvedAt: new Date().toISOString(),
    };

    return this.transitionState(decisionId, 'APPROVED', approverId, `Approved version ${decision.approvedVersionNumber}`);
  }

  public trackInitiativeOutcome(
    decisionId: string,
    observedActualValue: number,
    evaluatorId: string
  ): DecisionRecord {
    const decision = this.decisions.get(decisionId);
    if (!decision) {
      throw new Error(`Decision ${decisionId} not found`);
    }

    decision.observedActualValue = observedActualValue;
    const achievedDelta = observedActualValue - decision.baselineValue;
    const isTargetMet = decision.targetDelta >= 0
      ? achievedDelta >= decision.targetDelta
      : achievedDelta <= decision.targetDelta;

    decision.outcomeStatus = isTargetMet ? 'TARGET_MET' : 'TARGET_MISSED';
    const nextState = isTargetMet ? 'TARGET_MET' : 'TARGET_MISSED';

    return this.transitionState(
      decisionId,
      nextState,
      evaluatorId,
      `Observed ${observedActualValue} (delta ${achievedDelta} vs target ${decision.targetDelta}). Outcome: ${decision.outcomeStatus}`
    );
  }

  public getDecision(id: string): DecisionRecord | undefined {
    return this.decisions.get(id);
  }

  public listDecisions(tenantId: string, stateFilter?: DecisionLifecycleState): DecisionRecord[] {
    return Array.from(this.decisions.values()).filter((d) => {
      if (d.tenantId !== tenantId) return false;
      if (stateFilter && d.currentState !== stateFilter) return false;
      return true;
    });
  }
}

export const decisionIntelligenceService = new DecisionIntelligenceService();
