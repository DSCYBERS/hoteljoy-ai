/**
 * Phase 16 V2: Hotel Customer Trust Portal & Transparency Hub
 * Provides customer-scoped operational visibility while shielding cross-tenant data.
 */

export interface CustomerTrustView {
  organizationId: string;
  serviceAvailabilityPct: number;
  activeIncidents: Array<{ incidentNumber: string; severity: string; publicSummary: string }>;
  integrationStatus: Record<string, string>;
  recentSupportAccessAudits: Array<{ action: string; timestamp: string }>;
  dataExportAvailable: boolean;
}

class CustomerTrustPortalEngine {
  private trustData = new Map<string, CustomerTrustView>();

  public registerCustomerView(view: CustomerTrustView): void {
    this.trustData.set(view.organizationId, view);
  }

  public getCustomerTrustView(params: {
    requestedOrgId: string;
    authenticatedOrgId: string;
  }): CustomerTrustView {
    // Cross-tenant shielding invariant
    if (params.requestedOrgId !== params.authenticatedOrgId) {
      throw new Error(
        `Cross-Tenant Access Denied: Tenant ${params.authenticatedOrgId} cannot view Trust Portal of ${params.requestedOrgId}`
      );
    }

    let view = this.trustData.get(params.requestedOrgId);
    if (!view) {
      view = {
        organizationId: params.requestedOrgId,
        serviceAvailabilityPct: 99.98,
        activeIncidents: [],
        integrationStatus: { 'Booking.com': 'HEALTHY', 'Stripe': 'HEALTHY', 'SaltoLocks': 'HEALTHY' },
        recentSupportAccessAudits: [],
        dataExportAvailable: true,
      };
      this.trustData.set(params.requestedOrgId, view);
    }

    return view;
  }

  public reset(): void {
    this.trustData.clear();
  }
}

export const customerTrustPortalEngine = new CustomerTrustPortalEngine();
