// AI HOTEL OS - PHASE 5
// SaaS Multi-Property, Direct Commerce & Loyalty Server Functions
// Fully typed TanStack Start server functions with Zod validation

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  OrganizationService,
  TenantLifecycleService,
  CustomDomainsService,
  WhiteLabelWebsiteService,
  DirectBookingEngineService,
  GuestCrmService,
  LoyaltyEngineService,
  PromotionsService,
  CorporateService,
  TravelAgencyService,
  GroupSalesService,
  MarketingAutomationService,
  AiGrowthAgentService,
  IntegrationMarketplaceService,
  SubscriptionBillingService,
  EnterpriseAnalyticsService,
} from "./saas";

// Seed demo organization & brand if empty
function ensureDemoTenant() {
  const orgs = OrganizationService.listOrganizations();
  if (orgs.length === 0) {
    const org = OrganizationService.createOrganization({
      name: "Grand Horizon Hospitality Group",
      slug: "grand-horizon",
      contactEmail: "admin@grandhorizon.com",
    });

    SubscriptionBillingService.createSubscription({
      organizationId: org.id,
      tier: "ENTERPRISE",
    });

    const brand = OrganizationService.createBrand({
      organizationId: org.id,
      name: "Horizon Luxury Resorts",
      slug: "horizon-luxury",
      brandColors: {
        primary: "#0F766E",
        secondary: "#F59E0B",
      },
    });

    OrganizationService.associatePropertyToBrand({
      propertyId: "prop_horizon_bay",
      brandId: brand.id,
      organizationId: org.id,
    });

    CustomDomainsService.registerDomain({
      organizationId: org.id,
      propertyId: "prop_horizon_bay",
      domain: "book.horizonbayresort.com",
    });

    WhiteLabelWebsiteService.saveDraft({
      organizationId: org.id,
      propertyId: "prop_horizon_bay",
      brandId: brand.id,
      heroHeadline: "Experience Coastal Luxury at Horizon Bay",
      heroSubheadline: "Book direct for guaranteed best rates, complimentary breakfast & loyalty perks.",
      themeTokens: {
        primary: "#0F766E",
        secondary: "#14B8A6",
        background: "#042F2E",
        surface: "#115E59",
      },
    });

    LoyaltyEngineService.configureProgram({
      organizationId: org.id,
      programName: "Horizon Rewards",
      pointsPerDollarSpent: 10,
      centsPerPointRedemption: 1,
    });

    PromotionsService.createCoupon({
      organizationId: org.id,
      code: "WELCOME2026",
      description: "Direct Booking Welcome Discount",
      discountType: "PERCENTAGE",
      discountValue: 15,
      startsAt: "2026-01-01T00:00:00Z",
      expiresAt: "2026-12-31T23:59:59Z",
      maxUses: 500,
    });

    CorporateService.createAccount({
      organizationId: org.id,
      companyName: "Acme Global Technologies",
      code: "ACME-CORP",
      taxIdentifier: "US-EIN-99234812",
      billingAddress: "100 Silicon Way, San Jose, CA",
      authorizedDomains: ["@acme.com"],
      creditLimit: 5000000, // $50,000 in cents
      contactPerson: "Jane Doe",
      contactEmail: "travel@acme.com",
      contactPhone: "+1-408-555-0199",
    });

    // Seed direct guest profile with DPDP consent
    const guest = GuestCrmService.upsertProfile({
      organizationId: org.id,
      firstName: "Alexander",
      lastName: "Wright",
      email: "alex.wright@example.com",
      phone: "+1-555-234-5678",
      sourceChannel: "DIRECT",
      marketingConsent: true,
      consentMethod: "CHECKOUT_OPTIN",
    });

    LoyaltyEngineService.enrollMember({
      organizationId: org.id,
      guestProfileId: guest.id,
      memberNumber: "HR-100234",
    });
  }
}

