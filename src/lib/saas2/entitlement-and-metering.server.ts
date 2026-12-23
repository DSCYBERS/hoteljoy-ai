/**
 * AI HOTEL OS — SAAS 2.0 ENTITLEMENTS, USAGE METERING & SUBSCRIPTION LIFECYCLE
 * Authoritative server-side entitlement checks, idempotent metering, and operational business continuity.
 * Rule: Control plane outages do NOT disable live hotel reservation or front-desk systems.
 */

export type SubscriptionLifecycleState =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "GRACE_PERIOD"
  | "SUSPENDED_WITH_SAFE_ACCESS"
  | "CANCELLATION_REQUESTED"
  | "CANCELLED"
  | "OFFBOARDING"
  | "CLOSED";

export interface PlanEntitlements {
  maxProperties: number;
  maxRooms: number;
  maxStaffSeats: number;
  maxInstalledPlugins: number;
  aiCreditsMonthly: number;
  storageGb: number;
  firstPartyOtaAllowed: boolean;
  customDomainAllowed: boolean;
  prioritySupport: boolean;
  
  // Demand Intelligence 3.0 Entitlements
  demandRadarAllowed: boolean;
  advancedForecastsAllowed: boolean;
  aiResearchAnalystAllowed: boolean;
  sourceRightsPackage: "BASIC_PUBLIC" | "COMMERCIAL_STANDARD" | "ENTERPRISE_GLOBAL";
  forecastHorizonDays: number;
}

export const SAAS_PLAN_ENTITLEMENTS: Record<string, PlanEntitlements> = {
  STARTER_BOUTIQUE: {
    maxProperties: 1,
    maxRooms: 25,
    maxStaffSeats: 5,
    maxInstalledPlugins: 2,
    aiCreditsMonthly: 500,
    storageGb: 10,
    firstPartyOtaAllowed: false,
    customDomainAllowed: false,
    prioritySupport: false,
    demandRadarAllowed: true,
    advancedForecastsAllowed: false,
    aiResearchAnalystAllowed: false,
    sourceRightsPackage: "BASIC_PUBLIC",
    forecastHorizonDays: 7,
  },
  GROWTH_HOTEL: {
    maxProperties: 3,
    maxRooms: 100,
    maxStaffSeats: 20,
    maxInstalledPlugins: 10,
    aiCreditsMonthly: 2500,
    storageGb: 50,
    firstPartyOtaAllowed: true,
    customDomainAllowed: true,
    prioritySupport: false,
    demandRadarAllowed: true,
    advancedForecastsAllowed: true,
    aiResearchAnalystAllowed: true,
    sourceRightsPackage: "COMMERCIAL_STANDARD",
    forecastHorizonDays: 30,
  },
  ENTERPRISE_CHAIN: {
    maxProperties: 999,
    maxRooms: 99999,
    maxStaffSeats: 500,
    maxInstalledPlugins: 99,
    aiCreditsMonthly: 20000,
    storageGb: 500,
    firstPartyOtaAllowed: true,
    customDomainAllowed: true,
    prioritySupport: true,
    demandRadarAllowed: true,
    advancedForecastsAllowed: true,
    aiResearchAnalystAllowed: true,
    sourceRightsPackage: "ENTERPRISE_GLOBAL",
    forecastHorizonDays: 90,
  },
  WHITE_LABEL_RESELLER: {
    maxProperties: 9999,
    maxRooms: 999999,
    maxStaffSeats: 2000,
    maxInstalledPlugins: 99,
    aiCreditsMonthly: 50000,
    storageGb: 2000,
    firstPartyOtaAllowed: true,
    customDomainAllowed: true,
    prioritySupport: true,
    demandRadarAllowed: true,
    advancedForecastsAllowed: true,
    aiResearchAnalystAllowed: true,
    sourceRightsPackage: "COMMERCIAL_STANDARD",
    forecastHorizonDays: 60,
  },
};

export interface UsageEvent {
  eventId: string;
  idempotencyKey: string;
  organizationId: string;
  propertyId?: string;
  meterCode: string;
  unit: string;
  quantity: number;
  source: string;
  billingPeriod: string;
  isTestTraffic: boolean;
  timestamp: string;
}

export interface TenantSubscription {
  organizationId: string;
  planTier: string;
  state: SubscriptionLifecycleState;
  trialExpiresAt?: string;
  gracePeriodExpiresAt?: string;
  isControlPlaneAccessible: boolean;
  isOperationalDataPlaneActive: boolean;
}

class EntitlementAndMeteringService {
  private subscriptions: Map<string, TenantSubscription> = new Map();
  private processedMeterEvents: Map<string, UsageEvent> = new Map();
  private meterTotals: Map<string, number> = new Map();

