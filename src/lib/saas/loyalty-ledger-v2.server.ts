// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Loyalty 2.0 Financial Ledger & Inter-Property Settlement Engine
// All monetary values in integer minor units (cents / paise)

import { LoyaltyEngine, type LoyaltyMember, type LoyaltyLedgerEntry } from './loyalty-engine.server';

export interface InterPropertySettlementRecord {
  id: string;
  organizationId: string;
  programId: string;
  earningPropertyId: string;
  redemptionPropertyId: string;
  memberId: string;
  pointsRedeemed: number;
  settlementAmountCents: number;
  currency: string;
  status: 'PENDING' | 'SETTLED' | 'DISPUTED';
  createdAt: string;
}

export class LoyaltyLedgerV2Service {
  private static settlements: Map<string, InterPropertySettlementRecord> = new Map();

  /**
   * Redeems points across different properties and records inter-property debt/receivable.
   */
  static redeemCrossPropertyPoints(params: {
    guestId: string;
    pointsToRedeem: number;
    earningPropertyId: string;
    redemptionPropertyId: string;
    organizationId: string;
    reservationId: string;
    centsPerPoint?: number;
  }): { success: boolean; newBalance: number; discountCents: number; settlement?: InterPropertySettlementRecord } {
    // 1. Execute atomic ledger redemption
    const redemption = LoyaltyEngine.redeemPoints({
      guestId: params.guestId,
      pointsToRedeem: params.pointsToRedeem,
      referenceId: params.reservationId,
    });

    let settlement: InterPropertySettlementRecord | undefined;

    // 2. If earning property differs from redemption property, record inter-property settlement
    if (params.earningPropertyId !== params.redemptionPropertyId) {
      const rate = params.centsPerPoint ?? 5; // default 5 cents / point
      const settlementAmount = params.pointsToRedeem * rate;
      const id = `stl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      settlement = {
        id,
        organizationId: params.organizationId,
        programId: `prog_${params.organizationId}`,
        earningPropertyId: params.earningPropertyId,
        redemptionPropertyId: params.redemptionPropertyId,
        memberId: params.guestId,
        pointsRedeemed: params.pointsToRedeem,
        settlementAmountCents: settlementAmount,
        currency: 'USD',
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      this.settlements.set(id, settlement);
    }

    return {
      success: true,
      newBalance: redemption.newBalance,
      discountCents: redemption.discountCents,
      settlement,
    };
  }

  static reconcileInterPropertySettlements(organizationId: string): {
    totalPendingSettlementsCount: number;
    totalSettlementObligationCents: number;
    settlements: InterPropertySettlementRecord[];
  } {
    const relevant = Array.from(this.settlements.values()).filter(
      (s) => s.organizationId === organizationId && s.status === 'PENDING'
    );
    const totalObligation = relevant.reduce((sum, s) => sum + s.settlementAmountCents, 0);

    return {
      totalPendingSettlementsCount: relevant.length,
      totalSettlementObligationCents: totalObligation,
      settlements: relevant,
    };
  }

  static markSettlementPaid(settlementId: string): boolean {
    const s = this.settlements.get(settlementId);
    if (!s) return false;
    s.status = 'SETTLED';
    return true;
  }

  static reset(): void {
    this.settlements.clear();
  }
}
