import { postJournalEntry, JournalEntry } from './general-ledger-engine.server';

export interface Vendor {
  id: string;
  propertyId: string;
  legalEntityId: string;
  vendorCode: string;
  vendorName: string;
  taxId?: string;
  paymentTermsDays: number;
  bankAccountNumber?: string;
  bankRoutingCode?: string;
  bankVerified: boolean;
  verifiedBy?: string;
  isActive: boolean;
}

export interface PurchaseRequisition {
  id: string;
  propertyId: string;
  legalEntityId: string;
  requisitionNumber: string;
  departmentCode: string;
  requesterId: string;
  totalAmountMinor: number;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PO_ISSUED';
  budgetVerified: boolean;
}

export interface PurchaseOrder {
  id: string;
  propertyId: string;
  legalEntityId: string;
  vendorId: string;
  poNumber: string;
  requesterId: string;
  totalAmountMinor: number;
  currency: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'ISSUED' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CLOSED';
  approvedBy?: string;
}

export interface GoodsReceipt {
  id: string;
  poId: string;
  propertyId: string;
  grnNumber: string;
  receivedDate: string;
  receivedBy: string;
  receivedQuantity: number;
  receivedAmountMinor: number;
  status: 'RECEIVED';
}

export interface SupplierInvoice {
  id: string;
  vendorId: string;
  poId: string;
  grnId?: string;
  propertyId: string;
  legalEntityId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  totalAmountMinor: number;
  invoicedQuantity: number;
  matchStatus: 'MATCHED' | 'PRICE_VARIANCE' | 'QUANTITY_VARIANCE' | 'MISSING_RECEIPT' | 'MISSING_PO';
  status: 'RECEIVED' | 'APPROVED' | 'POSTED' | 'PAID' | 'DISPUTED';
  paymentApprovedBy?: string;
}

const vendors = new Map<string, Vendor>();
const requisitions = new Map<string, PurchaseRequisition>();
const purchaseOrders = new Map<string, PurchaseOrder>();
const goodsReceipts = new Map<string, GoodsReceipt>();
const supplierInvoices = new Map<string, SupplierInvoice>();

export function resetProcureToPay(): void {
  vendors.clear();
  requisitions.clear();
  purchaseOrders.clear();
  goodsReceipts.clear();
  supplierInvoices.clear();
}

export function registerVendor(vendor: Vendor): Vendor {
  vendors.set(vendor.id, vendor);
  return vendor;
}

export function verifyVendorBankDetails(vendorId: string, controllerId: string): Vendor {
  const v = vendors.get(vendorId);
  if (!v) throw new Error(`Vendor ${vendorId} not found`);
  v.bankVerified = true;
  v.verifiedBy = controllerId;
  return v;
}

export function createPurchaseRequisition(params: {
  id: string;
  propertyId: string;
  legalEntityId: string;
  requisitionNumber: string;
  departmentCode: string;
  requesterId: string;
  totalAmountMinor: number;
  budgetAvailableMinor: number;
}): PurchaseRequisition {
  const budgetVerified = params.budgetAvailableMinor >= params.totalAmountMinor;
  const pr: PurchaseRequisition = {
    id: params.id,
    propertyId: params.propertyId,
    legalEntityId: params.legalEntityId,
    requisitionNumber: params.requisitionNumber,
    departmentCode: params.departmentCode,
    requesterId: params.requesterId,
    totalAmountMinor: params.totalAmountMinor,
    status: budgetVerified ? 'SUBMITTED' : 'REJECTED',
    budgetVerified,
  };
  requisitions.set(pr.id, pr);
  return pr;
}

export function createPurchaseOrder(params: {
  id: string;
  propertyId: string;
  legalEntityId: string;
  vendorId: string;
  poNumber: string;
  requesterId: string;
  totalAmountMinor: number;
  currency?: string;
}): PurchaseOrder {
  const po: PurchaseOrder = {
    id: params.id,
    propertyId: params.propertyId,
    legalEntityId: params.legalEntityId,
    vendorId: params.vendorId,
    poNumber: params.poNumber,
    requesterId: params.requesterId,
    totalAmountMinor: params.totalAmountMinor,
    currency: params.currency || 'USD',
    status: 'PENDING_APPROVAL',
  };
  purchaseOrders.set(po.id, po);
  return po;
}

