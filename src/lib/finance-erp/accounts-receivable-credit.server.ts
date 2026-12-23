import { postJournalEntry, JournalEntry } from './general-ledger-engine.server';

export interface CustomerReceivableAccount {
  id: string;
  propertyId: string;
  legalEntityId: string;
  corporateName: string;
  taxId?: string;
  creditLimitMinor: number;
  currentBalanceMinor: number;
  pendingExposureMinor: number;
  paymentTermsDays: number;
  isActive: boolean;
}

export interface ReceivableInvoice {
  id: string;
  customerAccountId: string;
  propertyId: string;
  legalEntityId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  amountMinor: number;
  paidAmountMinor: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'WRITTEN_OFF';
}

const customerAccounts = new Map<string, CustomerReceivableAccount>();
const arInvoices = new Map<string, ReceivableInvoice>();

export function resetAccountsReceivable(): void {
  customerAccounts.clear();
  arInvoices.clear();
}

export function registerCustomerAccount(account: CustomerReceivableAccount): CustomerReceivableAccount {
  customerAccounts.set(account.id, account);
  return account;
}

export function getCustomerAccount(id: string): CustomerReceivableAccount | null {
  return customerAccounts.get(id) || null;
}

/**
 * Concurrency-Safe Credit Exposure Check & Reservation.
 * Verifies that existing balance + pending exposure + proposed amount does NOT exceed creditLimitMinor.
 */
export function reserveCorporateCredit(accountId: string, amountMinor: number): CustomerReceivableAccount {
  const acc = customerAccounts.get(accountId);
  if (!acc) throw new Error(`Customer account ${accountId} not found`);

  const currentAvailable = acc.creditLimitMinor - (acc.currentBalanceMinor + acc.pendingExposureMinor);
  if (amountMinor > currentAvailable) {
    throw new Error(`CREDIT_LIMIT_EXCEEDED: Requested ${amountMinor} exceeds remaining available credit ${currentAvailable}`);
  }

  acc.pendingExposureMinor += amountMinor;
  return acc;
}

/**
 * Issues an AR invoice to a corporate client and posts to GL.
 * Debit: 1120_CORPORATE_RECEIVABLE, Credit: 1110_GUEST_RECEIVABLE (city ledger transfer).
 */
