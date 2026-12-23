import { postJournalEntry, JournalEntry } from './general-ledger-engine.server';

export interface BankAccount {
  id: string;
  propertyId: string;
  legalEntityId: string;
  bankName: string;
  accountNumber: string;
  currency: string;
  currentBalanceMinor: number;
}

export interface BankTransaction {
  id: string;
  bankAccountId: string;
  transactionDate: string;
  reference: string;
  amountMinor: number;
  matchStatus: 'UNMATCHED' | 'MATCHED' | 'DISPUTED';
  matchedJournalEntryId?: string;
}

export interface CashShiftCount {
  shiftId: string;
  cashierId: string;
  shiftDate: string;
  expectedCashMinor: number;
  countedCashMinor: number;
  varianceMinor: number;
  explanation?: string;
}

const bankAccounts = new Map<string, BankAccount>();
const bankTransactions = new Map<string, BankTransaction>();
const cashShiftCounts = new Map<string, CashShiftCount>();

export function resetTreasuryAndReconciliation(): void {
  bankAccounts.clear();
  bankTransactions.clear();
  cashShiftCounts.clear();
}

export function registerBankAccount(acc: BankAccount): BankAccount {
  bankAccounts.set(acc.id, acc);
  return acc;
}

export function getBankAccount(id: string): BankAccount | null {
  return bankAccounts.get(id) || null;
}

/**
 * Parses and sanitizes bank statement CSV input.
 * Sanitizes against CSV formula injection (=, +, -, @).
 */
export function importBankStatementCSV(params: {
  bankAccountId: string;
  csvContent: string;
}): { importedCount: number; transactions: BankTransaction[] } {
  const bankAcc = bankAccounts.get(params.bankAccountId);
  if (!bankAcc) throw new Error(`Bank account ${params.bankAccountId} not found`);

  const lines = params.csvContent.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const transactions: BankTransaction[] = [];

  // Skip header if line 0 starts with Date / Reference
  const startIndex = lines[0].toLowerCase().includes('date') ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const parts = lines[i].split(',').map(p => p.trim());
    if (parts.length >= 3) {
      const dateStr = parts[0];
      let rawRef = parts[1];
      const amountStr = parts[2];

      // Formula injection sanitization
      if (/^[=+\-@\t\r]/.test(rawRef)) {
        rawRef = `'${rawRef}`;
      }

      const amountMinor = Math.round(parseFloat(amountStr) * 100);
      const tx: BankTransaction = {
        id: `btx-${Date.now()}-${i}`,
        bankAccountId: params.bankAccountId,
        transactionDate: dateStr,
        reference: rawRef,
        amountMinor,
        matchStatus: 'UNMATCHED',
      };

      bankTransactions.set(tx.id, tx);
      transactions.push(tx);
    }
  }

  return { importedCount: transactions.length, transactions };
}

/**
 * Reconciles Payment Processor Settlement:
 * Gross Sales - Merchant Discount Rate (MDR) Fee = Net Bank Deposit.
 * Debit: 1010_CASH_AND_BANK (Net), Debit: 5020_PAYMENT_PROCESSING_EXPENSE (Fee), Credit: 1020_PAYMENT_PROCESSOR_CLEARING (Gross).
 */
export function reconcilePaymentProcessorSettlement(params: {
  legalEntityId: string;
  propertyId: string;
  batchId: string;
  settlementDate: string;
  grossSalesMinor: number;
  mdrFeeMinor: number;
}): { netDepositMinor: number; journal: JournalEntry } {
  const netDepositMinor = params.grossSalesMinor - params.mdrFeeMinor;

  const journal = postJournalEntry({
    id: `jnl-proc-settle-${params.batchId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `SETTLE-${params.batchId}`,
    businessDate: params.settlementDate,
    sourceSystem: 'PAYMENT_PROCESSOR_SETTLEMENT',
    sourceEventId: params.batchId,
    sourceReference: `Settlement Batch ${params.batchId} net of fees`,
    effectType: 'PROCESSOR_SETTLEMENT_CLEARING',
    lines: [
      {
        accountCode: '1010_CASH_AND_BANK',
        description: `Net bank deposit for settlement batch ${params.batchId}`,
        debitMinor: netDepositMinor,
        creditMinor: 0,
      },
      {
        accountCode: '5020_PAYMENT_PROCESSING_EXPENSE',
        description: `Credit card processor MDR fee (${((params.mdrFeeMinor / params.grossSalesMinor) * 100).toFixed(2)}%)`,
        debitMinor: params.mdrFeeMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1020_PAYMENT_PROCESSOR_CLEARING',
        description: `Clear processor gross receivables`,
        debitMinor: 0,
        creditMinor: params.grossSalesMinor,
      },
    ],
  });

  return { netDepositMinor, journal };
}

/**
 * Reconciles a bank transaction against a corresponding GL clearing entry.
 */
export function reconcileBankTransaction(
  bankTransactionId: string,
  journalEntryId: string
): BankTransaction {
  const tx = bankTransactions.get(bankTransactionId);
  if (!tx) throw new Error(`Bank transaction ${bankTransactionId} not found`);

  tx.matchStatus = 'MATCHED';
  tx.matchedJournalEntryId = journalEntryId;
  return tx;
}

/**
 * Records physical cashier shift cash drop and counts.
 */
export function recordCashierShiftCount(params: {
  shiftId: string;
  cashierId: string;
  shiftDate: string;
  expectedCashMinor: number;
  countedCashMinor: number;
  explanation?: string;
}): CashShiftCount {
  const varianceMinor = params.countedCashMinor - params.expectedCashMinor;
  const count: CashShiftCount = {
    ...params,
    varianceMinor,
  };
  cashShiftCounts.set(params.shiftId, count);
  return count;
}
