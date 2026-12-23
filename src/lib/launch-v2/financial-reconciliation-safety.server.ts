// AI HOTEL OS — PHASE 7 V2
// Financial Reconciliation Safety: Segregation of Historical vs In-House Stays & Exact Cents Arithmetic

export interface HistoricalFolioArchive {
  id: string;
  propertyId: string;
  reservationId: string;
  guestName: string;
  checkoutDate: string;
  totalHistoricalAmountCents: number;
  paidAmountCents: number;
  isHistoricalArchive: true; // Strictly read-only
  ledgerPostingsCount: 0; // Invariant: no new ledger postings permitted
  archivedAt: string;
}

export interface InHouseOpeningBalance {
  id: string;
  propertyId: string;
  reservationId: string;
  guestName: string;
  roomNumber: string;
  checkInDate: string;
  expectedCheckOutDate: string;
  legacyOpeningBalanceCents: number;
  importedFolioBalanceCents: number;
  isReconciled: boolean;
  varianceCents: number;
  isOpeningBalance: true;
  migratedAt: string;
}

export interface FinancialTrialBalanceReconciliation {
  propertyId: string;
  legacyTotalReceivablesCents: number;
  importedOpeningBalancesTotalCents: number;
  historicalArchivedTotalCents: number;
  varianceCents: number;
  isBalanced: boolean;
  reconciledAt: string;
}

export class FinancialReconciliationSafetyService {
  private static historicalArchives: Map<string, HistoricalFolioArchive> = new Map();
  private static openingBalances: Map<string, InHouseOpeningBalance> = new Map();

  public static reset(): void {
    this.historicalArchives.clear();
    this.openingBalances.clear();
  }

  /**
   * Archives historical guest stay records.
   * Guarantees zero ledger debit/credit postings.
   */
  public static archiveHistoricalStay(params: {
    propertyId: string;
    reservationId: string;
    guestName: string;
    checkoutDate: string;
    totalAmountCents: number;
    paidAmountCents: number;
  }): HistoricalFolioArchive {
    const archiveId = `hist_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const record: HistoricalFolioArchive = {
      id: archiveId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      guestName: params.guestName,
      checkoutDate: params.checkoutDate,
      totalHistoricalAmountCents: params.totalAmountCents,
      paidAmountCents: params.paidAmountCents,
      isHistoricalArchive: true,
      ledgerPostingsCount: 0,
      archivedAt: new Date().toISOString(),
    };

    this.historicalArchives.set(archiveId, record);
    return record;
  }

  /**
   * Import opening balance for an active in-house guest staying through cutover.
   */
  public static importOpeningBalance(params: {
    propertyId: string;
    reservationId: string;
    guestName: string;
    roomNumber: string;
    checkInDate: string;
    expectedCheckOutDate: string;
    legacyOpeningBalanceCents: number;
  }): InHouseOpeningBalance {
    const id = `opb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    // Exact cents assignment
    const importedFolioBalanceCents = Math.round(params.legacyOpeningBalanceCents);
    const varianceCents = importedFolioBalanceCents - params.legacyOpeningBalanceCents;

    const record: InHouseOpeningBalance = {
      id,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      guestName: params.guestName,
      roomNumber: params.roomNumber,
      checkInDate: params.checkInDate,
      expectedCheckOutDate: params.expectedCheckOutDate,
      legacyOpeningBalanceCents: params.legacyOpeningBalanceCents,
      importedFolioBalanceCents,
      isReconciled: varianceCents === 0,
      varianceCents,
      isOpeningBalance: true,
      migratedAt: new Date().toISOString(),
    };

    this.openingBalances.set(id, record);
    return record;
  }

  /**
   * Run trial balance audit comparing legacy trial balance with imported opening balances
   */
  public static auditTrialBalance(params: {
    propertyId: string;
    legacyTotalReceivablesCents: number;
  }): FinancialTrialBalanceReconciliation {
    const propertyBalances = Array.from(this.openingBalances.values()).filter(
      (b) => b.propertyId === params.propertyId
    );
    const propertyHist = Array.from(this.historicalArchives.values()).filter(
      (h) => h.propertyId === params.propertyId
    );

    const importedOpeningBalancesTotalCents = propertyBalances.reduce(
      (sum, b) => sum + b.importedFolioBalanceCents,
      0
    );
    const historicalArchivedTotalCents = propertyHist.reduce(
      (sum, h) => sum + h.totalHistoricalAmountCents,
      0
    );

    const varianceCents = importedOpeningBalancesTotalCents - params.legacyTotalReceivablesCents;
    const isBalanced = varianceCents === 0;

    return {
      propertyId: params.propertyId,
      legacyTotalReceivablesCents: params.legacyTotalReceivablesCents,
      importedOpeningBalancesTotalCents,
      historicalArchivedTotalCents,
      varianceCents,
      isBalanced,
      reconciledAt: new Date().toISOString(),
    };
  }

  /**
   * Block illegal attempts to post new charges against historical archive folios
   */
  public static postChargeToFolio(folioId: string, amountCents: number): void {
    if (this.historicalArchives.has(folioId)) {
      throw new Error(
        'Financial Safety Invariant Violation: Cannot post charges to historical archive folios.'
      );
    }
  }

  public static getHistoricalArchives(propertyId: string): HistoricalFolioArchive[] {
    return Array.from(this.historicalArchives.values()).filter((h) => h.propertyId === propertyId);
  }

  public static getOpeningBalances(propertyId: string): InHouseOpeningBalance[] {
    return Array.from(this.openingBalances.values()).filter((b) => b.propertyId === propertyId);
  }
}
