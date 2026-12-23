// AI HOTEL OS — PHASE 8
// Typed Server Functions with Zod Validation for Global Marketplace & Partner Ecosystem

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  DeveloperPlatformService,
  AppMarketplaceService,
  HardwareHubService,
  RegionalGovernanceService,
  AiAgentMarketplaceService,
  PartnerCertificationService,
  GlobalControlTowerService,
} from './marketplace';

function seedDemoMarketplaceData() {
  const orgId = 'org_grand_horizon';
  const propertyId = 'prop_horizon_bay';

  // 1. Regional Config
  if (!RegionalGovernanceService.getPropertyConfig(propertyId)) {
    RegionalGovernanceService.setPropertyHomeRegion({
      propertyId,
      organizationId: orgId,
      homeRegionId: 'eu-central-1',
      operatingTimezone: 'Europe/Berlin',
      accountingCurrency: 'EUR',
    });
  }

  // 2. Developer Org & Apps
  if (DeveloperPlatformService.listApplications().length === 0) {
    const devOrg = DeveloperPlatformService.registerDeveloper({
      companyName: 'OmniChannel Hospitality Labs',
      contactEmail: 'integrations@omnichannel.io',
      websiteUrl: 'https://omnichannel.io',
    });
    DeveloperPlatformService.setVerificationStatus(devOrg.id, 'VERIFIED');

    // App 1: Revenue Insights
    const app1 = DeveloperPlatformService.createApplication({
      developerOrgId: devOrg.id,
      name: 'OmniChannel Revenue Insights',
      slug: 'omnichannel-revenue-insights',
      shortDescription: 'AI-driven occupancy forecasting and corporate rate intelligence for general managers.',
      category: 'REVENUE',
      pricingModel: 'FLAT_MONTHLY',
      monthlyPriceCents: 14900,
      initialVersion: {
        versionNumber: '1.0.0',
        requestedScopes: ['property:read', 'revenue:summary:read', 'reservation:aggregate:read'],
        requestedEvents: ['revenue.snapshot.completed'],
        redirectUris: ['https://omnichannel.io/oauth/callback'],
        dataPurpose: 'Real-time revenue curves and ADR aggregation.',
        dataRegionBoundary: 'GLOBAL',
      },
    });
    DeveloperPlatformService.submitForReview(app1.id);
    DeveloperPlatformService.approveApplication(app1.id);

    // App 2: WhatsApp Concierge
    const app2 = DeveloperPlatformService.createApplication({
      developerOrgId: devOrg.id,
      name: 'GuestFlow WhatsApp Concierge',
      slug: 'guestflow-whatsapp',
      shortDescription: 'Automated multilingual WhatsApp concierge for pre-arrival and in-house requests.',
      category: 'GUEST_MESSAGING',
      pricingModel: 'FREE',
      initialVersion: {
        versionNumber: '1.2.0',
        requestedScopes: ['property:read', 'guest:basic:read', 'housekeeping:tasks:read'],
        requestedEvents: ['guest.request.created'],
        redirectUris: ['https://guestflow.example.com/oauth/callback'],
        dataPurpose: 'Dispatch guest room requests via WhatsApp bot.',
        dataRegionBoundary: 'EU_ONLY',
      },
    });
    DeveloperPlatformService.submitForReview(app2.id);
    DeveloperPlatformService.approveApplication(app2.id);

    // Install App 1 for demo organization
    AppMarketplaceService.installApplication({
      organizationId: orgId,
      appId: app1.id,
      targetProperties: [propertyId],
      approvedScopes: ['property:read', 'revenue:summary:read', 'reservation:aggregate:read'],
      installedBy: 'Sarah Jenkins, General Manager',
    });

    // Seed Hardware Device
    HardwareHubService.registerDevice({
      propertyId,
      deviceType: 'DOOR_LOCK_ENCODER',
      manufacturer: 'Assa Abloy',
      model: 'VisionLine TCP/IP Encoder',
      ipAddress: '192.168.10.42',
      isSandboxSimulated: true,
    });

    // Seed AI Extension
    AiAgentMarketplaceService.registerAgent({
      appId: app1.id,
      name: 'OmniRevenue Autonomous Agent',
      llmProvider: 'GEMINI_PRO',
      dataProcessingRegion: 'EU',
      allowedTools: ['query_daily_occupancy', 'suggest_rate_adjustments'],
      sensitiveToolsRequiringApproval: ['publish_live_rate_changes'],
    });

    // Seed Certification
    const cert = PartnerCertificationService.startCertification(app1.id, 'REVENUE_INTELLIGENCE');
    PartnerCertificationService.runContractTests(app1.id, cert.totalContractTests);

    // Seed Hotel in Advisory Search
    GlobalControlTowerService.registerHotelInSearch({
      propertyId,
      hotelName: 'Horizon Bay Luxury Resort & Spa',
      city: 'Frankfurt',
      country: 'Germany',
      homeRegion: 'eu-central-1',
      roomTypeId: 'DELUXE_SUITE',
      basePriceCents: 22000,
      currency: 'EUR',
    });
  }
}

export const getMarketplaceOverview = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  if (process.env.NODE_ENV !== 'production') seedDemoMarketplaceData();
  const orgId = 'org_grand_horizon';
  const propertyId = 'prop_horizon_bay';

  return {
    organizationId: orgId,
    propertyId,
    publishedApps: AppMarketplaceService.listPublishedApps(),
    installations: AppMarketplaceService.listInstallations(orgId),
    developerApps: DeveloperPlatformService.listApplications(),
    devices: HardwareHubService.listDevices(propertyId),
    regionalConfig: RegionalGovernanceService.getPropertyConfig(propertyId),
    regions: RegionalGovernanceService.listRegions(),
  };
});

export const installMarketplaceApp = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      organizationId: z.string(),
      appId: z.string(),
      targetProperties: z.array(z.string()),
      approvedScopes: z.array(z.string()),
      installedBy: z.string(),
    })
  )
  .handler(async ({ data }) => {
    const inst = AppMarketplaceService.installApplication(data);
    return { installation: inst };
  });

export const revokeMarketplaceApp = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      installationId: z.string(),
      organizationId: z.string(),
      reason: z.string(),
    })
  )
  .handler(async ({ data }) => {
    const inst = AppMarketplaceService.revokeInstallation(data);
    return { installation: inst };
  });
