// AI HOTEL OS — PHASE 18
// Typed Server Functions with Zod Validation for Global Hospitality App Marketplace & Developer Ecosystem

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  developerPublisherRegistry,
  appManifestEngine,
  compatibilityPolicyEngine,
  appInstallationSaga,
  oauthPermissionsEngine,
  extensionRuntimeEngine,
  webhookEventRouter,
  appSecurityReviewGate,
  marketplaceCommerceSettlement,
  appReliabilityGovernance,
  marketplaceAIAssistant,
  referenceAppInsights,
  AppManifest,
} from './ecosystem';

// Seed initial marketplace catalog with the official reference app
function seedInitialMarketplaceCatalog() {
  const existingPub = developerPublisherRegistry.getPublisher('pub_hoteljoy_official');
  if (!existingPub) {
    developerPublisherRegistry.registerPublisher({
      id: 'pub_hoteljoy_official',
      legalName: 'HotelJoy Technologies Inc.',
      publisherClass: 'HOTEL_TECHNOLOGY_VENDOR',
      contactEmail: 'ecosystem@hoteljoy.ai',
      agreementsAccepted: true,
      mfaEnforced: true,
    });
    developerPublisherRegistry.verifyPublisher('pub_hoteljoy_official', 'sys_admin');
  }

  const manifest = referenceAppInsights.getManifest();
  if (!appManifestEngine.getManifest(manifest.appId, manifest.appVersion)) {
    appManifestEngine.registerManifest(manifest);
    // Auto-approve reference app
    appSecurityReviewGate.submitForReview({
      submissionId: 'rev_ref_app_001',
      manifest,
    });
    appSecurityReviewGate.approveSubmission({
      submissionId: 'rev_ref_app_001',
      reviewerId: 'sys_admin_sec',
      certificationBadge: 'INTERNAL_MARKETPLACE_REVIEW',
    });
  }
}

// Ensure seeded on server startup
if (process.env.NODE_ENV !== 'production') seedInitialMarketplaceCatalog();

/**
 * 1. Developer Publisher Management
 */
export const registerPublisherFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string().min(1),
      legalName: z.string().min(2),
      publisherClass: z.enum([
        'INDEPENDENT_DEVELOPER',
        'SOFTWARE_COMPANY',
        'HOTEL_TECHNOLOGY_VENDOR',
        'APP_INTEGRATION_PROVIDER',
        'IMPLEMENTATION_PARTNER',
        'APP_DISTRIBUTOR_WHERE_APPROVED',
      ]),
      contactEmail: z.string().email(),
      mfaEnforced: z.boolean().default(true),
      agreementsAccepted: z.boolean().default(true),
    })
  )
  .handler(async ({ data }) => {
    return developerPublisherRegistry.registerPublisher(data);
  });

export const getPublisherFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ publisherId: z.string() }))
  .handler(async ({ data }) => {
    const pub = developerPublisherRegistry.getPublisher(data.publisherId);
    if (!pub) throw new Error(`Publisher not found: ${data.publisherId}`);
    return pub;
  });

export const listPublishersFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return developerPublisherRegistry.listPublishers();
  });

/**
 * 2. App Manifest & Catalog
 */
export const registerManifestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      manifest: z.any(), // Validated thoroughly inside AppManifestEngine
    })
  )
  .handler(async ({ data }) => {
    return appManifestEngine.registerManifest(data.manifest as AppManifest);
  });

export const listCatalogAppsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      category: z.string().optional(),
      region: z.string().optional(),
    }).optional()
  )
  .handler(async ({ data }) => {
    return appManifestEngine.listPublishedApps({
      category: data?.category,
      region: data?.region,
    });
  });

export const getAppManifestFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      version: z.string(),
    })
  )
  .handler(async ({ data }) => {
    const manifest = appManifestEngine.getManifest(data.appId, data.version);
    if (!manifest) throw new Error(`App manifest not found: ${data.appId} v${data.version}`);
    return manifest;
  });

/**
 * 3. Compatibility & Release Policy
 */
export const checkCompatibilityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      version: z.string(),
      tenantId: z.string(),
      tenantEnabledModules: z.array(z.string()),
      tenantRegion: z.string(),
      platformVersion: z.string(),
      hasActivePhase15GateToken: z.boolean().optional(),
    })
  )
  .handler(async ({ data }) => {
    const manifest = appManifestEngine.getManifest(data.appId, data.version);
    if (!manifest) throw new Error(`App manifest not found: ${data.appId} v${data.version}`);
    return compatibilityPolicyEngine.evaluateCompatibility({
      manifest,
      tenantId: data.tenantId,
      tenantEnabledModules: data.tenantEnabledModules,
      tenantRegion: data.tenantRegion,
      platformVersion: data.platformVersion,
      hasActivePhase15GateToken: data.hasActivePhase15GateToken,
    });
  });

/**
 * 4. App Installation Saga
 */