/**
 * Enforces Segregation of Duties: Requester cannot approve their own high-value PO (> $1,000 / 100,000 minor units).
 */
export function approvePurchaseOrder(poId: string, approverId: string): PurchaseOrder {
  const po = purchaseOrders.get(poId);
  if (!po) throw new Error(`PO ${poId} not found`);

  if (po.totalAmountMinor > 100000 && po.requesterId === approverId) {
    throw new Error('SEGREGATION_OF_DUTIES_VIOLATION: Requester cannot approve their own high-value purchase order');
  }

  po.status = 'APPROVED';
  po.approvedBy = approverId;
  return po;
}

/**
 * Logs Goods Receipt and posts inventory accrual journal.
 * Debit: 1210_INVENTORY, Credit: 2030_ACCRUED_UNBILLED_PURCHASES.
 */
export function receiveGoods(params: {
  id: string;
  poId: string;
  propertyId: string;
  legalEntityId: string;
  grnNumber: string;
  receivedDate: string;
  receivedBy: string;
  receivedQuantity: number;
  receivedAmountMinor: number;
}): { goodsReceipt: GoodsReceipt; journal: JournalEntry } {
  const po = purchaseOrders.get(params.poId);
  if (!po) throw new Error(`PO ${params.poId} not found`);

  const grn: GoodsReceipt = {
    id: params.id,
    poId: params.poId,
    propertyId: params.propertyId,
    grnNumber: params.grnNumber,
    receivedDate: params.receivedDate,
    receivedBy: params.receivedBy,
    receivedQuantity: params.receivedQuantity,
    receivedAmountMinor: params.receivedAmountMinor,
    status: 'RECEIVED',
  };
  goodsReceipts.set(grn.id, grn);

  po.status = params.receivedAmountMinor >= po.totalAmountMinor ? 'RECEIVED' : 'PARTIALLY_RECEIVED';

  const journal = postJournalEntry({
    id: `jnl-grn-${params.id}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `GRN-${params.grnNumber}`,
    businessDate: params.receivedDate,
    sourceSystem: 'PROCUREMENT_GRN',
    sourceEventId: params.id,
    sourceReference: `Goods receipt for PO ${po.poNumber}`,
    effectType: 'INVENTORY_RECEIPT_ACCRUAL',
    lines: [
      {
        accountCode: '1210_INVENTORY',
        description: `Stock received under GRN ${params.grnNumber}`,
        debitMinor: params.receivedAmountMinor,
        creditMinor: 0,
      },
      {
        accountCode: '2030_ACCRUED_UNBILLED_PURCHASES',
        description: `Unbilled liability for received goods`,
        debitMinor: 0,
        creditMinor: params.receivedAmountMinor,
      },
    ],
  });

  return { goodsReceipt: grn, journal };
}

/**
 * Three-Way Matching & Supplier Invoice Processing.
 * Detects duplicate invoices, checks PO & GRN, and posts AP journal.
 */
export function processSupplierInvoice(params: {
  id: string;
  vendorId: string;
  poId: string;
  grnId?: string;
  propertyId: string;
  legalEntityId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  totalAmountMinor: number;
  invoicedQuantity: number;
}): { invoice: SupplierInvoice; journal?: JournalEntry } {
  // 1. Duplicate Invoice Detection
  for (const existing of supplierInvoices.values()) {
    if (existing.vendorId === params.vendorId && existing.invoiceNumber === params.invoiceNumber) {
      throw new Error(`DUPLICATE_SUPPLIER_INVOICE_REJECTED: Invoice ${params.invoiceNumber} already exists for vendor ${params.vendorId}`);
    }
  }

  const po = purchaseOrders.get(params.poId);
  if (!po) {
    const inv: SupplierInvoice = {
      ...params,
      matchStatus: 'MISSING_PO',
      status: 'DISPUTED',
    };
    supplierInvoices.set(inv.id, inv);
    return { invoice: inv };
  }

  const grn = params.grnId ? goodsReceipts.get(params.grnId) : null;
  if (!grn) {
    const inv: SupplierInvoice = {
      ...params,
      matchStatus: 'MISSING_RECEIPT',
      status: 'DISPUTED',
    };
    supplierInvoices.set(inv.id, inv);
    return { invoice: inv };
  }

  // 2. Quantity & Price Tolerance Check (2% tolerance)
  const priceVariance = Math.abs(params.totalAmountMinor - po.totalAmountMinor) / po.totalAmountMinor;
  let matchStatus: SupplierInvoice['matchStatus'] = 'MATCHED';
  if (params.invoicedQuantity > grn.receivedQuantity) {
    matchStatus = 'QUANTITY_VARIANCE';
  } else if (priceVariance > 0.02) {
    matchStatus = 'PRICE_VARIANCE';
  }

  const isMatched = matchStatus === 'MATCHED';
  const invoice: SupplierInvoice = {
    ...params,
    matchStatus,
    status: isMatched ? 'APPROVED' : 'DISPUTED',
  };
  supplierInvoices.set(invoice.id, invoice);

  let journal: JournalEntry | undefined;
  if (isMatched) {
    // Post AP Journal: Clear Accrued Purchases, credit Accounts Payable
    journal = postJournalEntry({
      id: `jnl-ap-inv-${invoice.id}`,
      legalEntityId: params.legalEntityId,
      propertyId: params.propertyId,
      entryNumber: `AP-INV-${invoice.invoiceNumber}`,
      businessDate: params.invoiceDate,
      sourceSystem: 'ACCOUNTS_PAYABLE',
      sourceEventId: invoice.id,
      sourceReference: `Supplier Invoice ${invoice.invoiceNumber} matched against PO ${po.poNumber}`,
      effectType: 'SUPPLIER_INVOICE_MATCH',
      lines: [
        {
          accountCode: '2030_ACCRUED_UNBILLED_PURCHASES',
          description: `Clear unbilled purchase accrual PO ${po.poNumber}`,
          debitMinor: params.totalAmountMinor,
          creditMinor: 0,
        },
        {
          accountCode: '2020_ACCOUNTS_PAYABLE',
          description: `Supplier liability for invoice ${invoice.invoiceNumber}`,
          debitMinor: 0,
          creditMinor: params.totalAmountMinor,
        },
      ],
    });
    invoice.status = 'POSTED';
  }

  return { invoice, journal };
}

/**
 * Calculates Accounts Payable Aging Buckets.
 */
export function calculateAPAging(legalEntityId: string, asOfDate: string): {
  currentMinor: number;
  days1To30Minor: number;
  days31To60Minor: number;
  days61To90Minor: number;
  days90PlusMinor: number;
  totalPayableMinor: number;
} {
  const asOfEpoch = new Date(asOfDate).getTime();
  let currentMinor = 0;
  let days1To30Minor = 0;
  let days31To60Minor = 0;
  let days61To90Minor = 0;
  let days90PlusMinor = 0;

  for (const inv of supplierInvoices.values()) {
    if (inv.legalEntityId === legalEntityId && inv.status === 'POSTED') {
      const dueEpoch = new Date(inv.dueDate).getTime();
      const daysOverdue = Math.floor((asOfEpoch - dueEpoch) / (1000 * 60 * 60 * 24));

      if (daysOverdue <= 0) currentMinor += inv.totalAmountMinor;
      else if (daysOverdue <= 30) days1To30Minor += inv.totalAmountMinor;
      else if (daysOverdue <= 60) days31To60Minor += inv.totalAmountMinor;
      else if (daysOverdue <= 90) days61To90Minor += inv.totalAmountMinor;
      else days90PlusMinor += inv.totalAmountMinor;
    }
  }

  return {
    currentMinor,
    days1To30Minor,
    days31To60Minor,
    days61To90Minor,
    days90PlusMinor,
    totalPayableMinor: currentMinor + days1To30Minor + days31To60Minor + days61To90Minor + days90PlusMinor,
  };
}
