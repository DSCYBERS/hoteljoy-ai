/**
 * SaaS Tenant Lifecycle & Subscription State Machine (Phase 5)
 * Controls tenant provisioning, grace periods, restrictions, and operational data continuity.
 */

export type TenantLifecycleState =
  | 'ONBOARDING'
  | 'TRIAL'
  | 'ACTIVE'
  | 'GRACE_PERIOD'
  | 'RESTRICTED'
  | 'SUSPENDED'
  | 'CLOSED';

export interface TenantSubscriptionRecord {
  organizationId: string;
  planName: string;
  status: TenantLifecycleState;
  maxProperties: number;
  maxRooms: number;
  currentPropertiesCount: number;
  gracePeriodEndsAt?: string;
  suspendedAt?: string;
  isOperationsPreserved: boolean;
}

export class TenantLifecycleService {
  private static subscriptions: Map<string, TenantSubscriptionRecord> = new Map();

  /**
   * Initializes or provisions tenant subscription.
   */
  static provisionTenant(params: {
    organizationId: string;
    planName?: string;
    maxProperties?: number;
    maxRooms?: number;
    status?: TenantLifecycleState;
  }): TenantSubscriptionRecord {
    const existing = this.subscriptions.get(params.organizationId);
    if (existing) return existing;

    const sub: TenantSubscriptionRecord = {
      organizationId: params.organizationId,
      planName: params.planName ?? 'ENTERPRISE_CHAIN',
      status: params.status ?? 'ACTIVE',
      maxProperties: params.maxProperties ?? 50,
      maxRooms: params.maxRooms ?? 5000,
      currentPropertiesCount: 0,
      isOperationsPreserved: true,
    };

    this.subscriptions.set(params.organizationId, sub);
    return sub;
  }

  /**
   * Transitions tenant lifecycle state following subscription events.
   */
  static transitionState(organizationId: string, nextState: TenantLifecycleState): TenantSubscriptionRecord {
    const sub = this.subscriptions.get(organizationId);
    if (!sub) throw new Error(`Subscription not found for organization ${organizationId}.`);

    sub.status = nextState;

    if (nextState === 'GRACE_PERIOD') {
      const graceEnd = new Date();
      graceEnd.setDate(graceEnd.getDate() + 14); // 14-day grace period
      sub.gracePeriodEndsAt = graceEnd.toISOString();
    } else if (nextState === 'SUSPENDED') {
      sub.suspendedAt = new Date().toISOString();
    }

    // Critical Invariant: In no state do we delete or destroy existing hotel operational data
    sub.isOperationsPreserved = true;
    this.subscriptions.set(organizationId, sub);
    return sub;
  }

  /**
   * Evaluates if a tenant is entitled to add another property.
   */
  static canAddProperty(organizationId: string): { allowed: boolean; reason?: string } {
    const sub = this.subscriptions.get(organizationId);
    if (!sub) return { allowed: false, reason: 'Tenant subscription not found.' };

    if (sub.status === 'RESTRICTED' || sub.status === 'SUSPENDED' || sub.status === 'CLOSED') {
      return { allowed: false, reason: `Tenant is in ${sub.status} state. Upgrade or resolve billing.` };
    }

    if (sub.currentPropertiesCount >= sub.maxProperties) {
      return { allowed: false, reason: `Maximum property limit (${sub.maxProperties}) reached for plan ${sub.planName}.` };
    }

    return { allowed: true };
  }

  /**
   * Increments registered property count for an organization.
   */
  static incrementPropertyCount(organizationId: string): void {
    const sub = this.subscriptions.get(organizationId);
    if (sub) {
      sub.currentPropertiesCount += 1;
      this.subscriptions.set(organizationId, sub);
    }
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.subscriptions.clear();
  }
}