export const installAppSagaFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string(),
      tenantId: z.string(),
      propertyScope: z.array(z.string()),
      appId: z.string(),
      version: z.string(),
      idempotencyKey: z.string(),
      requestedScopes: z.array(z.string()),
      isCompatible: z.boolean(),
    })
  )
  .handler(async ({ data }) => {
    return appInstallationSaga.initiateInstallation(data);
  });

export const getInstallationStatusFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ installationId: z.string() }))
  .handler(async ({ data }) => {
    const status = appInstallationSaga.getInstallation(data.installationId);
    if (!status) throw new Error(`Installation not found: ${data.installationId}`);
    return status;
  });

export const listInstalledAppsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ tenantId: z.string() }))
  .handler(async ({ data }) => {
    return appInstallationSaga.listInstallationsForTenant(data.tenantId);
  });

export const uninstallAppFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      installationId: z.string(),
      initiatedBy: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return appInstallationSaga.uninstallApp(data.installationId);
  });

/**
 * 5. OAuth & Permissions
 */
export const createOAuthClientFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      redirectUris: z.array(z.string().url()),
      supportedGrantTypes: z.array(z.string()).default(['authorization_code', 'refresh_token']),
    })
  )
  .handler(async ({ data }) => {
    return oauthPermissionsEngine.registerClient(data);
  });

/**
 * 6. UI Extension Runtime
 */
export const authorizeExtensionHostFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      frameUrl: z.string().url(),
      tenantId: z.string(),
      propertyId: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return extensionRuntimeEngine.authorizeHostSession(data);
  });

/**
 * 7. Security Review Gate
 */
export const submitSecurityReviewFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      reviewId: z.string(),
      appId: z.string(),
      manifestVersion: z.string(),
      submittedBy: z.string(),
    })
  )
  .handler(async ({ data }) => {
    const manifest = appManifestEngine.getManifest(data.appId, data.manifestVersion);
    if (!manifest) throw new Error(`App manifest not found: ${data.appId} v${data.manifestVersion}`);
    return appSecurityReviewGate.submitForReview({
      submissionId: data.reviewId,
      manifest,
    });
  });

export const listReviewsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return appSecurityReviewGate.listReviews();
  });

/**
 * 8. Commerce & Settlements
 */
export const getSettlementStatementsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ publisherId: z.string() }))
  .handler(async ({ data }) => {
    return marketplaceCommerceSettlement.listStatementsForPublisher(data.publisherId);
  });

export const createSubscriptionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string(),
      installationId: z.string(),
      appId: z.string(),
      tenantId: z.string(),
      planType: z.enum(['FREE', 'MONTHLY_FLAT', 'PER_ROOM', 'USAGE_BASED']),
      roomCount: z.number().optional(),
      baseRateMinor: z.number().optional(),
    })
  )
  .handler(async ({ data }) => {
    return marketplaceCommerceSettlement.createSubscription(data);
  });

/**
 * 9. Reliability & Emergency Suspensions
 */
export const getAppReliabilityStatusFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ appId: z.string() }))
  .handler(async ({ data }) => {
    return appReliabilityGovernance.getAppTelemetry(data.appId);
  });

export const setEmergencySuspensionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      appId: z.string(),
      level: z.enum(['LEVEL_1_WARNING', 'LEVEL_2_THROTTLED', 'LEVEL_3_APP_SUSPENDED', 'LEVEL_4_PUBLISHER_BANNED']),
      reason: z.string(),
      actionBy: z.string(),
    })
  )
  .handler(async ({ data }) => {
    return appReliabilityGovernance.setSuspensionLevel(data.appId, data.level, data.reason, data.actionBy);
  });

/**
 * 10. Marketplace AI Assistant
 */
export const queryMarketplaceAIFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      sessionId: z.string(),
      role: z.enum([
        'app_recommender',
        'manifest_validator_copilot',
        'security_review_assistant',
        'compatibility_advisor',
        'scope_explainer',
        'webhook_debugger',
        'sandbox_scenario_generator',
        'settlement_reconciler',
        'api_usage_optimizer',
        'suspension_triage_bot',
        'migration_planner',
        'partner_tier_evaluator',
        'documentation_curator',
        'governance_compliance_auditor',
      ]),
      prompt: z.string(),
      actorId: z.string(),
      tenantId: z.string().optional(),
    })
  )
  .handler(async ({ data }) => {
    marketplaceAIAssistant.startSession({
      sessionId: data.sessionId,
      role: data.role,
      actorId: data.actorId,
      tenantId: data.tenantId,
    });

    return marketplaceAIAssistant.processPrompt({
      sessionId: data.sessionId,
      prompt: data.prompt,
    });
  });

/**
 * 11. Reference Application Insights
 */
export const getReferenceAppInsightsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      tenantId: z.string(),
      propertyId: z.string(),
      approvedScopes: z.array(z.string()),
    })
  )
  .handler(async ({ data }) => {
    return referenceAppInsights.getOperationsReport(data);
  });