// ---------------------------------------------------------------- Get Full SaaS Dashboard Data
export const getSaasDashboardData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ organizationId: z.string().optional() }).parse(d ?? {}))
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== "production") ensureDemoTenant();
    const orgs = OrganizationService.listOrganizations();
    const activeOrg = data.organizationId ? orgs.find((o) => o.id === data.organizationId) || orgs[0] : orgs[0];
    const orgId = activeOrg.id;

    const brands = OrganizationService.listBrands(orgId);
    const subscription = SubscriptionBillingService.getSubscription(orgId);
    const domains = CustomDomainsService.listDomains(orgId);
    const websiteConfig = WhiteLabelWebsiteService.getConfig(orgId);
    const loyaltyProgram = LoyaltyEngineService.getProgram(orgId);
    const loyaltyLiability = LoyaltyEngineService.getLiability(orgId);
    const coupons = PromotionsService.listCoupons(orgId);
    const corporateAccounts = CorporateService.listAccounts(orgId);
    const travelAgencies = TravelAgencyService.listAgencies(orgId);
    const campaigns = MarketingAutomationService.listCampaigns(orgId);
    const growthRecs = AiGrowthAgentService.listRecommendations(orgId);
    const availableApps = IntegrationMarketplaceService.listAvailableApps();
    const webhooks = IntegrationMarketplaceService.listWebhooks(orgId);

    // Multi-property demo metrics
    const analytics = EnterpriseAnalyticsService.calculatePortfolioMetrics({
      organizationId: orgId,
      properties: [
        {
          id: "prop_horizon_bay",
          name: "Horizon Bay Resort & Spa",
          directRevenue: 14250000, // $142,500
          otaRevenue: 8500000, // $85,000
          directBookings: 285,
          otaBookings: 170,
        },
        {
          id: "prop_horizon_mountain",
          name: "Horizon Mountain Lodge",
          directRevenue: 9800000, // $98,000
          otaRevenue: 11200000, // $112,000
          directBookings: 196,
          otaBookings: 224,
        },
      ],
    });

    return {
      activeOrg,
      allOrgs: orgs,
      brands,
      subscription,
      domains,
      websiteConfig,
      loyaltyProgram,
      loyaltyLiability,
      coupons,
      corporateAccounts,
      travelAgencies,
      campaigns,
      growthRecs,
      availableApps,
      webhooks,
      analytics,
    };
  });

// ---------------------------------------------------------------- Organization Actions
export const createOrganizationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        name: z.string().min(2),
        slug: z.string().min(2),
        contactEmail: z.string().email(),
        planTier: z.enum(["STARTER", "GROWTH", "ENTERPRISE"]).default("GROWTH"),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const org = OrganizationService.createOrganization({
      name: data.name,
      slug: data.slug,
      contactEmail: data.contactEmail,
    });
    SubscriptionBillingService.createSubscription({
      organizationId: org.id,
      tier: data.planTier,
    });
    return { success: true, org };
  });

export const createBrandFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        name: z.string().min(2),
        slug: z.string().min(2),
        primaryColor: z.string().default("#0F766E"),
        accentColor: z.string().default("#F59E0B"),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const brand = OrganizationService.createBrand(data);
    return { success: true, brand };
  });

// ---------------------------------------------------------------- Custom Domains
export const registerCustomDomainFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        domain: z.string().min(4),
        propertyId: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const customDomain = CustomDomainsService.registerDomain(data);
    return { success: true, customDomain };
  });

export const verifyCustomDomainFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ domainId: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const verified = CustomDomainsService.verifyDomain(data.domainId);
    return { success: true, verified };
  });

// ---------------------------------------------------------------- White Label Website
export const saveWebsiteConfigFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string().optional(),
        brandId: z.string().optional(),
        heroHeadline: z.string(),
        heroSubheadline: z.string(),
        themeTokens: z.record(z.string(), z.string()).optional(),
        customCss: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const config = WhiteLabelWebsiteService.saveDraft(data);
    return { success: true, config };
  });

export const publishWebsiteConfigFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ configId: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const published = WhiteLabelWebsiteService.publish(data.configId);
    return { success: true, published };
  });

// ---------------------------------------------------------------- Direct Booking Engine
export const createBookingQuoteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string(),
        roomCategoryId: z.string(),
        checkInDate: z.string(),
        checkOutDate: z.string(),
        roomsCount: z.number().int().min(1).default(1),
        couponCode: z.string().optional(),
        corporateCode: z.string().optional(),
        travelerEmail: z.string().optional(),
        loyaltyMemberNumber: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const quote = DirectBookingEngineService.createQuote(data);
    return { success: true, quote };
  });

