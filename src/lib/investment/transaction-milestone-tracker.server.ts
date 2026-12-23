/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Transaction Milestone Tracker (14-Stage Lifecycle & Phase 16/15 Handoff)
 *
 * Enforces strict sequential closing milestones and gates transition to Phase 16
 * Onboarding and Phase 15 Verification only upon verified escrow settlement.
 */

export type TransactionStage =
  | 'TARGET_IDENTIFIED'
  | 'NDA_EXECUTED'
  | 'PRELIMINARY_UNDERWRITING'
  | 'LOI_ISSUED'
  | 'LOI_COUNTERSIGNED'
  | 'EXCLUSIVITY_PERIOD'
  | 'DUE_DILIGENCE_OPEN'
  | 'DEFINITIVE_PSA_DRAFTED'
  | 'INVESTMENT_COMMITTEE_APPROVED'
  | 'PSA_EXECUTED_DEPOSIT_FUNDED'
  | 'LENDER_COMMITMENT_SECURED'
  | 'TITLE_SURVEY_CLEARED'
  | 'CLOSING_ESCROW_SETTLED'
  | 'POST_CLOSE_TRANSITION_COMPLETED';

export const TRANSACTION_STAGES: TransactionStage[] = [
  'TARGET_IDENTIFIED',
  'NDA_EXECUTED',
  'PRELIMINARY_UNDERWRITING',
  'LOI_ISSUED',
  'LOI_COUNTERSIGNED',
  'EXCLUSIVITY_PERIOD',
  'DUE_DILIGENCE_OPEN',
  'DEFINITIVE_PSA_DRAFTED',
  'INVESTMENT_COMMITTEE_APPROVED',
  'PSA_EXECUTED_DEPOSIT_FUNDED',
  'LENDER_COMMITMENT_SECURED',
  'TITLE_SURVEY_CLEARED',
  'CLOSING_ESCROW_SETTLED',
  'POST_CLOSE_TRANSITION_COMPLETED',
];

export interface MilestoneRecord {
  stage: TransactionStage;
  completedAt?: string;
  completedBy?: string;
  evidenceReference?: string;
  notes?: string;
}

export interface TransactionLifecycle {
  dealId: string;
  dealName: string;
  currentStage: TransactionStage;
  milestones: Record<TransactionStage, MilestoneRecord>;
  escrowSettlementEvidence?: {
    escrowAgent: string;
    settlementStatementRef: string;
    fundsDisbursedUsd: number;
    closingDate: string;
  };
  phase16OnboardingTriggered: boolean;
  phase16TenantOrgId?: string;
  createdAt: string;
  updatedAt: string;
}

export class TransactionMilestoneTracker {
  private lifecycles: Map<string, TransactionLifecycle> = new Map();

  public initializeTransaction(dealId: string, dealName: string): TransactionLifecycle {
    const milestones: Record<TransactionStage, MilestoneRecord> = {} as any;
    for (const stage of TRANSACTION_STAGES) {
      milestones[stage] = { stage };
    }

    // Set first stage complete
    milestones.TARGET_IDENTIFIED = {
      stage: 'TARGET_IDENTIFIED',
      completedAt: new Date().toISOString(),
      completedBy: 'system',
      notes: 'Deal opportunity logged in pipeline',
    };

    const lifecycle: TransactionLifecycle = {
      dealId,
      dealName,
      currentStage: 'TARGET_IDENTIFIED',
      milestones,
      phase16OnboardingTriggered: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.lifecycles.set(dealId, lifecycle);
    return lifecycle;
  }

  public advanceMilestone(params: {
    dealId: string;
    targetStage: TransactionStage;
    completedBy: string;
    evidenceReference?: string;
    notes?: string;
  }): TransactionLifecycle {
    const lifecycle = this.lifecycles.get(params.dealId);
    if (!lifecycle) throw new Error(`Transaction lifecycle for deal ${params.dealId} not found`);

    const targetIndex = TRANSACTION_STAGES.indexOf(params.targetStage);
    const currentIndex = TRANSACTION_STAGES.indexOf(lifecycle.currentStage);

    if (targetIndex > currentIndex + 1) {
      throw new Error(`Cannot jump stages from ${lifecycle.currentStage} to ${params.targetStage}. Sequential advancement required.`);
    }

    lifecycle.milestones[params.targetStage] = {
      stage: params.targetStage,
      completedAt: new Date().toISOString(),
      completedBy: params.completedBy,
      evidenceReference: params.evidenceReference,
      notes: params.notes,
    };

    lifecycle.currentStage = params.targetStage;
    lifecycle.updatedAt = new Date().toISOString();
    return lifecycle;
  }

  public certifyEscrowSettlement(params: {
    dealId: string;
    escrowAgent: string;
    settlementStatementRef: string;
    fundsDisbursedUsd: number;
    closingDate: string;
    certifiedBy: string;
  }): TransactionLifecycle {
    const lifecycle = this.lifecycles.get(params.dealId);
    if (!lifecycle) throw new Error(`Deal ${params.dealId} not found`);

    if (params.fundsDisbursedUsd <= 0) {
      throw new Error('Settlement funds disbursed must be greater than zero');
    }

    lifecycle.escrowSettlementEvidence = {
      escrowAgent: params.escrowAgent,
      settlementStatementRef: params.settlementStatementRef,
      fundsDisbursedUsd: params.fundsDisbursedUsd,
      closingDate: params.closingDate,
    };

    this.advanceMilestone({
      dealId: params.dealId,
      targetStage: 'CLOSING_ESCROW_SETTLED',
      completedBy: params.certifiedBy,
      evidenceReference: params.settlementStatementRef,
      notes: `Escrow settled by ${params.escrowAgent}. Disbursed $${params.fundsDisbursedUsd.toLocaleString()}`,
    });

    return lifecycle;
  }

  public triggerPhase16OnboardingHandoff(dealId: string, tenantOrgId: string): {
    dealId: string;
    tenantOrgId: string;
    handoffStatus: 'SUCCESS_TRIGGERED' | 'BLOCKED_ESCROW_NOT_SETTLED';
    message: string;
  } {
    const lifecycle = this.lifecycles.get(dealId);
    if (!lifecycle) throw new Error(`Deal ${dealId} not found`);

    if (lifecycle.currentStage !== 'CLOSING_ESCROW_SETTLED' && lifecycle.currentStage !== 'POST_CLOSE_TRANSITION_COMPLETED') {
      return {
        dealId,
        tenantOrgId,
        handoffStatus: 'BLOCKED_ESCROW_NOT_SETTLED',
        message: `Handoff blocked: Current stage is ${lifecycle.currentStage}. Escrow closing must be settled before Phase 16 tenant onboarding begins.`,
      };
    }

    lifecycle.phase16OnboardingTriggered = true;
    lifecycle.phase16TenantOrgId = tenantOrgId;
    lifecycle.updatedAt = new Date().toISOString();

    return {
      dealId,
      tenantOrgId,
      handoffStatus: 'SUCCESS_TRIGGERED',
      message: `Phase 16 Onboarding triggered for tenant org ${tenantOrgId}. Phase 15 release verification gates will govern production go-live.`,
    };
  }

  public getLifecycle(dealId: string): TransactionLifecycle | undefined {
    return this.lifecycles.get(dealId);
  }

  public reset(): void {
    this.lifecycles.clear();
  }
}

export const transactionMilestoneTracker = new TransactionMilestoneTracker();
