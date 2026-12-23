// Channel Financial Reconciliation Engine — Phase 2.3
// Segregates Hotel-Collect vs OTA-Collect models, tracks commissions, tax liabilities, and payout disputes.

export type PaymentModel = "HOTEL_COLLECT" | "OTA_COLLECT";

export interface ChannelFinancialRecord {
  reservationId: string;
  externalBookingId: string;
  channelName: string;
  paymentModel: PaymentModel;
  grossBookingAmount: number;
  commissionRatePct: number;
  estimatedCommission: number;
  actualCommissionInvoiced: number;
  tcsTdsDeducted: number; // Tax Collected at Source / TDS withheld by OTA in India (e.g. 1%)
  gstLiability: number;
  netReceivableFromOta: number;
  netPayableToOta: number;
  settlementStatus: "UNSETTLED" | "SETTLED" | "DISPUTED";
  payoutReference?: string | null;
  disputeReason?: string | null;
}

export interface SettlementBatchSummary {
  channelName: string;
  totalBookings: number;
  totalGrossAmount: number;
  totalCommissionPaid: number;
  totalTcsWithheld: number;
  totalNetPayout: number;
  disputedCount: number;
  disputedAmount: number;
}

/**
 * Calculates accurate financial liabilities based on the channel payment model.
 */
export function calculateBookingFinancials(
  grossAmount: number,
  commissionPct: number,
  paymentModel: PaymentModel,
  gstRatePct = 12,
  tcsRatePct = 1
): ChannelFinancialRecord {
  const estimatedCommission = Math.round(grossAmount * (commissionPct / 100));
  const gstLiability = Math.round(grossAmount * (gstRatePct / (100 + gstRatePct)));
  const tcsTdsDeducted = Math.round(grossAmount * (tcsRatePct / 100));

  let netReceivable = 0;
  let netPayable = 0;

  if (paymentModel === "OTA_COLLECT") {
    // OTA collected the money from guest; OTA pays hotel: Gross - Commission - TCS
    netReceivable = Math.max(0, grossAmount - estimatedCommission - tcsTdsDeducted);
    netPayable = 0;
  } else {
    // HOTEL_COLLECT: Hotel collected entire money at front desk; Hotel owes OTA commission
    netReceivable = 0;
    netPayable = estimatedCommission;
  }

  return {
    reservationId: "",
    externalBookingId: "",
    channelName: "",
    paymentModel,
    grossBookingAmount: grossAmount,
    commissionRatePct: commissionPct,
    estimatedCommission,
    actualCommissionInvoiced: estimatedCommission,
    tcsTdsDeducted,
    gstLiability,
    netReceivableFromOta: netReceivable,
    netPayableToOta: netPayable,
    settlementStatus: "UNSETTLED",
  };
}

/**
 * Reconciles an external OTA settlement statement against internal booking records.
 */
export function reconcileSettlementBatch(
  records: ChannelFinancialRecord[],
  reportedPayoutAmount: number
): {
  isBalanced: boolean;
  expectedNetPayout: number;
  reportedPayout: number;
  difference: number;
  summary: SettlementBatchSummary;
} {
  const summary: SettlementBatchSummary = {
    channelName: records[0]?.channelName ?? "OTA",
    totalBookings: records.length,
    totalGrossAmount: records.reduce((s, r) => s + r.grossBookingAmount, 0),
    totalCommissionPaid: records.reduce((s, r) => s + r.actualCommissionInvoiced, 0),
    totalTcsWithheld: records.reduce((s, r) => s + r.tcsTdsDeducted, 0),
    totalNetPayout: records.reduce((s, r) => s + r.netReceivableFromOta, 0),
    disputedCount: records.filter((r) => r.settlementStatus === "DISPUTED").length,
    disputedAmount: records
      .filter((r) => r.settlementStatus === "DISPUTED")
      .reduce((s, r) => s + r.netReceivableFromOta, 0),
  };

  const difference = reportedPayoutAmount - summary.totalNetPayout;
  const isBalanced = Math.abs(difference) <= 5; // Within rounding tolerance

  return {
    isBalanced,
    expectedNetPayout: summary.totalNetPayout,
    reportedPayout: reportedPayoutAmount,
    difference,
    summary,
  };
}
