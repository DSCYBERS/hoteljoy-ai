/**
 * Phase 18: Marketplace Commerce & Revenue Share Settlement Subledger
 * Manages tiered app pricing, 80/20 revenue splits, and collection-gated developer disbursements.
 */

export interface MarketplaceAppSubscription {
  id: string;
  installationId: string;
  appId: string;
  tenantId: string;
  planType: 'FREE' | 'MONTHLY_FLAT' | 'PER_ROOM' | 'USAGE_BASED';
  amountMinor: number;
  currency: string;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED';
  createdAt: string;
}

export interface DeveloperSettlementRecord {
  id: string;
  publisherId: string;
  appId: string;
  grossCollectedMinor: number;
  platformCommissionMinor: number;
  developerPayableMinor: number;
  status:
    | 'ACCRUED_PENDING_COLLECTION'
    | 'ELIGIBLE_FOR_SETTLEMENT'
    | 'DISBURSEMENT_QUEUED'
    | 'PAID_VERIFIED'
    | 'CHARGEBACK_ADJUSTED';
  payoutApprovedBy?: string;
  payoutApprovedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export class MarketplaceCommerceEngine {
  private subscriptions = new Map<string, MarketplaceAppSubscription>();
  private settlements = new Map<string, DeveloperSettlementRecord>();

  public createSubscription(params: {
    id: string;
    installationId: string;
    appId: string;
    tenantId: string;
    planType: 'FREE' | 'MONTHLY_FLAT' | 'PER_ROOM' | 'USAGE_BASED';
    roomCount?: number;
    baseRateMinor?: number;
  }): MarketplaceAppSubscription {
    let amountMinor = 0;
    if (params.planType === 'MONTHLY_FLAT') {
      amountMinor = params.baseRateMinor ?? 5000; // $50/mo flat default
    } else if (params.planType === 'PER_ROOM') {
      const rooms = params.roomCount ?? 50;
      const rate = params.baseRateMinor ?? 150; // $1.50 per room/mo default
      amountMinor = rooms * rate;
    }

    const sub: MarketplaceAppSubscription = {
      id: params.id,
      installationId: params.installationId,
      appId: params.appId,
      tenantId: params.tenantId,
      planType: params.planType,
      amountMinor,
      currency: 'USD',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    this.subscriptions.set(sub.id, sub);
    return sub;
  }

  public recordSettlementAccrual(params: {
    id: string;
    publisherId: string;
    appId: string;
    grossChargeMinor: number;
    isCashCollected: boolean;
    customCommissionPct?: number; // default 20%
  }): DeveloperSettlementRecord {
    const commissionPct = params.customCommissionPct ?? 20.0;
    const platformCommissionMinor = Math.round(params.grossChargeMinor * (commissionPct / 100));
    const developerPayableMinor = params.grossChargeMinor - platformCommissionMinor;

    const now = new Date().toISOString();
    const settlement: DeveloperSettlementRecord = {
      id: params.id,
      publisherId: params.publisherId,
      appId: params.appId,
      grossCollectedMinor: params.isCashCollected ? params.grossChargeMinor : 0,
      platformCommissionMinor,
      developerPayableMinor,
      status: params.isCashCollected ? 'ELIGIBLE_FOR_SETTLEMENT' : 'ACCRUED_PENDING_COLLECTION',
      createdAt: now,
      updatedAt: now,
    };

    this.settlements.set(settlement.id, settlement);
    return settlement;
  }

  public approveDisbursement(settlementId: string, financeDirectorId: string): DeveloperSettlementRecord {
    const settlement = this.settlements.get(settlementId);
    if (!settlement) throw new Error(`Settlement ${settlementId} not found`);

    if (settlement.status !== 'ELIGIBLE_FOR_SETTLEMENT') {
      throw new Error(`Disbursement Blocked: Settlement status is ${settlement.status}. Cash collection must be verified prior to payout.`);
    }

    settlement.status = 'DISBURSEMENT_QUEUED';
    settlement.payoutApprovedBy = financeDirectorId;
    settlement.payoutApprovedAt = new Date().toISOString();
    settlement.updatedAt = settlement.payoutApprovedAt;
    return settlement;
  }

  public processRefundClawback(settlementId: string): DeveloperSettlementRecord {
    const settlement = this.settlements.get(settlementId);
    if (!settlement) throw new Error(`Settlement ${settlementId} not found`);

    settlement.status = 'CHARGEBACK_ADJUSTED';
    settlement.developerPayableMinor = 0;
    settlement.updatedAt = new Date().toISOString();
    return settlement;
  }

  public getSettlement(id: string): DeveloperSettlementRecord | undefined {
    return this.settlements.get(id);
  }

  public listStatementsForPublisher(publisherId: string): DeveloperSettlementRecord[] {
    return Array.from(this.settlements.values()).filter(s => s.publisherId === publisherId);
  }

  public clear(): void {
    this.subscriptions.clear();
    this.settlements.clear();
  }
}

export const marketplaceCommerceEngine = new MarketplaceCommerceEngine();
