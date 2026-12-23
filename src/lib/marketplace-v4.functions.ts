// AI HOTEL OS — PHASE 8 V4
// Typed Server Functions with Zod Validation for Global Hospitality Integration Platform

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  developerTrustPlatform,
  policyConsentEngine,
  oauthHardenedServer,
  apiGatewayV4,
  cloudeventsEngine,
  hardwareGateway,
  multiLedgerBilling,
  aiAgentSandbox,
  globalOperationsCenter
} from './marketplace-v4';

function seedDemoMarketplaceV4Data() {
  const tenantId = 'tenant_grand_horizon';
  const propertyId = 'prop_horizon_bay';

  if (developerTrustPlatform.listApplications().length === 0) {
    // 1. Register Developer Organization
    const devOrg = developerTrustPlatform.registerDeveloper({
      companyName: 'HyperGuest Connectivity Labs',
      contactEmail: 'security@hyperguest.io',
      ownerUserId: 'user_dev_owner',
      websiteUrl: 'https://hyperguest.io'
    });
    developerTrustPlatform.setVerificationStatus(devOrg.id, 'VERIFIED');

    // Add developer member with MFA
    developerTrustPlatform.addMember({
      orgId: devOrg.id,
      userId: 'user_dev_01',
      email: 'lead.dev@hyperguest.io',
      role: 'ADMIN',
      mfaEnabled: true
    });

    // 2. Register Application 1: HyperGuest Smart Door Locks & Digital Key
    const app1 = developerTrustPlatform.createApplication({
      developerOrgId: devOrg.id,
      name: 'HyperGuest Smart Keycards & Locks',
      slug: 'hyperguest-smart-locks',
      shortDescription: 'Physical door lock integration with dormakaba, ASSA ABLOY, and Salto bridges.',
      category: 'HARDWARE_LOCKS',
      pricingModel: 'FLAT_MONTHLY',
      monthlyPriceCents: 15000,
      initialManifest: {
        versionNumber: '1.0.0',
        requestedScopes: ['hardware.doorlock:write', 'reservations:read'],
        requestedEvents: ['hardware.command.executed', 'reservation.checked_in'],
        redirectUris: ['https://hyperguest.io/oauth/callback', 'http://localhost:3000/callback'],
        dataPurpose: 'Keycard issuance and room access synchronization.',
        dataRegionBoundary: 'GLOBAL',
      }
    });
    developerTrustPlatform.transitionAppStatus(app1.id, 'PUBLISHED', 'admin');

    // 3. Register Application 2: Agentic Revenue & Pricing Optimizer
    const app2 = developerTrustPlatform.createApplication({
      developerOrgId: devOrg.id,
      name: 'OmniYield AI Autonomous Revenue Optimizer',
      slug: 'omniyield-ai-optimizer',
      shortDescription: 'Real-time dynamic pricing agent with human-in-the-loop financial governance.',
      category: 'REVENUE_INTELLIGENCE',
      pricingModel: 'FLAT_MONTHLY',
      monthlyPriceCents: 22000,
      initialManifest: {
        versionNumber: '1.0.0',
        requestedScopes: ['rates:read', 'rates:write', 'reservations:read'],
        requestedEvents: ['reservation.created', 'nightly_audit.completed'],
        redirectUris: ['https://omniyield.ai/oauth/callback'],
        dataPurpose: 'Dynamic pricing curve computation and yield optimization.',
        dataRegionBoundary: 'EU_ONLY',
      }
    });
    developerTrustPlatform.transitionAppStatus(app2.id, 'PUBLISHED', 'admin');

    // Register AI Sandbox Extension for app2
    aiAgentSandbox.registerExtension({
      appId: app2.id,
      extensionName: 'OmniYield Dynamic Rate Engine',
      llmProvider: 'GEMINI_PRO',
      dataProcessingRegion: 'EU',
      allowedTools: ['fetch_occupancy_matrix', 'calculate_optimal_adr', 'update_live_rates'],
      sensitiveTools: ['update_live_rates'],
      executionBudget: {
        maxSteps: 5,
        timeoutSeconds: 15
      },
      isActive: true
    });

    // 4. Install App 1 for Tenant
    policyConsentEngine.installApplication({
      organizationId: tenantId,
      appId: app1.id,
      targetProperties: [propertyId],
      approvedScopes: ['hardware.doorlock:write', 'reservations:read'],
      purpose: 'Room keycard encoding',
      installedBy: 'mgr_horizon_01'
    });

    // 5. Register Hardware Bridge for Property
    hardwareGateway.registerBridge({
      propertyId,
      bridgeType: 'DORMAKABA_AMBASSADOR',
      mtlsClientCertFingerprint: 'SHA256:7B:3F:8A:22:91:EE:54:19:AA:03:CC:88:99:FF:01:23',
      firmwareVersion: '3.4.1-rc2'
    });

    hardwareGateway.registerDevice({
      deviceId: 'enc_frontdesk_01',
      propertyId,
      deviceType: 'DOOR_LOCK_ENCODER',
      state: 'READY'
    });

    // 6. Record sample revenue postings
    multiLedgerBilling.postTransaction({
      ledgerType: 'HOTEL_GUEST_REVENUE',
      organizationId: tenantId,
      amountCents: 24500,
      currency: 'EUR',
      referenceId: 'res_sample_402'
    });

    multiLedgerBilling.postTransaction({
      ledgerType: 'MARKETPLACE_APP_REVENUE',
      organizationId: tenantId,
      developerOrgId: devOrg.id,
      amountCents: 15000,
      currency: 'EUR',
      referenceId: `sub_${app1.id}`
    });

    multiLedgerBilling.generatePartnerSettlement({
      developerOrgId: devOrg.id,
      appId: app1.id,
      grossAppRevenueCents: 15000,
      currency: 'EUR',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30'
    });

    // Run certification for app1
    globalOperationsCenter.runPartnerCertification(app1.id);
  }
}

