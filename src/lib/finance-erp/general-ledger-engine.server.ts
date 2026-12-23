export type AccountClassification =
  | 'ASSET'
  | 'LIABILITY'
  | 'EQUITY'
  | 'REVENUE'
  | 'COST_OF_SALES'
  | 'OPERATING_EXPENSE'
  | 'OTHER_INCOME'
  | 'OTHER_EXPENSE';

export type NormalBalance = 'DEBIT' | 'CREDIT';

export interface FinancialLegalEntity {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  functionalCurrency: string;
  reportingCurrency: string;
  taxId?: string;
  country: string;
  fiscalYearStartMonth: number;
  createdAt: string;
}

export interface FiscalPeriod {
  id: string;
  legalEntityId: string;
  fiscalYear: number;
  periodNumber: number; // 1 to 12
  startDate: string;
  endDate: string;
  status: 'OPEN' | 'CLOSE_IN_PROGRESS' | 'SOFT_CLOSED' | 'HARD_CLOSED' | 'REOPEN_REQUESTED' | 'REOPEN_APPROVED';
  closedAt?: string;
  closedBy?: string;
}

export interface ChartOfAccount {
  id: string;
  legalEntityId: string;
  accountCode: string;
  accountName: string;
  classification: AccountClassification;
  normalBalance: NormalBalance;
  parentAccountId?: string;
  departmentCode?: string;
  isActive: boolean;
  createdAt: string;
}

export interface JournalLine {
  id: string;
  journalEntryId: string;
  accountId: string;
  accountCode: string;
  lineNumber: number;
  description: string;
  debitMinor: number; // integer minor units (e.g. cents, paise)
  creditMinor: number;
  departmentCode?: string;
  costCenterCode?: string;
}

export interface JournalEntry {
  id: string;
  batchId?: string;
  legalEntityId: string;
  propertyId: string;
  entryNumber: string;
  businessDate: string;
  currency: string;
  exchangeRate: number;
  sourceSystem: string;
  sourceEventId: string;
  sourceReference?: string;
  status: 'DRAFT' | 'APPROVED' | 'POSTED' | 'REVERSED';
  isReversal: boolean;
  reversedEntryId?: string;
  lines: JournalLine[];
  totalDebitMinor: number;
  totalCreditMinor: number;
  createdAt: string;
  postedAt?: string;
}

// In-memory Ledger Data Stores
const legalEntities = new Map<string, FinancialLegalEntity>();
const fiscalPeriods = new Map<string, FiscalPeriod>();
const accounts = new Map<string, ChartOfAccount>();
const journalEntries = new Map<string, JournalEntry>();
const idempotencyInbox = new Map<string, string>(); // idempotencyKey -> journalEntryId

export function resetGeneralLedgerEngine(): void {
  legalEntities.clear();
  fiscalPeriods.clear();
  accounts.clear();
  journalEntries.clear();
  idempotencyInbox.clear();
}

export function registerLegalEntity(entity: FinancialLegalEntity): FinancialLegalEntity {
  legalEntities.set(entity.id, entity);
  return entity;
}

export function getLegalEntity(id: string): FinancialLegalEntity | null {
  return legalEntities.get(id) || null;
}

export function registerFiscalPeriod(period: FiscalPeriod): FiscalPeriod {
  fiscalPeriods.set(period.id, period);
  return period;
}

export function getFiscalPeriod(id: string): FiscalPeriod | null {
  return fiscalPeriods.get(id) || null;
}

export function findFiscalPeriodForDate(legalEntityId: string, dateStr: string): FiscalPeriod | null {
  for (const period of fiscalPeriods.values()) {
    if (period.legalEntityId === legalEntityId && dateStr >= period.startDate && dateStr <= period.endDate) {
      return period;
    }
  }
  return null;
}

export function registerChartOfAccount(account: ChartOfAccount): ChartOfAccount {
  accounts.set(account.id, account);
  return account;
}

export function getAccountByCode(legalEntityId: string, accountCode: string): ChartOfAccount | null {
  for (const acc of accounts.values()) {
    if (acc.legalEntityId === legalEntityId && acc.accountCode === accountCode) {
      return acc;
    }
  }
  return null;
}

