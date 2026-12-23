// AI HOTEL OS — PHASE 8
// Marketplace Billing & Partner Settlement Reconciliation Engine

export interface AppSubscriptionRecord {
  id: string;
  organizationId: string;
  appId: string;
  monthlyFeeCents: number;
  status: 'ACTIVE' | 'CANCELLED';
  currentPeriodStart: string;
  currentPeriodEnd: string;
}

export interface PartnerSettlementStatement {
  id: string;
  developerOrgId: string;
  grossRevenueCents: number;
  platformFeeCents: number; // 20%
  developerPayoutCents: number; // 80%
  settlementCurrency: string;
  settledAt: string;
}

export class MarketplaceBillingService {
  private static subscriptions: Map<string, AppSubscriptionRecord> = new Map();
  private static settlements: PartnerSettlementStatement[] = [];

  public static reset(): void {
    this.subscriptions.clear();
    this.settlements = [];
  }

  /**
   * Creates an app subscription for a hotel organization
   */
  public static createSubscription(params: {
    organizationId: string;
    appId: string;
    monthlyFeeCents: number;
  }): AppSubscriptionRecord {
    const id = `sub_app_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const sub: AppSubscriptionRecord = {
      id,
      organizationId: params.organizationId,
      appId: params.appId,
      monthlyFeeCents: params.monthlyFeeCents,
      status: 'ACTIVE',
      currentPeriodStart: new Date().toISOString(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };

    this.subscriptions.set(id, sub);
    return sub;
  }

  /**
   * Generates partner settlement statement with 80/20 revenue share
   */
  public static generateSettlement(params: {
    developerOrgId: string;
    grossRevenueCents: number;
    currency?: string;
  }): PartnerSettlementStatement {
    const platformFeeCents = Math.round(params.grossRevenueCents * 0.20);
    const developerPayoutCents = params.grossRevenueCents - platformFeeCents;

    const statement: PartnerSettlementStatement = {
      id: `stl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      developerOrgId: params.developerOrgId,
      grossRevenueCents: params.grossRevenueCents,
      platformFeeCents,
      developerPayoutCents,
      settlementCurrency: params.currency || 'USD',
      settledAt: new Date().toISOString(),
    };

    this.settlements.push(statement);
    return statement;
  }

  public static getSubscriptions(organizationId: string): AppSubscriptionRecord[] {
    return Array.from(this.subscriptions.values()).filter((s) => s.organizationId === organizationId);
  }

  public static getSettlements(developerOrgId: string): PartnerSettlementStatement[] {
    return this.settlements.filter((s) => s.developerOrgId === developerOrgId);
  }
}
