/**
 * Phase 16 V2: Payment & Finance Health Monitor
 * Observes clearing mismatches and payment callback failures while prohibiting autonomous refunds or journal postings.
 */

export type FinanceSignalType =
  | 'PAYMENT_CALLBACK_FAILURE'
  | 'PAYMENT_OUTCOME_UNKNOWN'
  | 'REFUND_RECONCILIATION'
  | 'PROCESSOR_CLEARING_MISMATCH'
  | 'FOLIO_POSTING_FAILURE'
  | 'JOURNAL_RECONCILIATION_FAILURE';

export interface FinanceIntegritySignal {
  id: string;
  propertyId: string;
  signalType: FinanceSignalType;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  varianceAmount: number;
  affectedTransactionId?: string;
  isReconciled: boolean;
  detectedAt: string;
}

class FinanceIntegrationHealthEngine {
  private signals: FinanceIntegritySignal[] = [];

  public recordSignal(params: {
    propertyId: string;
    signalType: FinanceSignalType;
    severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    varianceAmount?: number;
    affectedTransactionId?: string;
  }): FinanceIntegritySignal {
    const signal: FinanceIntegritySignal = {
      id: `fin_${Math.random().toString(36).substring(2, 11)}`,
      propertyId: params.propertyId,
      signalType: params.signalType,
      severity: params.severity ?? 'MEDIUM',
      varianceAmount: params.varianceAmount ?? 0.0,
      affectedTransactionId: params.affectedTransactionId,
      isReconciled: false,
      detectedAt: new Date().toISOString(),
    };

    this.signals.push(signal);
    return signal;
  }

  public attemptAutomatedJournalCorrection(params: {
    propertyId: string;
    actorRole: string;
    amount: number;
  }): void {
    if (params.actorRole.includes('SUPPORT') || params.actorRole.includes('AI_AGENT')) {
      throw new Error(
        `Financial Governance Boundary: Support staff and AI agents are strictly prohibited from posting financial journal entries!`
      );
    }
  }

  public attemptAutomatedRefund(params: {
    propertyId: string;
    actorRole: string;
    amount: number;
  }): void {
    if (params.actorRole.includes('SUPPORT') || params.actorRole.includes('AI_AGENT') || params.actorRole.includes('AUTONOMOUS')) {
      throw new Error(
        `Financial Governance Boundary: Autonomous support refund execution is strictly prohibited by platform invariants!`
      );
    }
  }

  public getSignals(propertyId?: string): FinanceIntegritySignal[] {
    if (!propertyId) return [...this.signals];
    return this.signals.filter((s) => s.propertyId === propertyId);
  }

  public reset(): void {
    this.signals = [];
  }
}

export const financeIntegrationHealthEngine = new FinanceIntegrationHealthEngine();
