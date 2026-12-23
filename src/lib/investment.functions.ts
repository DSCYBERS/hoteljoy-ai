// AI HOTEL OS — PHASE 21
// Typed Server Functions with Zod Validation for Global Hospitality Investment Intelligence & Expansion Cloud

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  opportunityRegistry,
  confidentialDealRoom,
  dueDiligenceEngine,
  financialUnderwritingEngine,
  valuationEngine,
  developmentRenovationStudio,
  scenarioSensitivityLab,
  portfolioCapitalOptimizer,
  investmentCommitteeEngine,
  transactionMilestoneTracker,
  aiInvestmentCouncil,
  assetManagementTracker,
  setupSyntheticProjectHorizon,
} from './investment';

// Ensure synthetic pilot "Project Horizon" is initialized
let isInitialized = false;
function ensureInvestmentInitialized() {
  if (!isInitialized) {
    setupSyntheticProjectHorizon();
    isInitialized = true;
  }
}
if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();

/**
 * 1. Get Investment Overview (High-level summary of pipeline, capital, and active deals)
 */
export const getInvestmentOverviewFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        pipelineStage: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async () => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    const opportunities = opportunityRegistry.listOpportunities();
    const dealId = 'deal_project_horizon_001';
    const horizonDealRoom = confidentialDealRoom.getDealRoom('room_horizon_001');
    const horizonValuation = valuationEngine.getValuation(dealId);
    const horizonLifecycle = transactionMilestoneTracker.getLifecycle(dealId);
    const horizonReview = aiInvestmentCouncil.getReview(dealId);

    const totalPipelineValue = opportunities.reduce(
      (sum, opp) => sum + (opp.estimatedAcquisitionPriceUsd ?? 0),
      0
    );

    return {
      totalPipelineValue,
      activeOpportunityCount: opportunities.length,
      opportunities,
      featuredDeal: {
        dealId,
        dealName: 'Project Horizon — 150 Key Upscale Acquisition',
        roomCount: 150,
        dealRoom: horizonDealRoom,
        valuation: horizonValuation,
        lifecycle: horizonLifecycle,
        aiCouncilReview: horizonReview,
      },
    };
  });

/**
 * 2. List Investment Opportunities
 */
export const listOpportunitiesFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        stage: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return opportunityRegistry.listOpportunities(data.stage as any);
  });

/**
 * 3. Create Opportunity
 */
export const createOpportunityFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        opportunityId: z.string().min(1),
        propertyName: z.string().min(1),
        propertyCode: z.string().min(1),
        market: z.string().min(1),
        address: z.string().min(1),
        roomCount: z.number().int().positive(),
        targetAssetClass: z.enum(['LUXURY', 'UPSCALE', 'MIDSCALE', 'ECONOMY', 'EXTENDED_STAY']),
        investmentType: z.enum(['ACQUISITION_AND_REPOSITION', 'NEW_DEVELOPMENT', 'ADAPTIVE_REUSE', 'MANAGEMENT_CONTRACT_TAKEOVER', 'FRANCHISE_EXPANSION']),
        estimatedAcquisitionPriceUsd: z.number().positive(),
        sponsorEntity: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return opportunityRegistry.createOpportunity(data);
  });

/**
 * 4. Get Confidential Deal Room Details
 */
export const getDealRoomFn = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        dealRoomId: z.string().min(1),
        userId: z.string().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    const room = confidentialDealRoom.getDealRoom(data.dealRoomId);
    if (!room) {
      throw new Error(`Deal room ${data.dealRoomId} not found`);
    }

    const isAccessGranted = data.userId
      ? confidentialDealRoom.verifyAccess(data.dealRoomId, data.userId)
      : true;

    return {
      dealRoom: room,
      isAccessGranted,
    };
  });

/**
 * 5. Calculate USALI 12th Edition Underwriting Model
 */
export const calculateUnderwritingModelFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        dealId: z.string().min(1),
        propertyCode: z.string().min(1),
        roomCount: z.number().int().positive(),
        holdingPeriodYears: z.number().int().min(1).max(20),
        purchasePrice: z.number().positive(),
        acquisitionClosingCosts: z.number().nonnegative(),
        immediatePipCapitalExpense: z.number().nonnegative(),
        operationalWorkingCapital: z.number().nonnegative(),
        stabilizedOccupancy: z.number().min(0.1).max(1.0),
        baselineAdr: z.number().positive(),
        annualAdrGrowthRate: z.number(),
        annualInflationRate: z.number(),
        foodAndBeverageRevPor: z.number().nonnegative(),
        otherOperatedRevPor: z.number().nonnegative(),
        roomsExpenseRatio: z.number().min(0).max(1),
        foodAndBeverageExpenseRatio: z.number().min(0).max(1),
        otherOperatedExpenseRatio: z.number().min(0).max(1),
        administrativeGeneralExpenseRatio: z.number().min(0).max(1),
        salesAndMarketingExpenseRatio: z.number().min(0).max(1),
        propertyOperationsAndMaintenanceRatio: z.number().min(0).max(1),
        utilitiesExpenseRatio: z.number().min(0).max(1),
        baseManagementFeeRatio: z.number().min(0).max(1),
        incentiveManagementFeeRatio: z.number().min(0).max(1),
        propertyTaxesAndInsuranceAnnual: z.number().nonnegative(),
        ffeReserveContributionRatio: z.number().min(0).max(0.15),
        exitCapRate: z.number().positive(),
        costOfSalePct: z.number().min(0).max(0.10),
        discountRate: z.number().positive(),
        yearsToStabilization: z.number().int().nonnegative().optional(),
        debtFinancing: z
          .object({
            loanAmount: z.number().positive(),
            annualInterestRate: z.number().positive(),
            amortizationYears: z.number().int().positive(),
            loanTermYears: z.number().int().positive(),
            interestOnlyMonths: z.number().int().nonnegative(),
            originationFeesPct: z.number().nonnegative(),
            lenderName: z.string().min(1),
          })
          .optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return financialUnderwritingEngine.calculateModel(data);
  });

