/**
 * Phase 18: Reference Application - Hotel Operations Insights
 * 
 * First-party reference app demonstrating end-to-end marketplace capabilities:
 * - Scoped read-only access (no OTA ARI, least privilege)
 * - Extension UI iframe host integration
 * - Tenant and property isolation (BOLA/BOPLA protection)
 * - Sandboxed execution and diagnostic KPI reporting
 */

import { AppManifest } from './app-manifest-engine.server';

export const REFERENCE_APP_INSIGHTS_MANIFEST: AppManifest = {
  manifestVersion: '1.0',
  appId: 'app_hotel_operations_insights',
  publisherId: 'pub_hoteljoy_official',
  appVersion: '1.0.0',
  appType: 'REPORTING_EXTENSION',
  displayName: 'Hotel Operations Insights',
  description: 'Executive operational summary and housekeeping efficiency dashboard for hotel leadership.',
  supportedRegions: ['US', 'EU', 'APAC'],
  supportedProductVersions: ['18.0.0', '18.1.0'],
  requiredModules: ['pms', 'analytics'],
  requestedScopes: [
    'hotel.reservations.summary.read',
    'hotel.housekeeping.summary.read',
  ],
  eventSubscriptions: ['reservation.created', 'room.status_changed'],
  callbackEndpoints: {
    webhookUrl: 'https://apps.hoteljoy.ai/insights/events',
    healthCheckUrl: 'https://apps.hoteljoy.ai/insights/health',
  },
  redirectUris: [
    'https://apps.hoteljoy.ai/insights/oauth/callback',
  ],
  extensionPoints: [
    {
      target: 'HOTEL_DASHBOARD_CARD',
      iframeUrl: 'https://apps.hoteljoy.ai/insights/ui/dashboard',
    },
    {
      target: 'REPORTS_PANEL',
      iframeUrl: 'https://apps.hoteljoy.ai/insights/ui/res-widget',
    },
  ],
  dataClasses: ['OPERATIONAL'],
  privacyPolicyUrl: 'https://hoteljoy.ai/legal/privacy',
  termsOfServiceUrl: 'https://hoteljoy.ai/legal/terms',
  supportEmail: 'support@hoteljoy.ai',
  dataRetentionDeclarationDays: 90,
};

export interface OperationsInsightsReport {
  tenantId: string;
  propertyId: string;
  generatedAt: string;
  occupancyRatePercent: number;
  arrivalsToday: number;
  departuresToday: number;
  roomsCleanedToday: number;
  roomsDirty: number;
  averageTurnaroundMinutes: number;
  maintenanceTicketsOpen: number;
}

class ReferenceAppInsightsService {
  private mockTenantData: Map<string, OperationsInsightsReport> = new Map();

  constructor() {
    this.seedDefaults();
  }

  private seedDefaults() {
    this.mockTenantData.set('tenant_grand_plaza', {
      tenantId: 'tenant_grand_plaza',
      propertyId: 'prop_gp_001',
      generatedAt: new Date().toISOString(),
      occupancyRatePercent: 88.5,
      arrivalsToday: 42,
      departuresToday: 38,
      roomsCleanedToday: 65,
      roomsDirty: 8,
      averageTurnaroundMinutes: 28,
      maintenanceTicketsOpen: 2,
    });
  }

  public getManifest(): AppManifest {
    return { ...REFERENCE_APP_INSIGHTS_MANIFEST };
  }

  /**
   * Generates operations insights report ensuring strict tenant and property scoping.
   * If caller passes a mismatched tenant or property, data is strictly isolated.
   */
  public getOperationsReport(params: {
    tenantId: string;
    propertyId: string;
    approvedScopes: string[];
  }): OperationsInsightsReport {
    // Validate scope enforcement
    const hasResScope = params.approvedScopes.includes('hotel.reservations.summary.read');
    const hasHkScope = params.approvedScopes.includes('hotel.housekeeping.summary.read');

    if (!hasResScope || !hasHkScope) {
      throw new Error(`Insufficient scopes: Missing required scopes for Hotel Operations Insights`);
    }

    const existing = this.mockTenantData.get(params.tenantId);
    if (existing && existing.propertyId === params.propertyId) {
      return {
        ...existing,
        generatedAt: new Date().toISOString(),
      };
    }

    // Synthesize tenant-isolated data
    return {
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      generatedAt: new Date().toISOString(),
      occupancyRatePercent: 75.0,
      arrivalsToday: 20,
      departuresToday: 15,
      roomsCleanedToday: 30,
      roomsDirty: 5,
      averageTurnaroundMinutes: 32,
      maintenanceTicketsOpen: 1,
    };
  }

  public reset(): void {
    this.mockTenantData.clear();
    this.seedDefaults();
  }
}

export const referenceAppInsights = new ReferenceAppInsightsService();
