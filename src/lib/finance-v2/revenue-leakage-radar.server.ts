/**
 * Phase 11 V2: Revenue Leakage & Exception Radar
 * Proactive Audit Scanning for Unposted Revenue, Stranded Deposits, Duplicate Refunds, and OTA Overcharges
 */

export type LeakageType =
  | 'UNPOSTED_ROOM_NIGHT'
  | 'UNAPPLIED_DEPOSIT'
  | 'ORPHAN_POS_CHARGE'
  | 'OTA_OVER_COMMISSION'
  | 'DUPLICATE_REFUND';

export type LeakageSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface RevenueLeakageFinding {
  id: string;
  tenantId: string;
  propertyId: string;
  leakageType: LeakageType;
  severity: LeakageSeverity;
  estimatedLossCents: number;
  entityReferenceId: string; // bookingId, orderId, refundId, etc.
  details: Record<string, any>;
  status: 'OPEN' | 'UNDER_REVIEW' | 'RECOVERED' | 'DISMISSED';
  remedyActionProposed: string;
  detectedAt: string;
  resolvedAt?: string;
}

export class RevenueLeakageRadar {
  private findings: Map<string, RevenueLeakageFinding> = new Map();

  public reset(): void {
    this.findings.clear();
  }

  /**
   * Scans operational records for revenue leakage and exception patterns.
   */
  public scanForLeakage(
    tenantId: string,
    propertyId: string,
    records: {
      inHouseReservations?: Array<{
        bookingId: string;
        roomNumber: string;
        guestName: string;
        occupiedNights: string[];
        postedNightCharges: string[];
        dailyRateCents: number;
      }>;
      checkedOutReservations?: Array<{
        bookingId: string;
        unappliedDepositCents: number;
        folioBalanceCents: number;
      }>;
      posRoomCharges?: Array<{
        orderId: string;
        targetRoomNumber: string;
        amountCents: number;
        linkedFolioId?: string;
      }>;
      otaSettlements?: Array<{
        settlementId: string;
        otaName: string;
        grossRevenueCents: number;
        commissionDeductedCents: number;
        contractedCommissionBps: number; // e.g. 1500 = 15.00%
      }>;
      refundTransactions?: Array<{
        refundId: string;
        cardToken: string;
        amountCents: number;
        timestamp: string;
      }>;
    }
  ): RevenueLeakageFinding[] {
    const newFindings: RevenueLeakageFinding[] = [];

    // 1. Unposted Room Night Scan
    if (records.inHouseReservations) {
      for (const res of records.inHouseReservations) {
        const missingDates = res.occupiedNights.filter(d => !res.postedNightCharges.includes(d));
        if (missingDates.length > 0) {
          const loss = missingDates.length * res.dailyRateCents;
          const findingId = `leak_unposted_${res.bookingId}_${Date.now()}`;
          const finding: RevenueLeakageFinding = {
            id: findingId,
            tenantId,
            propertyId,
            leakageType: 'UNPOSTED_ROOM_NIGHT',
            severity: loss > 50000 ? 'HIGH' : 'MEDIUM',
            estimatedLossCents: loss,
            entityReferenceId: res.bookingId,
            details: {
              roomNumber: res.roomNumber,
              missingDates,
              dailyRateCents: res.dailyRateCents
            },
            status: 'OPEN',
            remedyActionProposed: `Post missing room night charges (${missingDates.join(', ')}) totaling $${(loss / 100).toFixed(2)} to folio ${res.bookingId}.`,
            detectedAt: new Date().toISOString()
          };
          this.findings.set(findingId, finding);
          newFindings.push(finding);
        }
      }
    }

    // 2. Unapplied Deposit Scan
    if (records.checkedOutReservations) {
      for (const res of records.checkedOutReservations) {
        if (res.unappliedDepositCents > 0) {
          const findingId = `leak_deposit_${res.bookingId}_${Date.now()}`;
          const finding: RevenueLeakageFinding = {
            id: findingId,
            tenantId,
            propertyId,
            leakageType: 'UNAPPLIED_DEPOSIT',
            severity: 'HIGH',
            estimatedLossCents: res.unappliedDepositCents,
            entityReferenceId: res.bookingId,
            details: {
              unappliedDepositCents: res.unappliedDepositCents,
              folioBalanceCents: res.folioBalanceCents
            },
            status: 'OPEN',
            remedyActionProposed: `Liquidate unapplied deposit of $${(res.unappliedDepositCents / 100).toFixed(2)} against folio balance or refund surplus to guest.`,
            detectedAt: new Date().toISOString()
          };
          this.findings.set(findingId, finding);
          newFindings.push(finding);
        }
      }
    }

    // 3. Orphan POS Charge Scan
    if (records.posRoomCharges) {
      for (const pos of records.posRoomCharges) {
        if (!pos.linkedFolioId) {
          const findingId = `leak_pos_${pos.orderId}_${Date.now()}`;
          const finding: RevenueLeakageFinding = {
            id: findingId,
            tenantId,
            propertyId,
            leakageType: 'ORPHAN_POS_CHARGE',
            severity: 'MEDIUM',
            estimatedLossCents: pos.amountCents,
            entityReferenceId: pos.orderId,
            details: {
              targetRoomNumber: pos.targetRoomNumber,
              amountCents: pos.amountCents
            },
            status: 'OPEN',
            remedyActionProposed: `Manually attach orphan order ${pos.orderId} ($${(pos.amountCents / 100).toFixed(2)}) to active folio for room ${pos.targetRoomNumber} or transfer to City Ledger.`,
            detectedAt: new Date().toISOString()
          };
          this.findings.set(findingId, finding);
          newFindings.push(finding);
        }
      }
    }

    // 4. OTA Over-Commission Scan
    if (records.otaSettlements) {
      for (const ota of records.otaSettlements) {
        const allowedCommissionCents = Math.round((ota.grossRevenueCents * ota.contractedCommissionBps) / 10000);
        if (ota.commissionDeductedCents > allowedCommissionCents) {
          const excessCents = ota.commissionDeductedCents - allowedCommissionCents;
          const findingId = `leak_ota_${ota.settlementId}_${Date.now()}`;
          const finding: RevenueLeakageFinding = {
            id: findingId,
            tenantId,
            propertyId,
            leakageType: 'OTA_OVER_COMMISSION',
            severity: excessCents > 20000 ? 'HIGH' : 'MEDIUM',
            estimatedLossCents: excessCents,
            entityReferenceId: ota.settlementId,
            details: {
              otaName: ota.otaName,
              grossRevenueCents: ota.grossRevenueCents,
              commissionDeductedCents: ota.commissionDeductedCents,
              allowedCommissionCents,
              contractedCommissionBps: ota.contractedCommissionBps
            },
            status: 'OPEN',
            remedyActionProposed: `File commission dispute with ${ota.otaName} for overcharged commission of $${(excessCents / 100).toFixed(2)}.`,
            detectedAt: new Date().toISOString()
          };
          this.findings.set(findingId, finding);
          newFindings.push(finding);
        }
      }
    }

    // 5. Duplicate Refund Scan
    if (records.refundTransactions) {
      const refunds = records.refundTransactions;
      for (let i = 0; i < refunds.length; i++) {
        for (let j = i + 1; j < refunds.length; j++) {
          const r1 = refunds[i];
          const r2 = refunds[j];
          if (r1.cardToken === r2.cardToken && r1.amountCents === r2.amountCents) {
            const timeDiffMs = Math.abs(new Date(r1.timestamp).getTime() - new Date(r2.timestamp).getTime());
            // Within 48 hours (48 * 3600 * 1000 = 172,800,000 ms)
            if (timeDiffMs <= 172800000) {
              const findingId = `leak_dupref_${r2.refundId}_${Date.now()}`;
              const finding: RevenueLeakageFinding = {
                id: findingId,
                tenantId,
                propertyId,
                leakageType: 'DUPLICATE_REFUND',
                severity: 'CRITICAL',
                estimatedLossCents: r2.amountCents,
                entityReferenceId: r2.refundId,
                details: {
                  primaryRefundId: r1.refundId,
                  duplicateRefundId: r2.refundId,
                  cardToken: r1.cardToken,
                  amountCents: r1.amountCents,
                  timeDifferenceHours: Math.round(timeDiffMs / (3600 * 1000))
                },
                status: 'OPEN',
                remedyActionProposed: `Halt duplicate refund payout ${r2.refundId} ($${(r2.amountCents / 100).toFixed(2)}) matching refund ${r1.refundId} processed within 48h.`,
                detectedAt: new Date().toISOString()
              };
              this.findings.set(findingId, finding);
              newFindings.push(finding);
            }
          }
        }
      }
    }

    return newFindings;
  }

  public getFindings(tenantId: string, propertyId: string, status?: RevenueLeakageFinding['status']): RevenueLeakageFinding[] {
    return Array.from(this.findings.values()).filter(f => {
      if (f.tenantId !== tenantId || f.propertyId !== propertyId) return false;
      if (status && f.status !== status) return false;
      return true;
    });
  }

  public resolveFinding(findingId: string, resolutionAction: 'RECOVERED' | 'DISMISSED'): RevenueLeakageFinding {
    const finding = this.findings.get(findingId);
    if (!finding) throw new Error(`Leakage finding not found: ${findingId}`);

    finding.status = resolutionAction;
    finding.resolvedAt = new Date().toISOString();
    return finding;
  }
}

export const revenueLeakageRadar = new RevenueLeakageRadar();
