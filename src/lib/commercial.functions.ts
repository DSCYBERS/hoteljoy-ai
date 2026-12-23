// AI HOTEL OS — PHASE 17
// Typed Server Functions with Zod Validation for Global Hotel Commercial Growth,
// Enterprise Sales & Partner Network OS

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  hotelMarketRegistry,
  accountIdentityGraph,
  leadQualificationEngine,
  outreachComplianceEngine,
  crmOpportunityPipeline,
  productCapabilityTruth,
  solutionEngineeringEngine,
  syntheticDemoCloud,
  cpqDealDeskEngine,
  contractLifecycleManager,
  customerActivationBridge,
  commercialPartnerNetwork,
  revenueOperationsEngine,
  salesAiGovernanceEngine,
} from './commercial';

// 1. Hotel Market Intelligence
export const ingestHotelMarketRecordFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      propertyName: z.string().min(2),
      officialWebsite: z.string().optional(),
      city: z.string().min(1),
      country: z.string().min(2),
      category: z.enum(['BOUTIQUE', 'INDEPENDENT', 'RESORT', 'CHAIN_AFFILIATED', 'BUSINESS', 'LUXURY']),
      evidencedRoomCount: z.number().optional(),
      chainOrBrandName: z.string().optional(),
      managementCompanyName: z.string().optional(),
      evidenceSource: z.enum(['OFFICIAL_WEBSITE', 'PUBLIC_REGISTRY', 'HOSPITALITY_ASSOCIATION', 'INBOUND_FORM', 'PARTNER_REFERRAL', 'DIRECT_INTRODUCTION']),
      evidenceUrl: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return hotelMarketRegistry.ingestHotelRecord(data);
  });

export const listHotelMarketRecordsFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return hotelMarketRegistry.listRecords();
  });

// 2. Account Identity Graph & Deduplication
export const createCommercialAccountFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      legalName: z.string().min(2),
      tradeName: z.string().optional(),
      accountType: z.enum(['HOTEL_PROPERTY', 'HOTEL_BRAND', 'HOTEL_CHAIN', 'MANAGEMENT_COMPANY', 'PROPERTY_OWNER', 'LEGAL_CUSTOMER', 'PROCUREMENT_ENTITY', 'SAAS_CUSTOMER_ORGANIZATION']),
      corporateTaxId: z.string().optional(),
      primaryDomain: z.string().optional(),
      country: z.string().min(2),
      city: z.string().min(1),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return accountIdentityGraph.createAccount(data);
  });

export const evaluateDuplicateAccountFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      legalName: z.string(),
      primaryDomain: z.string().optional(),
      corporateTaxId: z.string().optional(),
      country: z.string(),
      city: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return accountIdentityGraph.evaluateDuplicate(data);
  });

// 3. Lead Qualification
export const qualifyLeadFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      leadId: z.string(),
      reviewerId: z.string(),
      criteria: z.object({
        evidencedRooms: z.number().optional(),
        category: z.enum(['BOUTIQUE', 'INDEPENDENT', 'RESORT', 'CHAIN_AFFILIATED', 'BUSINESS', 'LUXURY']),
        hasLegacyPms: z.boolean(),
        needsOtaChannelManager: z.boolean(),
        needsDirectBooking: z.boolean(),
        budgetConfirmed: z.boolean(),
        purchaseHorizonMonths: z.number().optional(),
        hasDedicatedGeneralManagerOrOwnerContact: z.boolean(),
      }),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return leadQualificationEngine.qualifyLead(data.leadId, data.criteria, data.reviewerId);
  });

// 4. Outreach Compliance & Suppression
export const evaluateOutreachEligibilityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      recipientEmail: z.string().optional(),
      recipientPhone: z.string().optional(),
      jurisdiction: z.string(),
      subscriberType: z.enum(['CORPORATE', 'INDIVIDUAL_SOLE_TRADER', 'UNKNOWN']),
      channel: z.enum(['EMAIL', 'SMS', 'PHONE']),
      hasExplicitOptInConsent: z.boolean(),
      templateHasPostalAddress: z.boolean(),
      templateHasOptOutLink: z.boolean(),
      senderIdRegistered: z.boolean().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return outreachComplianceEngine.evaluateOutreachEligibility(data);
  });

