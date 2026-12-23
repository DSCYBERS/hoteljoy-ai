/**
 * SaaS Control Plane & Subscription Engine
 * 
 * Manages SaaS plans, tenant entitlements, billing cycles,
 * grace periods, and business continuity preservation.
 */

export type SubscriptionTier = 
  | 'STARTER_BOUTIQUE' 
  | 'GROWTH_HOTEL' 
  | 'ENTERPRISE_CHAIN' 
  | 'WHITE_LABEL_RESELLER';

export type TenantLifecycleStatus = 
  | 'SIGNUP' 
  | 'ONBOARDING' 
  | 'TRIAL' 
  | 'ACTIVE' 
  | 'GRACE_PERIOD' 
  | 'RESTRICTED' 
  | 'SUSPENDED' 
  | 'OFFBOARDED';

export interface PlanEntitlements {
  tier: SubscriptionTier;
  name: string;
  monthlyFeeUsd: number;
  perRoomFeeUsd: number;
  maxProperties: number;
  maxRooms: number;
  allowCustomDomain: boolean;
  allowWhiteLabel: boolean;
  allowFirstPartyOta: boolean;
  allowAiCouncil: boolean;
  allowApiAccess: boolean;
}

export const PLAN_CATALOG: Record<SubscriptionTier, PlanEntitlements> = {
  STARTER_BOUTIQUE: {
    tier: 'STARTER_BOUTIQUE',
    name: 'Starter Boutique',
    monthlyFeeUsd: 149,
    perRoomFeeUsd: 2.50,
    maxProperties: 1,
    maxRooms: 50,
    allowCustomDomain: false,
    allowWhiteLabel: false,
    allowFirstPartyOta: true,
    allowAiCouncil: false,
    allowApiAccess: false,
  },
  GROWTH_HOTEL: {
    tier: 'GROWTH_HOTEL',
    name: 'Growth Hotel',
    monthlyFeeUsd: 299,
    perRoomFeeUsd: 2.00,
    maxProperties: 3,
    maxRooms: 200,
    allowCustomDomain: true,
    allowWhiteLabel: false,
    allowFirstPartyOta: true,
    allowAiCouncil: true,
    allowApiAccess: true,
  },
  ENTERPRISE_CHAIN: {
    tier: 'ENTERPRISE_CHAIN',
    name: 'Enterprise Chain',
    monthlyFeeUsd: 799,
    perRoomFeeUsd: 1.50,
    maxProperties: 25,
    maxRooms: 2500,
    allowCustomDomain: true,
    allowWhiteLabel: true,
    allowFirstPartyOta: true,
    allowAiCouncil: true,
    allowApiAccess: true,
  },
  WHITE_LABEL_RESELLER: {
    tier: 'WHITE_LABEL_RESELLER',
    name: 'White-Label Reseller Partner',
    monthlyFeeUsd: 1499,
    perRoomFeeUsd: 1.00,
    maxProperties: 100,
    maxRooms: 10000,
    allowCustomDomain: true,
    allowWhiteLabel: true,
    allowFirstPartyOta: true,
    allowAiCouncil: true,
    allowApiAccess: true,
  },
};

export interface TenantSaaSRecord {
  organizationId: string;
  organizationName: string;
  ownerEmail: string;
  tier: SubscriptionTier;
  status: TenantLifecycleStatus;
  entitlements: PlanEntitlements;
  propertyCount: number;
  roomCount: number;
  gracePeriodEndsAt?: string;
  isOperationsPreserved: boolean;
  createdAt: string;
  updatedAt: string;
}

export class SaaSControlPlaneService {
  private tenants = new Map<string, TenantSaaSRecord>();

  /**
   * Provision a new SaaS tenant
   */
  public provisionTenant(params: {
    organizationId: string;
    organizationName: string;
    ownerEmail: string;
    tier: SubscriptionTier;
  }): TenantSaaSRecord {
    if (this.tenants.has(params.organizationId)) {
      return this.tenants.get(params.organizationId)!;
    }

    const entitlements = PLAN_CATALOG[params.tier];
    const record: TenantSaaSRecord = {
      organizationId: params.organizationId,
      organizationName: params.organizationName,
      ownerEmail: params.ownerEmail,
      tier: params.tier,
      status: 'ONBOARDING',
      entitlements,
      propertyCount: 0,
      roomCount: 0,
      isOperationsPreserved: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.tenants.set(params.organizationId, record);
    return record;
  }

  /**
   * Handle invoice failure with 14-day business continuity grace period
   * Invariant: Never abruptly shut down live guest stays or front desk operations
   */
  public handleInvoicePaymentFailure(organizationId: string): TenantSaaSRecord {
    const tenant = this.tenants.get(organizationId);
    if (!tenant) throw new Error(`Tenant ${organizationId} not found`);

    tenant.status = 'GRACE_PERIOD';
    const graceEnd = new Date();
    graceEnd.setDate(graceEnd.getDate() + 14); // 14-day grace window
    tenant.gracePeriodEndsAt = graceEnd.toISOString();
    tenant.isOperationsPreserved = true; // Front desk, check-ins, guest stays MUST continue
    tenant.updatedAt = new Date().toISOString();

    return tenant;
  }

  public getTenant(organizationId: string): TenantSaaSRecord | undefined {
    return this.tenants.get(organizationId);
  }

  public checkEntitlement(
    organizationId: string,
    capability: keyof PlanEntitlements
  ): boolean {
    const tenant = this.tenants.get(organizationId);
    if (!tenant) return false;
    return Boolean(tenant.entitlements[capability]);
  }

  public reset(): void {
    this.tenants.clear();
  }
}

export const saasControlPlane = new SaaSControlPlaneService();
