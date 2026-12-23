/**
 * Phase 15: Financial Integrity, Double-Entry Balancing & Payment Reconciler
 * Verifies balanced general ledger postings, minor unit precision,
 * folio lock invariants, payment webhook replay prevention, and bank reconciliation.
 */

export interface JournalLine {
  accountId: string;
  accountName: string;
  debitMinorUnits: number;
  creditMinorUnits: number;
  description: string;
}

export interface JournalEntry {
  id: string;
  tenantId: string;
  propertyId: string;
  fiscalDate: string;
  description: string;
  lines: JournalLine[];
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean;
  isRestatement: boolean;
  reversalOfJournalId?: string;
  createdAt: string;
}

export interface Folio {
  id: string;
  reservationId: string;
  status: 'OPEN' | 'SETTLING' | 'CLOSED';
  balanceMinorUnits: number;
  charges: { chargeId: string; amountMinorUnits: number; description: string }[];
}

export interface BankSettlementPayout {
  payoutId: string;
  gatewayTransactionId: string;
  amountMinorUnits: number;
  clearingDate: string;
  status: 'MATCHED' | 'UNRECONCILED_VARIANCE';
  varianceMinorUnits: number;
}

export class FinancialIntegrityLabService {
  private journals: Map<string, JournalEntry> = new Map();
  private folios: Map<string, Folio> = new Map();
  private processedPaymentEvents: Set<string> = new Set();
  private settlementPayouts: Map<string, BankSettlementPayout> = new Map();

  public postJournalEntry(entry: {
    tenantId: string;
    propertyId: string;
    fiscalDate: string;
    description: string;
    lines: JournalLine[];
    reversalOfJournalId?: string;
  }): { success: boolean; journal?: JournalEntry; error?: string } {
    const totalDebits = entry.lines.reduce((sum, l) => sum + l.debitMinorUnits, 0);
    const totalCredits = entry.lines.reduce((sum, l) => sum + l.creditMinorUnits, 0);

    if (totalDebits !== totalCredits) {
      return {
        success: false,
        error: `UNBALANCED_JOURNAL_REJECTED: Debits (${totalDebits}) do not equal Credits (${totalCredits})`,
      };
    }

    const journalId = `jnl-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const journal: JournalEntry = {
      id: journalId,
      tenantId: entry.tenantId,
      propertyId: entry.propertyId,
      fiscalDate: entry.fiscalDate,
      description: entry.description,
      lines: entry.lines,
      totalDebits,
      totalCredits,
      isBalanced: true,
      isRestatement: !!entry.reversalOfJournalId,
      reversalOfJournalId: entry.reversalOfJournalId,
      createdAt: new Date().toISOString(),
    };

    this.journals.set(journalId, journal);
    return { success: true, journal };
  }

  public registerFolio(folio: Folio): void {
    this.folios.set(folio.id, folio);
  }

  public getFolio(folioId: string): Folio | undefined {
    return this.folios.get(folioId);
  }

  public postRoomCharge(
    folioId: string,
    charge: { amountMinorUnits: number; description: string }
  ): { success: boolean; error?: string; folio?: Folio } {
    const folio = this.folios.get(folioId);
    if (!folio) {
      return { success: false, error: 'FOLIO_NOT_FOUND' };
    }

    if (folio.status === 'CLOSED') {
      return {
        success: false,
        error: 'FOLIO_LOCKED: Cannot post charges to a checked-out or closed folio',
      };
    }

    folio.charges.push({
      chargeId: `chg-${Date.now()}`,
      amountMinorUnits: charge.amountMinorUnits,
      description: charge.description,
    });
    folio.balanceMinorUnits += charge.amountMinorUnits;

    this.folios.set(folioId, folio);
    return { success: true, folio };
  }

  public processPaymentWebhook(
    eventId: string,
    folioId: string,
    paymentAmountMinorUnits: number
  ): { status: 'CAPTURED' | 'DUPLICATE_IGNORED' | 'ERROR'; message: string } {
    if (this.processedPaymentEvents.has(eventId)) {
      return {
        status: 'DUPLICATE_IGNORED',
        message: 'Payment webhook event already processed; replay ignored to prevent double crediting',
      };
    }

    const folio = this.folios.get(folioId);
    if (!folio) {
      return { status: 'ERROR', message: 'Folio not found for payment' };
    }

    folio.balanceMinorUnits -= paymentAmountMinorUnits;
    if (folio.balanceMinorUnits <= 0) {
      folio.status = 'CLOSED';
    }
    this.folios.set(folioId, folio);

    this.processedPaymentEvents.add(eventId);

    return {
      status: 'CAPTURED',
      message: `Payment of ${paymentAmountMinorUnits} minor units captured and applied to folio ${folioId}`,
    };
  }

  public reconcileBankSettlement(
    payoutId: string,
    gatewayTxId: string,
    clearingAmountMinorUnits: number,
    expectedAmountMinorUnits: number
  ): BankSettlementPayout {
    const variance = clearingAmountMinorUnits - expectedAmountMinorUnits;
    const payout: BankSettlementPayout = {
      payoutId,
      gatewayTransactionId: gatewayTxId,
      amountMinorUnits: clearingAmountMinorUnits,
      clearingDate: new Date().toISOString(),
      status: variance === 0 ? 'MATCHED' : 'UNRECONCILED_VARIANCE',
      varianceMinorUnits: variance,
    };

    this.settlementPayouts.set(payoutId, payout);
    return payout;
  }

  public restateJournal(
    originalJournalId: string,
    correctionReason: string,
    correctingLines: JournalLine[]
  ): { success: boolean; originalJournal?: JournalEntry; adjustmentJournal?: JournalEntry; error?: string } {
    const original = this.journals.get(originalJournalId);
    if (!original) {
      return { success: false, error: 'ORIGINAL_JOURNAL_NOT_FOUND' };
    }

    // Never modify or delete original journal (INV-09)
    const result = this.postJournalEntry({
      tenantId: original.tenantId,
      propertyId: original.propertyId,
      fiscalDate: new Date().toISOString().split('T')[0],
      description: `Restatement for Journal ${originalJournalId}: ${correctionReason}`,
      lines: correctingLines,
      reversalOfJournalId: originalJournalId,
    });

    if (!result.success || !result.journal) {
      return { success: false, error: result.error };
    }

    return {
      success: true,
      originalJournal: original,
      adjustmentJournal: result.journal,
    };
  }

  public getJournals(): JournalEntry[] {
    return Array.from(this.journals.values());
  }

  public reset(): void {
    this.journals.clear();
    this.folios.clear();
    this.processedPaymentEvents.clear();
    this.settlementPayouts.clear();
  }
}

export const financialIntegrityLab = new FinancialIntegrityLabService();
