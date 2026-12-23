import { postJournalEntry, JournalEntry } from './general-ledger-engine.server';

export interface DepositRecord {
  depositId: string;
  reservationId: string;
  guestId: string;
  originalAmountMinor: number;
  remainingAmountMinor: number;
  status: 'HELD' | 'APPLIED' | 'REFUNDED' | 'FORFEITED';
  createdAt: string;
}

const guestDepositRecords = new Map<string, DepositRecord>();

export function resetRevenueAccounting(): void {
  guestDepositRecords.clear();
}

/**
 * 1. Guest Advance Deposit: Credited to Contract Liability (GUEST_DEPOSIT_LIABILITY).
 * Never recognized as earned room revenue upon initial collection.
 */
export function postAdvanceDepositReceived(params: {
  legalEntityId: string;
  propertyId: string;
  depositId: string;
  reservationId: string;
  guestId: string;
  amountMinor: number;
  paymentMethod: 'CARD' | 'BANK_TRANSFER' | 'UPI' | 'CASH';
  businessDate: string;
}): { journal: JournalEntry; deposit: DepositRecord } {
  const clearingAccount = params.paymentMethod === 'CASH' ? '1010_CASH' : '1020_PAYMENT_PROCESSOR_CLEARING';

  const journal = postJournalEntry({
    id: `jnl-dep-${params.depositId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `DEP-${params.depositId}`,
    businessDate: params.businessDate,
    sourceSystem: 'PMS_DEPOSIT',
    sourceEventId: params.depositId,
    sourceReference: `Advance deposit for reservation ${params.reservationId}`,
    effectType: 'DEPOSIT_RECEIPT',
    lines: [
      {
        accountCode: clearingAccount,
        description: `Advance payment via ${params.paymentMethod} from guest ${params.guestId}`,
        debitMinor: params.amountMinor,
        creditMinor: 0,
      },
      {
        accountCode: '2010_GUEST_DEPOSIT_LIABILITY',
        description: `Guest deposit contract liability for reservation ${params.reservationId}`,
        debitMinor: 0,
        creditMinor: params.amountMinor,
      },
    ],
  });

  const deposit: DepositRecord = {
    depositId: params.depositId,
    reservationId: params.reservationId,
    guestId: params.guestId,
    originalAmountMinor: params.amountMinor,
    remainingAmountMinor: params.amountMinor,
    status: 'HELD',
    createdAt: new Date().toISOString(),
  };

  guestDepositRecords.set(params.depositId, deposit);
  return { journal, deposit };
}

/**
 * 2. Room-Night Revenue Recognition (During Night Audit for occupied rooms).
 */
export function postRoomNightRevenue(params: {
  legalEntityId: string;
  propertyId: string;
  reservationId: string;
  roomId: string;
  businessDate: string;
  roomRateMinor: number;
  taxAmountMinor: number;
}): JournalEntry {
  const totalChargeMinor = params.roomRateMinor + params.taxAmountMinor;

  return postJournalEntry({
    id: `jnl-room-${params.reservationId}-${params.businessDate}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `NA-ROOM-${params.roomId}-${params.businessDate}`,
    businessDate: params.businessDate,
    sourceSystem: 'NIGHT_AUDIT',
    sourceEventId: `${params.reservationId}:${params.businessDate}`,
    sourceReference: `Night audit room charge Room ${params.roomId}`,
    effectType: 'ROOM_REVENUE_RECOGNITION',
    lines: [
      {
        accountCode: '1110_GUEST_RECEIVABLE',
        description: `Folio charge Room ${params.roomId}`,
        debitMinor: totalChargeMinor,
        creditMinor: 0,
        departmentCode: 'ROOMS',
      },
      {
        accountCode: '4010_ROOM_REVENUE',
        description: `Room revenue Room ${params.roomId}`,
        debitMinor: 0,
        creditMinor: params.roomRateMinor,
        departmentCode: 'ROOMS',
      },
      {
        accountCode: '2110_TAX_PAYABLE',
        description: `Hospitality occupancy tax Room ${params.roomId}`,
        debitMinor: 0,
        creditMinor: params.taxAmountMinor,
      },
    ],
  });
}

/**
 * 3. Deposit Applied to Guest Folio at Settlement.
 */