export const getMarketplaceV4Overview = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  if (process.env.NODE_ENV !== 'production') seedDemoMarketplaceV4Data();
  const tenantId = 'tenant_grand_horizon';
  const propertyId = 'prop_horizon_bay';

  const apps = developerTrustPlatform.listApplications();
  const devOrg = developerTrustPlatform.listApplications()[0]?.developerOrgId;
  const dev = devOrg ? developerTrustPlatform.getOrganization(devOrg) : undefined;
  const developers = dev ? [dev] : [];
  const installations = policyConsentEngine.listInstallations(tenantId);
  const bridges = hardwareGateway.listBridges(propertyId);
  const metrics = globalOperationsCenter.getFleetHealthMetrics();
  const pendingApprovals = aiAgentSandbox.listPendingApprovals();
  const emergencyLogs = globalOperationsCenter.getEmergencyAuditLogs();
  const ledgers = {
    guestRevenue: multiLedgerBilling.getBalance('HOTEL_GUEST_REVENUE', tenantId),
    marketplaceRevenue: multiLedgerBilling.getBalance('MARKETPLACE_APP_REVENUE', tenantId),
    partnerSettlements: multiLedgerBilling.listSettlements()
  };

  return {
    tenantId,
    propertyId,
    apps,
    developers,
    installations,
    bridges,
    metrics,
    pendingApprovals,
    emergencyLogs,
    ledgers
  };
});

export const installApplicationV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      tenantId: z.string(),
      allowedProperties: z.array(z.string()),
      grantedScopes: z.array(z.string()),
      consentApprovedByUserId: z.string()
    })
  )
  .handler(async ({ data }) => {
    const inst = policyConsentEngine.installApplication({
      organizationId: data.tenantId,
      appId: data.appId,
      targetProperties: data.allowedProperties,
      approvedScopes: data.grantedScopes,
      purpose: 'Standard integration install',
      installedBy: data.consentApprovedByUserId
    });
    return { installation: inst };
  });

export const revokeApplicationV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      installationId: z.string(),
      hotelId: z.string()
    })
  )
  .handler(async ({ data }) => {
    const inst = policyConsentEngine.revokeInstallation({
      installationId: data.installationId,
      organizationId: data.hotelId,
      reason: 'Revoked via dashboard'
    });
    return { installation: inst };
  });

export const evaluateAiActionV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      sessionId: z.string(),
      hotelId: z.string(),
      hotelRegion: z.enum(['EU', 'US', 'APAC']),
      toolName: z.string(),
      toolArguments: z.record(z.string(), z.any()),
      approvalId: z.string().optional()
    })
  )
  .handler(async ({ data }) => {
    const result = aiAgentSandbox.evaluateToolExecution(data);
    return { result };
  });

export const reviewAiApprovalV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      approvalId: z.string(),
      action: z.enum(['APPROVE', 'REJECT']),
      reviewerUserId: z.string(),
      rejectionReason: z.string().optional()
    })
  )
  .handler(async ({ data }) => {
    if (data.action === 'APPROVE') {
      const approval = aiAgentSandbox.approveAction(data.approvalId, data.reviewerUserId);
      return { approval };
    } else {
      const approval = aiAgentSandbox.rejectAction(data.approvalId, data.reviewerUserId, data.rejectionReason || 'Rejected by operator');
      return { approval };
    }
  });

export const dispatchTestCloudEventV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      tenantId: z.string(),
      propertyId: z.string(),
      eventType: z.string(),
      data: z.record(z.string(), z.any())
    })
  )
  .handler(async ({ data }) => {
    const app = developerTrustPlatform.getApplication(data.appId);
    if (!app) {
      throw new Error(`Application ${data.appId} does not exist.`);
    }

    const subId = cloudeventsEngine.registerSubscription({
      appId: app.id,
      targetUrl: 'https://webhook.site/demo-endpoint',
      secretKey: app.webhookSigningSecret,
      subscribedEvents: [data.eventType]
    });

    const evt = cloudeventsEngine.createCloudEvent(
      `/tenants/${data.tenantId}/properties/${data.propertyId}`,
      data.eventType,
      data.data
    );

    const delivery = cloudeventsEngine.dispatchCloudEvent({
      subscriptionId: subId,
      cloudEvent: evt
    });

    return { delivery };
  });

export const runCertificationV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string()
    })
  )
  .handler(async ({ data }) => {
    const cert = globalOperationsCenter.runPartnerCertification(data.appId);
    return { certification: cert };
  });

export const emergencyControlV4 = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      action: z.enum(['PAUSE_APPLICATION', 'RESUME_APPLICATION', 'REVOKE_INSTALLATION', 'SUSPEND_DEVELOPER']),
      targetId: z.string(),
      reason: z.string(),
      operatorId: z.string(),
      hotelId: z.string().optional()
    })
  )
  .handler(async ({ data }) => {
    if (data.action === 'PAUSE_APPLICATION') {
      const log = globalOperationsCenter.pauseApplication(data.targetId, data.reason, data.operatorId);
      return { log };
    } else if (data.action === 'RESUME_APPLICATION') {
      const log = globalOperationsCenter.resumeApplication(data.targetId, data.reason, data.operatorId);
      return { log };
    } else if (data.action === 'SUSPEND_DEVELOPER') {
      const log = globalOperationsCenter.suspendDeveloper(data.targetId, data.reason, data.operatorId);
      return { log };
    } else {
      const log = globalOperationsCenter.revokeTenantInstallation(data.targetId, data.hotelId || 'default', data.reason, data.operatorId);
      return { log };
    }
  });
