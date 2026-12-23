/**
 * AI HOTEL OS — SAAS 2.0 RESELLER CONTROL PLANE & ENTERPRISE PROVISIONING
 * White-Label Partner Management & Enterprise Deployment Topologies.
 * Invariant: Resellers are quarantined from hotel guest PII and financial ledgers.
 */

export type EnterpriseDeploymentMode = "SHARED_POOL" | "ISOLATED_DATA_STORE" | "DEDICATED_DEPLOYMENT";

export interface ResellerAccount {
  resellerId: string;
  name: string;
  slug: string;
  customDomain: string;
  brandTheme: {
    primaryColor: string;
    accentColor: string;
    logoUrl: string;
    supportEmail: string;
  };
  commissionPct: number;
  managedOrganizations: string[];
}

export interface EnterpriseDeploymentPolicy {
  organizationId: string;
  mode: EnterpriseDeploymentMode;
  region: string;
  databaseClusterId?: string;
  dedicatedWorkerPoolId?: string;
  status: "ACTIVE" | "PROVISIONING";
}

class ResellerAndEnterpriseService {
  private resellers: Map<string, ResellerAccount> = new Map();
  private enterprisePolicies: Map<string, EnterpriseDeploymentPolicy> = new Map();

  public registerReseller(params: {
    resellerId: string;
    name: string;
    slug: string;
    customDomain: string;
    brandTheme: { primaryColor: string; accentColor: string; logoUrl: string; supportEmail: string };
    commissionPct?: number;
  }): ResellerAccount {
    const reseller: ResellerAccount = {
      resellerId: params.resellerId,
      name: params.name,
      slug: params.slug,
      customDomain: params.customDomain,
      brandTheme: params.brandTheme,
      commissionPct: params.commissionPct || 15.0,
      managedOrganizations: [],
    };
    this.resellers.set(params.resellerId, reseller);
    return reseller;
  }

  public assignCustomerToReseller(resellerId: string, organizationId: string): void {
    const res = this.resellers.get(resellerId);
    if (!res) throw new Error(`Reseller '${resellerId}' not found`);
    if (!res.managedOrganizations.includes(organizationId)) {
      res.managedOrganizations.push(organizationId);
    }
  }

  /**
   * Reseller Isolation Invariant:
   * Asserts whether a reseller can query guest PII, cash registers, or private hotel bookings.
   */
  public assertResellerAccessBoundary(params: {
    resellerId: string;
    targetOrganizationId: string;
    requestedResource:
      | "SUBSCRIPTION_STATUS"
      | "COMMISSION_STATS"
      | "GUEST_PII"
      | "BANK_ACCOUNT"
      | "CASH_REGISTER"
      | "HOTEL_INTERNAL_BOOKINGS"
      | "PROPRIETARY_RATE_STRATEGY";
  }): { allowed: boolean; reason?: string } {
    const res = this.resellers.get(params.resellerId);
    if (!res || !res.managedOrganizations.includes(params.targetOrganizationId)) {
      return { allowed: false, reason: "Organization is not managed by this reseller" };
    }

    if (
      params.requestedResource === "GUEST_PII" ||
      params.requestedResource === "BANK_ACCOUNT" ||
      params.requestedResource === "CASH_REGISTER" ||
      params.requestedResource === "HOTEL_INTERNAL_BOOKINGS" ||
      params.requestedResource === "PROPRIETARY_RATE_STRATEGY"
    ) {
      return {
        allowed: false,
        reason: `Privacy Invariant: Resellers are quarantined from hotel ${params.requestedResource}. Access denied.`,
      };
    }

    return { allowed: true };
  }

  /**
   * Enterprise Provisioning Mode Configuration.
   */
  public setEnterpriseDeploymentPolicy(params: {
    organizationId: string;
    mode: EnterpriseDeploymentMode;
    region?: string;
  }): EnterpriseDeploymentPolicy {
    const policy: EnterpriseDeploymentPolicy = {
      organizationId: params.organizationId,
      mode: params.mode,
      region: params.region || "ap-south-1",
      databaseClusterId: params.mode !== "SHARED_POOL" ? `db_cluster_${params.organizationId}` : undefined,
      dedicatedWorkerPoolId: params.mode === "DEDICATED_DEPLOYMENT" ? `workers_${params.organizationId}` : undefined,
      status: "ACTIVE",
    };
    this.enterprisePolicies.set(params.organizationId, policy);
    return policy;
  }

  public getEnterprisePolicy(organizationId: string): EnterpriseDeploymentPolicy {
    return (
      this.enterprisePolicies.get(organizationId) || {
        organizationId,
        mode: "SHARED_POOL",
        region: "ap-south-1",
        status: "ACTIVE",
      }
    );
  }

  public reset(): void {
    this.resellers.clear();
    this.enterprisePolicies.clear();
  }
}

export const resellerAndEnterprise = new ResellerAndEnterpriseService();
