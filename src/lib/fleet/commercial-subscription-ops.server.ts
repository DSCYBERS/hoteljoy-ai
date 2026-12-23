/**
 * Phase 16: Commercial Subscription Operations & Entitlement Engine
 * Manages SaaS plans, room-based billing reconciliation, entitlement limits, and delinquency protections.
 */

import { TenantTier } from './tenant-provisioning-orchestrator.server';

export interface SubscriptionPlan {
  planId: string;
  name: string;
  tier: TenantTier;
  baseMonthlyFee: number;
  perRoomMonthlyFee: number;
  maxRoomsIncluded: number;
  features: string[];
}

export interface EntitlementEvaluation {
  organizationId: string;
  featureKey: string;
  isEntitled: boolean;
  limitMax?: number;
  currentUsage?: number;
  reason: string;
}

export interface BillingReconciliation {
  id: string;
  organizationId: string;
  planId: string;
  billingCycle: string;
  roomsBilled: number;
  roomsActive: number;
  baseFee: number;
  overageFee: number;
  totalDue: number;
  reconciliationStatus: 'MATCH' | 'DISCREPANCY_UNDER' | 'DISCREPANCY_OVER' | 'DISPUTED';
  reconciledAt: string;
}

const PLANS: SubscriptionPlan[] = [
  {
    planId: 'plan_standard',
    name: 'HotelJoy Standard',
    tier: 'STANDARD',
    baseMonthlyFee: 299,
    perRoomMonthlyFee: 4,
    maxRoomsIncluded: 50,
    features: ['CORE_PMS', 'FRONT_DESK', 'BASIC_REPORTS', 'OTA_TWO_WAY_SYNC'],
  },
  {
    planId: 'plan_premium',
    name: 'HotelJoy Premium Pro',
    tier: 'PREMIUM',
    baseMonthlyFee: 799,
    perRoomMonthlyFee: 6,
    maxRoomsIncluded: 150,
    features: ['CORE_PMS', 'FRONT_DESK', 'BASIC_REPORTS', 'OTA_TWO_WAY_SYNC', 'POS_RESTAURANT', 'AI_CONCIERGE'],
  },
  {
    planId: 'plan_enterprise',
    name: 'HotelJoy Global Enterprise',
    tier: 'ENTERPRISE',
    baseMonthlyFee: 1999,
    perRoomMonthlyFee: 8,
    maxRoomsIncluded: 500,
    features: [
      'CORE_PMS',
      'FRONT_DESK',
      'BASIC_REPORTS',
      'OTA_TWO_WAY_SYNC',
      'POS_RESTAURANT',
      'AI_CONCIERGE',
      'MULTI_PROPERTY_ERP',
      'AUTONOMOUS_CFO',
      'DEDICATED_DATABASE',
    ],
  },
];

class CommercialSubscriptionOps {
  private customerSubscriptions = new Map<string, { planId: string; activeRooms: number; billingStatus: string }>();
  private reconciliations: BillingReconciliation[] = [];

  public assignSubscription(params: {
    organizationId: string;
    planId: string;
    activeRooms: number;
  }): void {
    const plan = PLANS.find((p) => p.planId === params.planId);
    if (!plan) {
      throw new Error(`Plan ${params.planId} does not exist`);
    }

    this.customerSubscriptions.set(params.organizationId, {
      planId: params.planId,
      activeRooms: params.activeRooms,
      billingStatus: 'CURRENT',
    });
  }

  public checkEntitlement(params: {
    organizationId: string;
    featureKey: string;
  }): EntitlementEvaluation {
    const sub = this.customerSubscriptions.get(params.organizationId);
    if (!sub) {
      return {
        organizationId: params.organizationId,
        featureKey: params.featureKey,
        isEntitled: false,
        reason: 'Customer has no active subscription plan',
      };
    }

    // In FROZEN status, only essential operational guest protections are permitted
    if (sub.billingStatus === 'FROZEN') {
      const allowedInFrozen = ['FRONT_DESK_GUEST_LOOKUP', 'ROOM_KEY_DISPATCH'];
      if (allowedInFrozen.includes(params.featureKey)) {
        return {
          organizationId: params.organizationId,
          featureKey: params.featureKey,
          isEntitled: true,
          limitMax: sub.activeRooms,
          currentUsage: sub.activeRooms,
          reason: 'Emergency guest welfare protection permitted during frozen status',
        };
      }
      return {
        organizationId: params.organizationId,
        featureKey: params.featureKey,
        isEntitled: false,
        reason: 'Subscription is FROZEN due to non-payment. Only guest safety operations are enabled.',
      };
    }

    const plan = PLANS.find((p) => p.planId === sub.planId);
    if (!plan) {
      return {
        organizationId: params.organizationId,
        featureKey: params.featureKey,
        isEntitled: false,
        reason: 'Unknown subscription plan',
      };
    }

    const hasFeature = plan.features.includes(params.featureKey);
    return {
      organizationId: params.organizationId,
      featureKey: params.featureKey,
      isEntitled: hasFeature,
      limitMax: plan.maxRoomsIncluded,
      currentUsage: sub.activeRooms,
      reason: hasFeature ? 'Feature included in active plan' : `Feature requires upgrade beyond ${plan.name}`,
    };
  }

  public reconcileBillingCycle(params: {
    organizationId: string;
    billingCycle: string;
    actualActiveRooms: number;
  }): BillingReconciliation {
    const sub = this.customerSubscriptions.get(params.organizationId);
    if (!sub) {
      throw new Error(`No subscription found for organization ${params.organizationId}`);
    }

    const plan = PLANS.find((p) => p.planId === sub.planId)!;
    const baseFee = plan.baseMonthlyFee;
    let overageFee = 0;

    if (params.actualActiveRooms > plan.maxRoomsIncluded) {
      const extraRooms = params.actualActiveRooms - plan.maxRoomsIncluded;
      overageFee = extraRooms * plan.perRoomMonthlyFee;
    }

    const totalDue = baseFee + overageFee;
    let reconciliationStatus: 'MATCH' | 'DISCREPANCY_UNDER' | 'DISCREPANCY_OVER' = 'MATCH';
    if (params.actualActiveRooms > sub.activeRooms) {
      reconciliationStatus = 'DISCREPANCY_OVER';
    } else if (params.actualActiveRooms < sub.activeRooms) {
      reconciliationStatus = 'DISCREPANCY_UNDER';
    }

    // Update active rooms
    sub.activeRooms = params.actualActiveRooms;

    const record: BillingReconciliation = {
      id: `rec_${Math.random().toString(36).substring(2, 11)}`,
      organizationId: params.organizationId,
      planId: plan.planId,
      billingCycle: params.billingCycle,
      roomsBilled: plan.maxRoomsIncluded,
      roomsActive: params.actualActiveRooms,
      baseFee,
      overageFee,
      totalDue,
      reconciliationStatus,
      reconciledAt: new Date().toISOString(),
    };

    this.reconciliations.push(record);
    return record;
  }

  public updateBillingStatus(organizationId: string, status: 'CURRENT' | 'GRACE' | 'DELINQUENT' | 'FROZEN'): void {
    const sub = this.customerSubscriptions.get(organizationId);
    if (sub) {
      sub.billingStatus = status;
    }
  }

  public reset(): void {
    this.customerSubscriptions.clear();
    this.reconciliations = [];
  }
}

export const commercialSubscriptionOps = new CommercialSubscriptionOps();