// 5. CRM Opportunity Pipeline
export const createOpportunityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      accountId: z.string(),
      opportunityName: z.string(),
      ownerId: z.string(),
      currency: z.string().default('USD'),
      contractTermMonths: z.number().default(12),
      closeDateTarget: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return crmOpportunityPipeline.createOpportunity(data);
  });

export const transitionOpportunityStageFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      targetStage: z.enum([
        'NEW', 'QUALIFYING', 'QUALIFIED', 'DISCOVERY_SCHEDULED', 'DISCOVERY_COMPLETED',
        'DEMO_SCHEDULED', 'DEMO_COMPLETED', 'SOLUTION_REVIEW', 'PROPOSAL_DRAFT',
        'PROPOSAL_SENT', 'NEGOTIATION', 'LEGAL_REVIEW', 'CONTRACT_PENDING',
        'CLOSED_WON', 'CLOSED_LOST', 'ON_HOLD'
      ]),
      expectedVersion: z.number(),
      actorId: z.string(),
      lossReason: z.string().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return crmOpportunityPipeline.transitionStage(data);
  });

// 6. Capability Truth & Solution Fit
export const evaluateSolutionFitFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      opportunityId: z.string(),
      targetRegion: z.string(),
      requirements: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          capabilityId: z.string().optional(),
          customIntegration: z.string().optional(),
        })
      ),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return solutionEngineeringEngine.evaluateSolutionFit(data);
  });

// 7. Synthetic Demo Cloud
export const provisionDemoSessionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      sessionId: z.string(),
      templateType: z.enum(['BOUTIQUE_30', 'INDEPENDENT_80', 'RESORT_200', 'MULTI_PROPERTY_GROUP']),
      prospectAccountId: z.string(),
      assignedSalesRepId: z.string(),
      durationHours: z.number().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return syntheticDemoCloud.provisionDemoSession(data);
  });

// 8. CPQ & Deal Desk
export const calculateQuoteFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      opportunityId: z.string(),
      roomCount: z.number(),
      propertyCount: z.number().optional(),
      selectedModules: z.array(z.string()),
      currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).optional(),
      billingFrequency: z.enum(['MONTHLY', 'ANNUAL_UPFRONT', 'MULTI_YEAR_UPFRONT']).optional(),
      contractTermMonths: z.number().optional(),
      appliedDiscountPercentage: z.number().optional(),
      implementationDays: z.number().optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return cpqDealDeskEngine.calculateQuote(data);
  });

export const approveQuoteFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      quoteId: z.string(),
      approverId: z.string(),
      approverRole: z.enum(['SALES_REP', 'SALES_DIRECTOR', 'REVOPS_FINANCE', 'EXECUTIVE_CCO']),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return cpqDealDeskEngine.approveQuote(data);
  });

// 9. Contract Lifecycle
export const createContractDraftFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      opportunityId: z.string(),
      quoteId: z.string(),
      legalCustomerEntity: z.string(),
      authorizedSignerEmail: z.string().email(),
      mrrMinor: z.number(),
      arrMinor: z.number(),
      termMonths: z.number(),
      billingFrequency: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return contractLifecycleManager.createContractDraft(data);
  });

// 10. Customer Activation Bridge
export const submitActivationHandoffFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      handoffId: z.string(),
      opportunityId: z.string(),
      idempotencyKey: z.string(),
      customerLegalEntity: z.string(),
      contractId: z.string(),
      approvedQuoteId: z.string(),
      isContractFullyExecuted: z.boolean(),
      subscriptionTier: z.enum(['STANDARD', 'PREMIUM', 'ENTERPRISE']),
      purchasedModules: z.array(z.string()),
      propertyCount: z.number(),
      roomQuotaRequested: z.number(),
      targetRegion: z.string(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return customerActivationBridge.submitActivationHandoff(data);
  });

// 11. Commercial Partner Network
export const submitPartnerReferralFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z.object({
      id: z.string(),
      partnerId: z.string(),
      prospectAccountId: z.string(),
      introductionEvidenceUrl: z.string().optional(),
      prospectSignatoryEmail: z.string().optional(),
      partnerOfficerEmails: z.array(z.string()).optional(),
    }).parse(d)
  )
  .handler(async ({ data }) => {
    return commercialPartnerNetwork.submitReferral(data);
  });

// 12. Revenue Operations & Analytics
export const getRevenueOperationsSnapshotFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return revenueOperationsEngine.computeCommercialSnapshot([]);
  });