export const confirmDirectBookingFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        quoteId: z.string(),
        guestDetails: z.object({
          firstName: z.string().min(1),
          lastName: z.string().min(1),
          email: z.string().email(),
          phone: z.string().min(6),
        }),
        paymentToken: z.string().min(1),
        marketingOptIn: z.boolean().default(false),
        pointsToRedeem: z.number().int().min(0).default(0),
        idempotencyKey: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const result = DirectBookingEngineService.confirmBooking(data);
    return result;
  });

// ---------------------------------------------------------------- Promotions & Coupons
export const createPromotionCouponFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string().optional(),
        code: z.string().min(2),
        description: z.string().min(2),
        discountType: z.enum(["PERCENTAGE", "FIXED_AMOUNT"]),
        discountValue: z.number().int().positive(),
        startsAt: z.string(),
        expiresAt: z.string(),
        maxUses: z.number().int().positive().default(1000),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const coupon = PromotionsService.createCoupon(data);
    return { success: true, coupon };
  });

// ---------------------------------------------------------------- Corporate Portals
export const createCorporateAccountFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        companyName: z.string().min(2),
        code: z.string().min(2),
        taxIdentifier: z.string().min(2),
        billingAddress: z.string().min(5),
        authorizedDomains: z.array(z.string()).min(1),
        creditLimit: z.number().int().positive(),
        contactPerson: z.string().min(2),
        contactEmail: z.string().email(),
        contactPhone: z.string().min(6),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const account = CorporateService.createAccount(data);
    return { success: true, account };
  });

// ---------------------------------------------------------------- Marketing Automation
export const createMarketingCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string().optional(),
        name: z.string().min(2),
        channel: z.enum(["EMAIL", "SMS", "WHATSAPP"]).default("EMAIL"),
        audienceFilter: z.object({
          loyaltyTier: z.string().optional(),
          minStays: z.number().optional(),
          guestType: z.enum(["DIRECT", "CORPORATE", "ALL_OPTED_IN"]).default("ALL_OPTED_IN"),
        }),
        contentSubject: z.string().min(2),
        contentBody: z.string().min(5),
        createdBy: z.string().default("Marketing Lead"),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const campaign = MarketingAutomationService.createCampaign(data);
    return { success: true, campaign };
  });

export const approveMarketingCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        campaignId: z.string(),
        approverUserId: z.string().default("General Manager"),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const campaign = MarketingAutomationService.approveCampaign(data.campaignId, data.approverUserId);
    return { success: true, campaign };
  });

export const executeMarketingCampaignFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ campaignId: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const result = MarketingAutomationService.executeCampaign(data.campaignId);
    return { success: true, result };
  });

// ---------------------------------------------------------------- AI Growth Agent
export const generateGrowthPlanFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string().optional(),
        channelMix: z.object({
          directRevenue: z.number().int().default(14250000),
          otaRevenue: z.number().int().default(8500000),
          avgOtaCommissionRate: z.number().default(0.18),
          abandonedQuotesCount: z.number().int().default(12),
        }),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const recommendations = AiGrowthAgentService.generateGrowthPlan(data);
    return { success: true, recommendations };
  });

export const reviewGrowthRecommendationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        recommendationId: z.string(),
        decision: z.enum(["APPROVED", "REJECTED"]),
        reviewedBy: z.string().default("Commercial Director"),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const updated = AiGrowthAgentService.reviewRecommendation(data.recommendationId, data.decision, data.reviewedBy);
    return { success: true, updated };
  });

// ---------------------------------------------------------------- Integration Marketplace
export const installIntegrationAppFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        propertyId: z.string().optional(),
        appId: z.string(),
        grantedScopes: z.array(z.string()),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const installation = IntegrationMarketplaceService.installApp(data);
    return { success: true, installation };
  });

export const registerWebhookFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        organizationId: z.string(),
        targetUrl: z.string().url(),
        eventTypes: z.array(z.string()).min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    const webhook = IntegrationMarketplaceService.registerWebhook(data);
    return { success: true, webhook };
  });