export function issueReceivableInvoice(params: {
  id: string;
  customerAccountId: string;
  propertyId: string;
  legalEntityId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  amountMinor: number;
}): { invoice: ReceivableInvoice; journal: JournalEntry } {
  const acc = customerAccounts.get(params.customerAccountId);
  if (!acc) throw new Error(`Customer account ${params.customerAccountId} not found`);

  // Move from pending exposure to current posted balance
  acc.pendingExposureMinor = Math.max(0, acc.pendingExposureMinor - params.amountMinor);
  acc.currentBalanceMinor += params.amountMinor;

  const inv: ReceivableInvoice = {
    ...params,
    paidAmountMinor: 0,
    status: 'UNPAID',
  };
  arInvoices.set(inv.id, inv);

  const journal = postJournalEntry({
    id: `jnl-ar-inv-${params.id}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `AR-INV-${params.invoiceNumber}`,
    businessDate: params.invoiceDate,
    sourceSystem: 'ACCOUNTS_RECEIVABLE',
    sourceEventId: params.id,
    sourceReference: `Corporate city ledger billing for ${acc.corporateName}`,
    effectType: 'CORPORATE_AR_INVOICE_ISSUANCE',
    lines: [
      {
        accountCode: '1120_CORPORATE_RECEIVABLE',
        description: `Receivable from ${acc.corporateName}`,
        debitMinor: params.amountMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1110_GUEST_RECEIVABLE',
        description: `Clear guest folio city ledger transfer`,
        debitMinor: 0,
        creditMinor: params.amountMinor,
      },
    ],
  });

  return { invoice: inv, journal };
}

/**
 * Records collection payment against corporate invoice.
 * Debit: 1010_CASH / 1020_PAYMENT_PROCESSOR_CLEARING, Credit: 1120_CORPORATE_RECEIVABLE.
 */
export function recordReceivablePayment(params: {
  invoiceId: string;
  amountMinor: number;
  paymentDate: string;
  paymentMethod?: string;
}): { invoice: ReceivableInvoice; journal: JournalEntry } {
  const inv = arInvoices.get(params.invoiceId);
  if (!inv) throw new Error(`AR Invoice ${params.invoiceId} not found`);

  const remaining = inv.amountMinor - inv.paidAmountMinor;
  if (params.amountMinor > remaining) {
    throw new Error(`Payment ${params.amountMinor} exceeds remaining unpaid invoice balance ${remaining}`);
  }

  inv.paidAmountMinor += params.amountMinor;
  inv.status = inv.paidAmountMinor >= inv.amountMinor ? 'PAID' : 'PARTIALLY_PAID';

  const acc = customerAccounts.get(inv.customerAccountId);
  if (acc) {
    acc.currentBalanceMinor = Math.max(0, acc.currentBalanceMinor - params.amountMinor);
  }

  const journal = postJournalEntry({
    id: `jnl-ar-pay-${params.invoiceId}-${Date.now()}`,
    legalEntityId: inv.legalEntityId,
    propertyId: inv.propertyId,
    entryNumber: `AR-PAY-${inv.invoiceNumber}`,
    businessDate: params.paymentDate,
    sourceSystem: 'ACCOUNTS_RECEIVABLE_PAYMENT',
    sourceEventId: `${params.invoiceId}:collection:${params.amountMinor}`,
    sourceReference: `Collection receipt for Invoice ${inv.invoiceNumber}`,
    effectType: 'CORPORATE_AR_COLLECTION',
    lines: [
      {
        accountCode: '1020_PAYMENT_PROCESSOR_CLEARING',
        description: `Collection receipt via bank/transfer`,
        debitMinor: params.amountMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1120_CORPORATE_RECEIVABLE',
        description: `Reduction of corporate receivable balance`,
        debitMinor: 0,
        creditMinor: params.amountMinor,
      },
    ],
  });

  return { invoice: inv, journal };
}

/**
 * Calculates Accounts Receivable Aging Buckets.
 */
export function calculateARAging(legalEntityId: string, asOfDate: string): {
  days0To30Minor: number;
  days31To60Minor: number;
  days61To90Minor: number;
  days90PlusMinor: number;
  totalReceivableMinor: number;
} {
  const asOfEpoch = new Date(asOfDate).getTime();
  let days0To30Minor = 0;
  let days31To60Minor = 0;
  let days61To90Minor = 0;
  let days90PlusMinor = 0;

  for (const inv of arInvoices.values()) {
    if (inv.legalEntityId === legalEntityId && (inv.status === 'UNPAID' || inv.status === 'PARTIALLY_PAID')) {
      const unpaid = inv.amountMinor - inv.paidAmountMinor;
      const dueEpoch = new Date(inv.dueDate).getTime();
      const daysOverdue = Math.floor((asOfEpoch - dueEpoch) / (1000 * 60 * 60 * 24));

      if (daysOverdue <= 30) days0To30Minor += unpaid;
      else if (daysOverdue <= 60) days31To60Minor += unpaid;
      else if (daysOverdue <= 90) days61To90Minor += unpaid;
      else days90PlusMinor += unpaid;
    }
  }

  return {
    days0To30Minor,
    days31To60Minor,
    days61To90Minor,
    days90PlusMinor,
    totalReceivableMinor: days0To30Minor + days31To60Minor + days61To90Minor + days90PlusMinor,
  };
}

/**
 * Enforces dual approval for bad-debt write-offs. Autonomous write-offs are blocked.
 */
export function writeOffReceivable(params: {
  invoiceId: string;
  controllerId: string;
  generalManagerId: string;
  reason: string;
}): ReceivableInvoice {
  if (!params.controllerId || !params.generalManagerId) {
    throw new Error('DUAL_APPROVAL_REQUIRED: Bad debt write-offs require both Controller and General Manager approval');
  }
  if (params.controllerId === params.generalManagerId) {
    throw new Error('SEGREGATION_OF_DUTIES_VIOLATION: Controller and GM must be distinct approvers for write-offs');
  }

  const inv = arInvoices.get(params.invoiceId);
  if (!inv) throw new Error(`Invoice ${params.invoiceId} not found`);

  inv.status = 'WRITTEN_OFF';
  return inv;
}