/**
 * 6. Calculate Multi-Methodology Valuation
 */
export const calculateValuationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        dealId: z.string().min(1),
        propertyCode: z.string().min(1),
        asOfDate: z.string().min(1),
        currency: z.string().default('USD'),
        roomCount: z.number().int().positive(),
        stabilizedNoi: z.number().positive(),
        marketCapRate: z.number().positive(),
        forecastCashFlows: z.array(z.number()),
        exitNoi: z.number().positive(),
        exitCapRate: z.number().positive(),
        discountRate: z.number().positive(),
        compPricePerKey: z.number().optional(),
        reproductionCostPerRoom: z.number().optional(),
        landValue: z.number().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return valuationEngine.calculateValuation(data);
  });

/**
 * 7. Run Scenario & Sensitivity Stress Test Suite
 */
export const runScenarioSensitivitySuiteFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        dealId: z.string().min(1),
        baseAssumptions: z.any(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return scenarioSensitivityLab.runScenarioSuite(data.dealId, data.baseAssumptions);
  });

/**
 * 8. Optimize Portfolio Capital Allocation
 */
export const optimizePortfolioCapitalFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        pool: z.object({
          poolId: z.string().min(1),
          poolName: z.string().min(1),
          totalCashOnBalanceSheet: z.number().nonnegative(),
          restrictedGuestDeposits: z.number().nonnegative(),
          restrictedTaxInsuranceEscrow: z.number().nonnegative(),
          restrictedDebtServiceReserve: z.number().nonnegative(),
          committedCapexReserve: z.number().nonnegative(),
          uncommittedCreditFacilities: z.number().nonnegative(),
          committedDryPowderEquity: z.number().nonnegative(),
        }),
        candidateDeals: z.array(
          z.object({
            dealId: z.string().min(1),
            dealName: z.string().min(1),
            market: z.string().min(1),
            assetClass: z.enum(['LUXURY', 'UPSCALE', 'MIDSCALE', 'ECONOMY']),
            requiredEquity: z.number().positive(),
            underwrittenIrr: z.number(),
            underwrittenNpv: z.number(),
            hurdleRate: z.number(),
            riskScore: z.number().min(1).max(10),
          })
        ),
        maxMarketConcentrationPct: z.number().min(0.1).max(1.0).optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return portfolioCapitalOptimizer.optimizeAllocation(
      data.pool,
      data.candidateDeals,
      data.maxMarketConcentrationPct
    );
  });

/**
 * 9. Cast Committee Vote
 */
export const castCommitteeVoteFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        memoId: z.string().min(1),
        voterRole: z.enum([
          'CHIEF_INVESTMENT_OFFICER',
          'CHIEF_FINANCIAL_OFFICER',
          'GENERAL_COUNSEL',
          'HEAD_OF_ASSET_MGMT',
        ]),
        voterName: z.string().min(1),
        vote: z.enum(['APPROVE', 'APPROVE_WITH_CONDITIONS', 'REJECT', 'ABSTAIN']),
        conditions: z.array(z.string()).optional(),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    return investmentCommitteeEngine.castVote(data);
  });

/**
 * 10. Certify Escrow Settlement and Trigger Phase 16 Handoff
 */
export const certifyEscrowClosingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        dealId: z.string().min(1),
        escrowAgent: z.string().min(1),
        settlementStatementRef: z.string().min(1),
        fundsDisbursedUsd: z.number().positive(),
        closingDate: z.string().min(1),
        certifiedBy: z.string().min(1),
        tenantOrgId: z.string().min(1),
      })
      .parse(d)
  )
  .handler(async ({ data }) => {
    if (process.env.NODE_ENV !== 'production') ensureInvestmentInitialized();
    const lifecycle = transactionMilestoneTracker.certifyEscrowSettlement({
      dealId: data.dealId,
      escrowAgent: data.escrowAgent,
      settlementStatementRef: data.settlementStatementRef,
      fundsDisbursedUsd: data.fundsDisbursedUsd,
      closingDate: data.closingDate,
      certifiedBy: data.certifiedBy,
    });

    const handoff = transactionMilestoneTracker.triggerPhase16OnboardingHandoff(
      data.dealId,
      data.tenantOrgId
    );

    return {
      lifecycle,
      handoff,
    };
  });