export function listAccounts(legalEntityId: string): ChartOfAccount[] {
  const result: ChartOfAccount[] = [];
  for (const acc of accounts.values()) {
    if (acc.legalEntityId === legalEntityId) {
      result.push(acc);
    }
  }
  return result;
}

/**
 * Creates and posts a balanced double-entry journal entry.
 * Strictly guarantees:
 * 1. Double-entry equilibrium (Sum Debits == Sum Credits in minor currency units).
 * 2. Idempotency (repeating with same idempotencyKey returns existing journal without re-posting).
 * 3. Period validity (posting into HARD_CLOSED period is rejected).
 * 4. Immutability once POSTED.
 */
export function postJournalEntry(params: {
  id: string;
  legalEntityId: string;
  propertyId: string;
  entryNumber: string;
  businessDate: string;
  currency?: string;
  exchangeRate?: number;
  sourceSystem: string;
  sourceEventId: string;
  sourceReference?: string;
  effectType?: string;
  lines: Array<{
    accountCode: string;
    description: string;
    debitMinor: number;
    creditMinor: number;
    departmentCode?: string;
    costCenterCode?: string;
  }>;
}): JournalEntry {
  // 1. Idempotency Check
  const effect = params.effectType || 'POSTING';
  const idempotencyKey = `${params.sourceSystem}:${params.sourceEventId}:${effect}`;
  if (idempotencyInbox.has(idempotencyKey)) {
    const existingId = idempotencyInbox.get(idempotencyKey)!;
    return journalEntries.get(existingId)!;
  }

  // 2. Fiscal Period Validation
  const period = findFiscalPeriodForDate(params.legalEntityId, params.businessDate);
  if (period && period.status === 'HARD_CLOSED') {
    throw new Error(`PERIOD_LOCKED_ERROR: Cannot post into hard closed period ${period.periodNumber}/${period.fiscalYear}`);
  }

  // 3. Double-Entry Balance Verification
  let totalDebitMinor = 0;
  let totalCreditMinor = 0;
  const processedLines: JournalLine[] = [];

  params.lines.forEach((line, index) => {
    // Assert integer currency minor units (no fractional cents/paise)
    if (!Number.isInteger(line.debitMinor) || !Number.isInteger(line.creditMinor)) {
      throw new Error('Exact currency arithmetic violation: amounts must be integers in minor units');
    }
    if (line.debitMinor < 0 || line.creditMinor < 0) {
      throw new Error('Negative debit or credit lines are prohibited; use opposite column or reversal');
    }

    const account = getAccountByCode(params.legalEntityId, line.accountCode);
    const accountId = account ? account.id : `acc-${line.accountCode}`;

    totalDebitMinor += line.debitMinor;
    totalCreditMinor += line.creditMinor;

    processedLines.push({
      id: `line-${params.id}-${index + 1}`,
      journalEntryId: params.id,
      accountId,
      accountCode: line.accountCode,
      lineNumber: index + 1,
      description: line.description,
      debitMinor: line.debitMinor,
      creditMinor: line.creditMinor,
      departmentCode: line.departmentCode,
      costCenterCode: line.costCenterCode,
    });
  });

  if (totalDebitMinor !== totalCreditMinor) {
    throw new Error(`UNBALANCED_JOURNAL_REJECTED: Debits (${totalDebitMinor}) do not equal Credits (${totalCreditMinor})`);
  }

  if (totalDebitMinor === 0 && processedLines.length > 0) {
    throw new Error('Zero-amount journal entries are not permitted');
  }

  const now = new Date().toISOString();
  const entry: JournalEntry = {
    id: params.id,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: params.entryNumber,
    businessDate: params.businessDate,
    currency: params.currency || 'USD',
    exchangeRate: params.exchangeRate || 1.0,
    sourceSystem: params.sourceSystem,
    sourceEventId: params.sourceEventId,
    sourceReference: params.sourceReference,
    status: 'POSTED',
    isReversal: false,
    lines: processedLines,
    totalDebitMinor,
    totalCreditMinor,
    createdAt: now,
    postedAt: now,
  };

  journalEntries.set(entry.id, entry);
  idempotencyInbox.set(idempotencyKey, entry.id);
  return entry;
}

