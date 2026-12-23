// AI HOTEL OS — PHASE 8 V4
// Multi-Ledger Commercial Engine: 5 Segregated Ledgers & Partner Settlements

import crypto from 'node:crypto';

export type FinancialLedgerType =
  | 'HOTEL_GUEST_REVENUE'
  | 'HOTEL_BOOKING_REVENUE'
  | 'PLATFORM_SAAS_REVENUE'
  | 'MARKETPLACE_APP_REVENUE'
  | 'PARTNER_SETTLEMENT';

export interface LedgerEntry {
  id: string;
  ledgerType: FinancialLedgerType;
  organizationId: string;
  developerOrgId?: string;
  amountCents: number;
  currency: string;
  referenceId: string;
  idempotencyKey?: string;
  recordedAt: string;
}

export interface PartnerSettlementStatement {
  id: string;
  developerOrgId: string;
  appId?: string;
  grossRevenueCents: number;
  platformCommissionCents: number;
  partnerPayoutCents: number;
  currency: string;
  periodStart?: string;
  periodEnd?: string;
  settledAt: string;
}

export class MultiLedgerBillingService {
  private static ledgers: Map<FinancialLedgerType, LedgerEntry[]> = new Map();
  private static processedIdempotencyKeys: Set<string> = new Set();
  private static settlementStatements: PartnerSettlementStatement[] = [];

  public static reset(): void {
    this.ledgers.clear();
    this.ledgers.set('HOTEL_GUEST_REVENUE', []);
    this.ledgers.set('HOTEL_BOOKING_REVENUE', []);
    this.ledgers.set('PLATFORM_SAAS_REVENUE', []);
    this.ledgers.set('MARKETPLACE_APP_REVENUE', []);
    this.ledgers.set('PARTNER_SETTLEMENT', []);
    this.processedIdempotencyKeys.clear();
    this.settlementStatements = [];
  }

  public static postTransaction(params: {
    ledgerType: FinancialLedgerType;
    organizationId: string;
    developerOrgId?: string;
    amountCents: number;
    currency?: string;
    referenceId: string;
    idempotencyKey?: string;
  }): { entry: LedgerEntry; isDuplicate: boolean } {
    if (params.idempotencyKey) {
      if (this.processedIdempotencyKeys.has(params.idempotencyKey)) {
        // Return existing without reposting
        const existing = (this.ledgers.get(params.ledgerType) || []).find(e => e.idempotencyKey === params.idempotencyKey);
        if (existing) {
          return { entry: existing, isDuplicate: true };
        }
      }
      this.processedIdempotencyKeys.add(params.idempotencyKey);
    }

    if (!this.ledgers.has(params.ledgerType)) {
      this.ledgers.set(params.ledgerType, []);
    }

    const entry: LedgerEntry = {
      id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ledgerType: params.ledgerType,
      organizationId: params.organizationId,
      developerOrgId: params.developerOrgId,
      amountCents: Math.round(params.amountCents),
      currency: params.currency || 'USD',
      referenceId: params.referenceId,
      idempotencyKey: params.idempotencyKey,
      recordedAt: new Date().toISOString(),
    };

    this.ledgers.get(params.ledgerType)!.push(entry);
    return { entry, isDuplicate: false };
  }

  /**
   * Generates partner settlement statement (80/20 revenue share)
   */
  public static generatePartnerSettlement(params: {
    developerOrgId: string;
    appId?: string;
    grossAppRevenueCents: number;
    currency?: string;
    periodStart?: string;
    periodEnd?: string;
  }): PartnerSettlementStatement {
    const platformCommissionCents = Math.round(params.grossAppRevenueCents * 0.20);
    const partnerPayoutCents = params.grossAppRevenueCents - platformCommissionCents;

    // Record into PARTNER_SETTLEMENT ledger
    this.postTransaction({
      ledgerType: 'PARTNER_SETTLEMENT',
      organizationId: 'platform_operator',
      developerOrgId: params.developerOrgId,
      amountCents: partnerPayoutCents,
      currency: params.currency || 'EUR',
      referenceId: `settle_${params.developerOrgId}_${Date.now()}`,
    });

    const stmt: PartnerSettlementStatement = {
      id: `settlestmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      developerOrgId: params.developerOrgId,
      appId: params.appId,
      grossRevenueCents: params.grossAppRevenueCents,
      platformCommissionCents,
      partnerPayoutCents,
      currency: params.currency || 'EUR',
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      settledAt: new Date().toISOString(),
    };

    this.settlementStatements.push(stmt);
    return stmt;
  }

  public static getLedger(ledgerType: FinancialLedgerType): LedgerEntry[] {
    return this.ledgers.get(ledgerType) || [];
  }

  public static getBalance(ledgerType: FinancialLedgerType, organizationId?: string): number {
    const entries = this.getLedger(ledgerType);
    const filtered = organizationId ? entries.filter(e => e.organizationId === organizationId) : entries;
    return filtered.reduce((sum, e) => sum + e.amountCents, 0);
  }

  public static listSettlements(): PartnerSettlementStatement[] {
    return [...this.settlementStatements];
  }

  /**
   * Payment provider webhook signature validation
   */
  public static verifyPaymentCallbackSignature(params: {
    rawPayload: string;
    signatureHeader: string;
    signingSecret: string;
  }): boolean {
    const computed = crypto.createHmac('sha256', params.signingSecret).update(params.rawPayload).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(params.signatureHeader));
  }
}

export const multiLedgerBilling = MultiLedgerBillingService;
