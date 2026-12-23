// AI HOTEL OS - PHASE 5
// Subscription Billing & Tenant Entitlements Engine
// Manages tiered plans, property quotas, usage limits, and grace period controls

export type SaasPlanTier = 'STARTER' | 'GROWTH' | 'ENTERPRISE';

export interface PlanLimits {
  tier: SaasPlanTier;
  name: string;
  maxProperties: number;
  monthlyDirectBookingsLimit: number;
  allowWhiteLabelDomains: boolean;
  allowLoyaltyProgram: boolean;
  allowCorporatePortals: boolean;
  allowWebhooks: boolean;
  pricePerMonthMinor: number; // minor units
}

export const PLAN_CONFIGS: Record<SaasPlanTier, PlanLimits> = {
  STARTER: {
    tier: 'STARTER',
    name: 'Starter Property',
    maxProperties: 2,
    monthlyDirectBookingsLimit: 200,
    allowWhiteLabelDomains: false,
    allowLoyaltyProgram: false,
    allowCorporatePortals: false,
    allowWebhooks: false,
    pricePerMonthMinor: 4900, // $49.00
  },
  GROWTH: {
    tier: 'GROWTH',
    name: 'Hospitality Growth',
    maxProperties: 10,
    monthlyDirectBookingsLimit: 2000,
    allowWhiteLabelDomains: true,
    allowLoyaltyProgram: true,
    allowCorporatePortals: true,
    allowWebhooks: true,
    pricePerMonthMinor: 19900, // $199.00
  },
  ENTERPRISE: {
    tier: 'ENTERPRISE',
    name: 'Global Enterprise Chain',
    maxProperties: 9999,
    monthlyDirectBookingsLimit: 999999,
    allowWhiteLabelDomains: true,
    allowLoyaltyProgram: true,
    allowCorporatePortals: true,
    allowWebhooks: true,
    pricePerMonthMinor: 99900, // $999.00
  },
};

export interface TenantSubscription {
  id: string;
  organization_id: string;
  tier: SaasPlanTier;
  billing_cycle: 'MONTHLY' | 'ANNUAL';
  current_period_start: string;
  current_period_end: string;
  status: 'ACTIVE' | 'PAST_DUE' | 'GRACE_PERIOD' | 'CANCELLED';
  active_properties_count: number;
  bookings_this_period: number;
  payment_method_valid: boolean;
  created_at: string;
  updated_at: string;
}

export class SubscriptionBillingService {
  private static subscriptions = new Map<string, TenantSubscription>();

  public static createSubscription(params: {
    organizationId: string;
    tier: SaasPlanTier;
    billingCycle?: 'MONTHLY' | 'ANNUAL';
  }): TenantSubscription {
    const id = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date();
    const periodEnd = new Date(now);
    if (params.billingCycle === 'ANNUAL') {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    const sub: TenantSubscription = {
      id,
      organization_id: params.organizationId,
      tier: params.tier,
      billing_cycle: params.billingCycle || 'MONTHLY',
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      status: 'ACTIVE',
      active_properties_count: 0,
      bookings_this_period: 0,
      payment_method_valid: true,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    this.subscriptions.set(params.organizationId, sub);
    return sub;
  }

  public static getSubscription(organizationId: string): TenantSubscription | undefined {
    return this.subscriptions.get(organizationId);
  }

  public static canAddProperty(organizationId: string): { allowed: boolean; reason?: string } {
    const sub = this.subscriptions.get(organizationId);
    if (!sub) {
      return { allowed: false, reason: 'No active SaaS subscription found' };
    }

    if (sub.status === 'CANCELLED' || sub.status === 'PAST_DUE') {
      return { allowed: false, reason: `Subscription status is ${sub.status}` };
    }

    const limits = PLAN_CONFIGS[sub.tier];
    if (sub.active_properties_count >= limits.maxProperties) {
      return {
        allowed: false,
        reason: `Plan property limit reached (${limits.maxProperties} max on ${sub.tier} plan). Please upgrade to add more properties.`,
      };
    }

    return { allowed: true };
  }

  public static incrementPropertyCount(organizationId: string): void {
    const sub = this.subscriptions.get(organizationId);
    if (sub) {
      sub.active_properties_count += 1;
      sub.updated_at = new Date().toISOString();
    }
  }

  public static recordDirectBooking(organizationId: string): void {
    const sub = this.subscriptions.get(organizationId);
    if (sub) {
      sub.bookings_this_period += 1;
      sub.updated_at = new Date().toISOString();
    }
  }

  public static handlePaymentFailure(organizationId: string): TenantSubscription {
    const sub = this.subscriptions.get(organizationId);
    if (!sub) throw new Error('Subscription not found');

    sub.status = 'GRACE_PERIOD';
    sub.payment_method_valid = false;
    sub.updated_at = new Date().toISOString();
    return sub;
  }

  public static checkFeatureAccess(organizationId: string, feature: keyof PlanLimits): boolean {
    const sub = this.subscriptions.get(organizationId);
    if (!sub || sub.status === 'CANCELLED') return false;
    const limits = PLAN_CONFIGS[sub.tier];
    return Boolean(limits[feature]);
  }

  public static clear(): void {
    this.subscriptions.clear();
  }
}
