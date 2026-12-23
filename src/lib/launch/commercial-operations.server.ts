// AI HOTEL OS — PHASE 7
// Commercial SaaS Operations, Invoicing & Financial Revenue Separation

export type SubscriptionTier = 'STARTER' | 'BUSINESS' | 'ENTERPRISE' | 'GLOBAL_CHAIN';

export interface CommercialSubscriptionRecord {
  id: string;
  organizationId: string;
  tier: SubscriptionTier;
  baseFeeMonthlyCents: number;
  perRoomFeeMonthlyCents: number;
  activePropertiesCount: number;
  totalRoomsManaged: number;
  contractedMrrCents: number;
  status: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED';
  currentBillingPeriodStart: string;
  currentBillingPeriodEnd: string;
}

export interface CommercialInvoiceRecord {
  id: string;
  organizationId: string;
  subscriptionId: string;
  invoiceNumber: string;
  amountCents: number;
  taxCents: number; // 18% GST standard on software SaaS
  totalCents: number;
  status: 'DRAFT' | 'ISSUED' | 'PAID' | 'VOID';
  issuedAt: string;
  paidAt?: string;
}

export class CommercialOperationsService {
  private static subscriptions: Map<string, CommercialSubscriptionRecord> = new Map(); // organizationId -> record
  private static invoices: Map<string, CommercialInvoiceRecord> = new Map();

  static createSubscription(params: {
    organizationId: string;
    tier: SubscriptionTier;
    totalRoomsManaged: number;
    activePropertiesCount?: number;
  }): CommercialSubscriptionRecord {
    const baseFee = params.tier === 'STARTER' ? 9900 : params.tier === 'BUSINESS' ? 24900 : 79900;
    const perRoomFee = params.tier === 'STARTER' ? 150 : params.tier === 'BUSINESS' ? 250 : 350;
    const roomCharge = params.totalRoomsManaged * perRoomFee;
    const contractedMrrCents = baseFee + roomCharge;

    const now = new Date();
    const periodStart = now.toISOString();
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();

    const sub: CommercialSubscriptionRecord = {
      id: `sub_${params.organizationId}`,
      organizationId: params.organizationId,
      tier: params.tier,
      baseFeeMonthlyCents: baseFee,
      perRoomFeeMonthlyCents: perRoomFee,
      activePropertiesCount: params.activePropertiesCount || 1,
      totalRoomsManaged: params.totalRoomsManaged,
      contractedMrrCents,
      status: 'ACTIVE',
      currentBillingPeriodStart: periodStart,
      currentBillingPeriodEnd: periodEnd,
    };

    this.subscriptions.set(params.organizationId, sub);
    return sub;
  }

  static generateInvoice(organizationId: string): CommercialInvoiceRecord {
    const sub = this.subscriptions.get(organizationId);
    if (!sub) throw new Error('Subscription not found');

    const id = `inv_saas_${Date.now()}`;
    const amountCents = sub.contractedMrrCents;
    const taxCents = Math.round((amountCents * 18.0) / 100);
    const totalCents = amountCents + taxCents;

    const inv: CommercialInvoiceRecord = {
      id,
      organizationId,
      subscriptionId: sub.id,
      invoiceNumber: `INV-SAAS-${Date.now().toString().slice(-6)}`,
      amountCents,
      taxCents,
      totalCents,
      status: 'ISSUED',
      issuedAt: new Date().toISOString(),
    };

    this.invoices.set(id, inv);
    return inv;
  }

  static recordPayment(invoiceId: string): CommercialInvoiceRecord {
    const inv = this.invoices.get(invoiceId);
    if (!inv) throw new Error('Invoice not found');
    inv.status = 'PAID';
    inv.paidAt = new Date().toISOString();
    return inv;
  }

  /**
   * Enforces strict financial separation between SaaS Subscription Revenue and Hotel Guest GMV.
   */
  static getCommercialScorecard(): {
    totalActiveCustomers: number;
    totalManagedRooms: number;
    contractedMrrCents: number;
    totalBilledReceivablesCents: number;
    hotelGuestGmvCents: number; // Stored separately, never merged into SaaS ARR
  } {
    let mrr = 0;
    let rooms = 0;
    for (const sub of this.subscriptions.values()) {
      if (sub.status === 'ACTIVE') {
        mrr += sub.contractedMrrCents;
        rooms += sub.totalRoomsManaged;
      }
    }

    let billed = 0;
    for (const inv of this.invoices.values()) {
      billed += inv.totalCents;
    }

    return {
      totalActiveCustomers: this.subscriptions.size,
      totalManagedRooms: rooms,
      contractedMrrCents: mrr,
      totalBilledReceivablesCents: billed,
      hotelGuestGmvCents: 0, // Invariant: GMV is 0 in SaaS accounting; tracked in hotel folios
    };
  }

  static getSubscription(organizationId: string): CommercialSubscriptionRecord | undefined {
    return this.subscriptions.get(organizationId);
  }

  static listInvoices(organizationId?: string): CommercialInvoiceRecord[] {
    const all = Array.from(this.invoices.values());
    if (organizationId) return all.filter((i) => i.organizationId === organizationId);
    return all;
  }

  static reset(): void {
    this.subscriptions.clear();
    this.invoices.clear();
  }
}