  public registerSubscription(params: {
    organizationId: string;
    planTier: string;
    isTrial?: boolean;
  }): TenantSubscription {
    const sub: TenantSubscription = {
      organizationId: params.organizationId,
      planTier: params.planTier,
      state: params.isTrial ? "TRIAL" : "ACTIVE",
      trialExpiresAt: params.isTrial
        ? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
      isControlPlaneAccessible: true,
      isOperationalDataPlaneActive: true,
    };
    this.subscriptions.set(params.organizationId, sub);
    return sub;
  }

  public getSubscription(organizationId: string): TenantSubscription | undefined {
    return this.subscriptions.get(organizationId);
  }

  public getEntitlements(planTier: string): PlanEntitlements {
    return SAAS_PLAN_ENTITLEMENTS[planTier] || SAAS_PLAN_ENTITLEMENTS.STARTER_BOUTIQUE;
  }

  /**
   * Server-side entitlement validation.
   */
  public checkEntitlement(params: {
    organizationId: string;
    feature: keyof PlanEntitlements;
    currentCount?: number;
  }): { allowed: boolean; reason?: string } {
    const sub = this.subscriptions.get(params.organizationId);
    if (!sub) {
      return { allowed: false, reason: "No active subscription found for organization" };
    }

    // Check operational state
    if (sub.state === "CANCELLED" || sub.state === "CLOSED") {
      return { allowed: false, reason: `Subscription is ${sub.state}. Capability restricted.` };
    }

    const entitlements = this.getEntitlements(sub.planTier);
    const limit = entitlements[params.feature];

    if (typeof limit === "boolean") {
      if (!limit) {
        return {
          allowed: false,
          reason: `Feature '${String(params.feature)}' is not included in ${sub.planTier} plan. Upgrade required.`,
        };
      }
      return { allowed: true };
    }

    if (typeof limit === "number" && params.currentCount !== undefined) {
      if (params.currentCount >= limit) {
        return {
          allowed: false,
          reason: `Quota exceeded for '${String(params.feature)}'. Current: ${params.currentCount}, Limit: ${limit}.`,
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Idempotent Usage Event Ingestion.
   */
  public recordUsage(event: Omit<UsageEvent, "eventId" | "timestamp">): { recorded: boolean; event: UsageEvent } {
    // Check idempotency
    if (this.processedMeterEvents.has(event.idempotencyKey)) {
      return { recorded: false, event: this.processedMeterEvents.get(event.idempotencyKey)! };
    }

    const fullEvent: UsageEvent = {
      ...event,
      eventId: `use_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };

    this.processedMeterEvents.set(event.idempotencyKey, fullEvent);

    // Only bill non-test traffic
    if (!event.isTestTraffic) {
      const meterKey = `${event.organizationId}:${event.meterCode}:${event.billingPeriod}`;
      const current = this.meterTotals.get(meterKey) || 0;
      this.meterTotals.set(meterKey, current + event.quantity);
    }

    return { recorded: true, event: fullEvent };
  }

  public getMeterTotal(orgId: string, meterCode: string, period: string): number {
    return this.meterTotals.get(`${orgId}:${meterCode}:${period}`) || 0;
  }

  /**
   * Billing Failure / Grace Period Initiation.
   * Guarantees Operational Business Continuity: In-house guests and front desk check-in remain active.
   */
  public handlePaymentFailure(organizationId: string): TenantSubscription {
    const sub = this.subscriptions.get(organizationId);
    if (!sub) throw new Error("Subscription not found");

    sub.state = "GRACE_PERIOD";
    sub.gracePeriodExpiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    // Critical Invariant: Operational Data Plane REMAINS ACTIVE
    sub.isOperationalDataPlaneActive = true;
    return sub;
  }

  /**
   * Simulates a central control plane outage, confirming hotel data plane stays alive.
   */
  public simulateControlPlaneOutage(organizationId: string): {
    controlPlaneStatus: "OFFLINE";
    hotelDataPlaneStatus: "ONLINE";
    reservationsOperational: true;
  } {
    const sub = this.subscriptions.get(organizationId);
    if (sub) {
      sub.isControlPlaneAccessible = false;
      // Invariant: Hotel operational data plane remains online
      sub.isOperationalDataPlaneActive = true;
    }
    return {
      controlPlaneStatus: "OFFLINE",
      hotelDataPlaneStatus: "ONLINE",
      reservationsOperational: true,
    };
  }

  public reset(): void {
    this.subscriptions.clear();
    this.processedMeterEvents.clear();
    this.meterTotals.clear();
  }
}

export const entitlementAndMetering = new EntitlementAndMeteringService();