export function applyAdvanceDepositToFolio(params: {
  legalEntityId: string;
  propertyId: string;
  depositId: string;
  reservationId: string;
  amountToApplyMinor: number;
  businessDate: string;
}): { journal: JournalEntry; deposit: DepositRecord } {
  const deposit = guestDepositRecords.get(params.depositId);
  if (!deposit) throw new Error(`Deposit ${params.depositId} not found`);

  if (deposit.remainingAmountMinor < params.amountToApplyMinor) {
    throw new Error(`Cannot apply ${params.amountToApplyMinor}: deposit only has ${deposit.remainingAmountMinor} remaining`);
  }

  deposit.remainingAmountMinor -= params.amountToApplyMinor;
  if (deposit.remainingAmountMinor === 0) {
    deposit.status = 'APPLIED';
  }

  const journal = postJournalEntry({
    id: `jnl-apply-dep-${params.depositId}-${Date.now()}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `APP-DEP-${params.depositId}`,
    businessDate: params.businessDate,
    sourceSystem: 'PMS_FOLIO_SETTLEMENT',
    sourceEventId: `${params.depositId}:apply:${params.amountToApplyMinor}`,
    sourceReference: `Application of deposit to reservation ${params.reservationId}`,
    effectType: 'DEPOSIT_APPLICATION',
    lines: [
      {
        accountCode: '2010_GUEST_DEPOSIT_LIABILITY',
        description: `Reduction of deposit liability reservation ${params.reservationId}`,
        debitMinor: params.amountToApplyMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1110_GUEST_RECEIVABLE',
        description: `Settlement of guest folio receivable reservation ${params.reservationId}`,
        debitMinor: 0,
        creditMinor: params.amountToApplyMinor,
      },
    ],
  });

  return { journal, deposit };
}

/**
 * 4. Advance Deposit Refund.
 */
export function postDepositRefund(params: {
  legalEntityId: string;
  propertyId: string;
  depositId: string;
  reservationId: string;
  refundAmountMinor: number;
  businessDate: string;
}): { journal: JournalEntry; deposit: DepositRecord } {
  const deposit = guestDepositRecords.get(params.depositId);
  if (!deposit) throw new Error(`Deposit ${params.depositId} not found`);

  if (deposit.remainingAmountMinor < params.refundAmountMinor) {
    throw new Error(`Refund amount ${params.refundAmountMinor} exceeds remaining deposit ${deposit.remainingAmountMinor}`);
  }

  deposit.remainingAmountMinor -= params.refundAmountMinor;
  deposit.status = 'REFUNDED';

  const journal = postJournalEntry({
    id: `jnl-ref-dep-${params.depositId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `REF-DEP-${params.depositId}`,
    businessDate: params.businessDate,
    sourceSystem: 'PMS_DEPOSIT_REFUND',
    sourceEventId: `${params.depositId}:refund`,
    sourceReference: `Refund of deposit reservation ${params.reservationId}`,
    effectType: 'DEPOSIT_REFUND',
    lines: [
      {
        accountCode: '2010_GUEST_DEPOSIT_LIABILITY',
        description: `Extinguishment of deposit liability upon refund`,
        debitMinor: params.refundAmountMinor,
        creditMinor: 0,
      },
      {
        accountCode: '1020_PAYMENT_PROCESSOR_CLEARING',
        description: `Cash outflow processor refund to guest`,
        debitMinor: 0,
        creditMinor: params.refundAmountMinor,
      },
    ],
  });

  return { journal, deposit };
}

/**
 * 5. Non-refundable Deposit Forfeiture upon Cancellation.
 */
export function forfeitDepositOnCancellation(params: {
  legalEntityId: string;
  propertyId: string;
  depositId: string;
  reservationId: string;
  businessDate: string;
}): { journal: JournalEntry; deposit: DepositRecord } {
  const deposit = guestDepositRecords.get(params.depositId);
  if (!deposit) throw new Error(`Deposit ${params.depositId} not found`);

  const amount = deposit.remainingAmountMinor;
  deposit.remainingAmountMinor = 0;
  deposit.status = 'FORFEITED';

  const journal = postJournalEntry({
    id: `jnl-forfeit-dep-${params.depositId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `FORFEIT-DEP-${params.depositId}`,
    businessDate: params.businessDate,
    sourceSystem: 'PMS_CANCELLATION',
    sourceEventId: `${params.depositId}:cancellation_forfeit`,
    sourceReference: `Cancellation fee recognition reservation ${params.reservationId}`,
    effectType: 'CANCELLATION_FORFEITURE',
    lines: [
      {
        accountCode: '2010_GUEST_DEPOSIT_LIABILITY',
        description: `Release of deposit liability upon forfeiture`,
        debitMinor: amount,
        creditMinor: 0,
      },
      {
        accountCode: '4910_CANCELLATION_FEE_INCOME',
        description: `Recognized non-refundable cancellation fee income`,
        debitMinor: 0,
        creditMinor: amount,
      },
    ],
  });

  return { journal, deposit };
}

/**
 * 6. Restaurant POS Sale (Direct Payment via Cash/Card).
 */
export function postRestaurantPOSSale(params: {
  legalEntityId: string;
  propertyId: string;
  posOrderId: string;
  businessDate: string;
  foodRevenueMinor: number;
  beverageRevenueMinor: number;
  taxMinor: number;
  paymentMethod: 'CASH' | 'CARD';
}): JournalEntry {
  const totalAmountMinor = params.foodRevenueMinor + params.beverageRevenueMinor + params.taxMinor;
  const paymentAccount = params.paymentMethod === 'CASH' ? '1010_CASH' : '1020_PAYMENT_PROCESSOR_CLEARING';

  return postJournalEntry({
    id: `jnl-pos-${params.posOrderId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `POS-${params.posOrderId}`,
    businessDate: params.businessDate,
    sourceSystem: 'HOTEL_POS',
    sourceEventId: params.posOrderId,
    sourceReference: `POS Ticket ${params.posOrderId}`,
    effectType: 'POS_DIRECT_SALE',
    lines: [
      {
        accountCode: paymentAccount,
        description: `POS Receipt via ${params.paymentMethod}`,
        debitMinor: totalAmountMinor,
        creditMinor: 0,
      },
      {
        accountCode: '4110_FOOD_REVENUE',
        description: `Restaurant food sales`,
        debitMinor: 0,
        creditMinor: params.foodRevenueMinor,
        departmentCode: 'F_AND_B',
      },
      {
        accountCode: '4120_BEVERAGE_REVENUE',
        description: `Restaurant beverage sales`,
        debitMinor: 0,
        creditMinor: params.beverageRevenueMinor,
        departmentCode: 'F_AND_B',
      },
      {
        accountCode: '2110_TAX_PAYABLE',
        description: `Sales tax on restaurant order`,
        debitMinor: 0,
        creditMinor: params.taxMinor,
      },
    ],
  });
}

/**
 * 7. Room Service Charged to Guest Room Folio.
 * Guarantees zero double-counting: Debits GUEST_RECEIVABLE, NOT CASH.
 */
export function postRoomServiceToGuestFolio(params: {
  legalEntityId: string;
  propertyId: string;
  posOrderId: string;
  reservationId: string;
  roomId: string;
  businessDate: string;
  foodRevenueMinor: number;
  taxMinor: number;
}): JournalEntry {
  const totalChargeMinor = params.foodRevenueMinor + params.taxMinor;

  return postJournalEntry({
    id: `jnl-roomservice-${params.posOrderId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `RS-FOLIO-${params.posOrderId}`,
    businessDate: params.businessDate,
    sourceSystem: 'HOTEL_POS_ROOM_CHARGE',
    sourceEventId: `${params.posOrderId}:room_charge`,
    sourceReference: `Room service order ${params.posOrderId} charged to Room ${params.roomId}`,
    effectType: 'ROOM_SERVICE_FOLIO_CHARGE',
    lines: [
      {
        accountCode: '1110_GUEST_RECEIVABLE',
        description: `Room service charge to folio Room ${params.roomId}`,
        debitMinor: totalChargeMinor,
        creditMinor: 0,
        departmentCode: 'ROOMS',
      },
      {
        accountCode: '4110_FOOD_REVENUE',
        description: `In-room dining food revenue`,
        debitMinor: 0,
        creditMinor: params.foodRevenueMinor,
        departmentCode: 'F_AND_B',
      },
      {
        accountCode: '2110_TAX_PAYABLE',
        description: `Tax on in-room dining`,
        debitMinor: 0,
        creditMinor: params.taxMinor,
      },
    ],
  });
}

/**
 * 8. OTA Commission Accrual.
 */
export function accrueOTACommission(params: {
  legalEntityId: string;
  propertyId: string;
  reservationId: string;
  otaChannelCode: string; // e.g. BOOKING_COM, EXPEDIA
  commissionAmountMinor: number;
  businessDate: string;
}): JournalEntry {
  return postJournalEntry({
    id: `jnl-ota-comm-${params.reservationId}`,
    legalEntityId: params.legalEntityId,
    propertyId: params.propertyId,
    entryNumber: `OTA-COMM-${params.reservationId}`,
    businessDate: params.businessDate,
    sourceSystem: 'OTA_CHANNEL_MANAGER',
    sourceEventId: `${params.reservationId}:commission`,
    sourceReference: `OTA commission payable to ${params.otaChannelCode} for reservation ${params.reservationId}`,
    effectType: 'OTA_COMMISSION_ACCRUAL',
    lines: [
      {
        accountCode: '5010_OTA_COMMISSION_EXPENSE',
        description: `OTA commission expense (${params.otaChannelCode})`,
        debitMinor: params.commissionAmountMinor,
        creditMinor: 0,
        departmentCode: 'ROOMS',
      },
      {
        accountCode: '2020_ACCOUNTS_PAYABLE_OTA',
        description: `Commission payable to ${params.otaChannelCode}`,
        debitMinor: 0,
        creditMinor: params.commissionAmountMinor,
      },
    ],
  });
}