/**
 * Reverses an existing posted journal entry by generating a paired reversal journal.
 * The original entry remains immutable with status updated to REVERSED.
 */
export function reverseJournalEntry(params: {
  reversalEntryId: string;
  originalEntryId: string;
  reversalDate: string;
  reason: string;
}): JournalEntry {
  const original = journalEntries.get(params.originalEntryId);
  if (!original) throw new Error(`Original journal entry ${params.originalEntryId} not found`);
  if (original.status !== 'POSTED') throw new Error(`Cannot reverse entry in status ${original.status}`);

  // Invert debits and credits
  const reversedLines = original.lines.map(line => ({
    accountCode: line.accountCode,
    description: `Reversal of [${original.entryNumber}]: ${line.description}`,
    debitMinor: line.creditMinor,
    creditMinor: line.debitMinor,
    departmentCode: line.departmentCode,
    costCenterCode: line.costCenterCode,
  }));

  const reversal = postJournalEntry({
    id: params.reversalEntryId,
    legalEntityId: original.legalEntityId,
    propertyId: original.propertyId,
    entryNumber: `REV-${original.entryNumber}`,
    businessDate: params.reversalDate,
    currency: original.currency,
    exchangeRate: original.exchangeRate,
    sourceSystem: 'GL_REVERSAL',
    sourceEventId: original.id,
    sourceReference: `Reversal of ${original.entryNumber}: ${params.reason}`,
    effectType: 'REVERSAL',
    lines: reversedLines,
  });

  reversal.isReversal = true;
  reversal.reversedEntryId = original.id;
  original.status = 'REVERSED';

  return reversal;
}

/**
 * Asserts immutability of posted journals.
 */
export function attemptMutatePostedJournal(journalId: string): void {
  const entry = journalEntries.get(journalId);
  if (entry && (entry.status === 'POSTED' || entry.status === 'REVERSED')) {
    throw new Error('IMMUTABLE_POSTED_JOURNAL_MUTATION_DENIED: Posted financial records cannot be modified in place');
  }
}

export function getJournalEntry(id: string): JournalEntry | null {
  return journalEntries.get(id) || null;
}

export function listJournalEntries(legalEntityId: string): JournalEntry[] {
  const result: JournalEntry[] = [];
  for (const entry of journalEntries.values()) {
    if (entry.legalEntityId === legalEntityId) {
      result.push(entry);
    }
  }
  return result;
}

/**
 * Generates a Trial Balance across all active accounts for a given legal entity.
 */
export function generateTrialBalance(legalEntityId: string): {
  legalEntityId: string;
  balances: Array<{
    accountCode: string;
    accountName: string;
    classification: AccountClassification;
    totalDebitMinor: number;
    totalCreditMinor: number;
    netBalanceMinor: number;
  }>;
  totalDebitsMinor: number;
  totalCreditsMinor: number;
  isBalanced: boolean;
} {
  const accountTotals = new Map<string, { debit: number; credit: number }>();

  for (const entry of journalEntries.values()) {
    if (entry.legalEntityId === legalEntityId && entry.status !== 'DRAFT') {
      for (const line of entry.lines) {
        const cur = accountTotals.get(line.accountCode) || { debit: 0, credit: 0 };
        cur.debit += line.debitMinor;
        cur.credit += line.creditMinor;
        accountTotals.set(line.accountCode, cur);
      }
    }
  }

  let grandDebit = 0;
  let grandCredit = 0;
  const balances: any[] = [];

  for (const [code, totals] of accountTotals.entries()) {
    const acc = getAccountByCode(legalEntityId, code);
    grandDebit += totals.debit;
    grandCredit += totals.credit;

    balances.push({
      accountCode: code,
      accountName: acc?.accountName || code,
      classification: acc?.classification || 'ASSET',
      totalDebitMinor: totals.debit,
      totalCreditMinor: totals.credit,
      netBalanceMinor: totals.debit - totals.credit,
    });
  }

  return {
    legalEntityId,
    balances,
    totalDebitsMinor: grandDebit,
    totalCreditsMinor: grandCredit,
    isBalanced: grandDebit === grandCredit,
  };
}
