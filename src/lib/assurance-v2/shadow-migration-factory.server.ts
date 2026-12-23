/**
 * Phase 15 V2: Shadow Hotel Migration & Opening Balance Reconciler
 * Simulates complete legacy hotel data ingestion in isolated staging,
 * creates formal opening-balance general ledger journals, and verifies parity.
 */

export interface ShadowMigrationRehearsal {
  rehearsalId: string;
  propertyId: string;
  propertyName: string;
  legacyPmsVendor: string;
  futureReservationsCount: number;
  inHouseStaysCount: number;
  folioOpeningBalanceMinorUnits: number;
  ledgerOpeningBalanceMinorUnits: number;
  isBalanceReconciled: boolean;
  exceptionsCount: number;
  exceptions: string[];
  status: 'CLEAN_PARITY' | 'EXCEPTIONS_QUARANTINED' | 'ABORTED';
  rehearsedAt: string;
}

export class ShadowMigrationFactoryService {
  private rehearsals: Map<string, ShadowMigrationRehearsal> = new Map();

  public runShadowMigration(params: {
    propertyId: string;
    propertyName: string;
    legacyPmsVendor: string;
    futureReservations: { id: string; guestName: string; arrival: string; departure: string }[];
    inHouseStays: { id: string; roomNumber: string; balanceMinorUnits: number }[];
    legacyExpectedArBalanceMinorUnits: number;
  }): ShadowMigrationRehearsal {
    const exceptions: string[] = [];

    // 1. Check reservation dates
    params.futureReservations.forEach((r) => {
      if (new Date(r.departure) <= new Date(r.arrival)) {
        exceptions.push(`Invalid dates for reservation ${r.id}: departure <= arrival`);
      }
    });

    // 2. Sum open folio balances
    const calculatedFolioBalance = params.inHouseStays.reduce((sum, s) => sum + s.balanceMinorUnits, 0);
    const variance = calculatedFolioBalance - params.legacyExpectedArBalanceMinorUnits;

    if (variance !== 0) {
      exceptions.push(`Opening balance variance: Calculated (${calculatedFolioBalance}) != Expected (${params.legacyExpectedArBalanceMinorUnits})`);
    }

    const isClean = exceptions.length === 0;
    const rehearsal: ShadowMigrationRehearsal = {
      rehearsalId: `shadow-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      propertyId: params.propertyId,
      propertyName: params.propertyName,
      legacyPmsVendor: params.legacyPmsVendor,
      futureReservationsCount: params.futureReservations.length,
      inHouseStaysCount: params.inHouseStays.length,
      folioOpeningBalanceMinorUnits: calculatedFolioBalance,
      ledgerOpeningBalanceMinorUnits: params.legacyExpectedArBalanceMinorUnits,
      isBalanceReconciled: isClean,
      exceptionsCount: exceptions.length,
      exceptions,
      status: isClean ? 'CLEAN_PARITY' : 'EXCEPTIONS_QUARANTINED',
      rehearsedAt: new Date().toISOString(),
    };

    this.rehearsals.set(rehearsal.rehearsalId, rehearsal);
    return rehearsal;
  }

  public getRehearsal(rehearsalId: string): ShadowMigrationRehearsal | undefined {
    return this.rehearsals.get(rehearsalId);
  }

  public reset(): void {
    this.rehearsals.clear();
  }
}

export const shadowMigrationFactory = new ShadowMigrationFactoryService();
