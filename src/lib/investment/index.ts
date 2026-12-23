/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence & Expansion Cloud
 * Master Barrel Export & Synthetic Pilot Orchestrator
 */

export * from './opportunity-registry.server';
export * from './confidential-deal-room.server';
export * from './due-diligence-engine.server';
export * from './financial-underwriting-engine.server';
export * from './valuation-engine.server';
export * from './development-renovation-studio.server';
export * from './scenario-sensitivity-lab.server';
export * from './portfolio-capital-optimizer.server';
export * from './investment-committee-engine.server';
export * from './transaction-milestone-tracker.server';
export * from './ai-investment-council.server';
export * from './asset-management-tracker.server';

import { opportunityRegistry } from './opportunity-registry.server';
import { confidentialDealRoom } from './confidential-deal-room.server';
import { dueDiligenceEngine } from './due-diligence-engine.server';
import { financialUnderwritingEngine, UnderwritingAssumptions } from './financial-underwriting-engine.server';
import { valuationEngine } from './valuation-engine.server';
import { developmentRenovationStudio } from './development-renovation-studio.server';
import { scenarioSensitivityLab } from './scenario-sensitivity-lab.server';
import { portfolioCapitalOptimizer } from './portfolio-capital-optimizer.server';
import { investmentCommitteeEngine } from './investment-committee-engine.server';
import { transactionMilestoneTracker } from './transaction-milestone-tracker.server';
import { aiInvestmentCouncil } from './ai-investment-council.server';
import { assetManagementTracker } from './asset-management-tracker.server';

/**
 * Reset all in-memory investment state for clean test isolation
 */
export function resetAllInvestmentServices(): void {
  opportunityRegistry.reset();
  confidentialDealRoom.reset();
  dueDiligenceEngine.reset();
  financialUnderwritingEngine.reset();
  valuationEngine.reset();
  developmentRenovationStudio.reset();
  investmentCommitteeEngine.reset();
  transactionMilestoneTracker.reset();
  aiInvestmentCouncil.reset();
  assetManagementTracker.reset();
}

/**
 * Setup Synthetic Pilot: Project Horizon (150-Room Boutique Hotel Acquisition)
 */
export function setupSyntheticProjectHorizon() {
  resetAllInvestmentServices();

  const dealId = 'deal_project_horizon_001';
  const propertyCode = 'HORIZON_MIA';

  // 1. Register Opportunity
  const opportunity = opportunityRegistry.createOpportunity({
    opportunityId: 'opp_horizon_001',
    propertyName: 'Horizon Palms Hotel & Suites',
    propertyCode,
    market: 'Miami, Florida',
    address: '1240 Ocean Drive, Miami Beach, FL 33139',
    roomCount: 150,
    targetAssetClass: 'UPSCALE',
    investmentType: 'ACQUISITION_AND_REPOSITION',
    estimatedAcquisitionPriceUsd: 36000000,
    pipelineStage: 'DILIGENCE',
    sponsorEntity: 'Apex Hospitality Capital Partners',
  });

  // 2. Setup Confidential Deal Room & Documents
  const dealRoom = confidentialDealRoom.createDealRoom({
    dealRoomId: 'room_horizon_001',
    dealId,
    dealName: 'Project Horizon — 150 Key Upscale Acquisition',
    targetPropertyName: 'Horizon Palms Hotel & Suites',
    roomCount: 150,
    market: 'Miami Beach, FL',
    leadUnderwriter: 'Alexander Vance, Managing Director',
  });

  const ndaSigner = confidentialDealRoom.grantAccessWithNda({
    dealRoomId: dealRoom.dealRoomId,
    userId: 'usr_underwriter_01',
    userName: 'Alexander Vance',
    userRole: 'LEAD_UNDERWRITER',
    organizationName: 'Apex Hospitality Capital Partners',
    ndaSignoffTimestamp: new Date().toISOString(),
    ipAddress: '192.168.1.100',
    expiresInDays: 90,
  });

  confidentialDealRoom.addDocument({
    dealRoomId: dealRoom.dealRoomId,
    name: 'Horizon_STR_Report_Historical_3Yr.pdf',
    category: 'FINANCIAL_STR_HISTORICAL',
    fileSizeBytes: 4850000,
    fileHashSha256: '9f83c12a7e9b0c8d1f2e3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d',
    uploadedBy: 'usr_underwriter_01',
    watermarkPolicy: 'CONFIDENTIAL_APEX_CAPITAL_VANCE',
  });

  confidentialDealRoom.addDocument({
    dealRoomId: dealRoom.dealRoomId,
    name: 'Phase_I_Environmental_Site_Assessment.pdf',
    category: 'ENVIRONMENTAL_PHASE_I',
    fileSizeBytes: 12400000,
    fileHashSha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0',
    uploadedBy: 'usr_underwriter_01',
    watermarkPolicy: 'CONFIDENTIAL_APEX_CAPITAL_VANCE',
  });

  // 3. Due Diligence Workstreams
  const ddSummary = dueDiligenceEngine.initializeDealWorkstreams(dealId);
  // Resolve all workstreams to satisfy committee requirement
  for (const ws of ddSummary.workstreams) {
    dueDiligenceEngine.updateWorkstreamStatus({
      dealId,
      workstreamId: ws.workstreamId,
      status: 'VERIFIED_CLEAR',
      reviewedBy: 'Chief Legal Officer / Lead Engineer',
      resolutionEvidence: `Verified satisfactory under contract section 4.2 (${ws.name})`,
    });
  }

  // 4. Financial Underwriting Assumptions (USALI 12th Ed)
  const baseAssumptions: UnderwritingAssumptions = {
    dealId,
    propertyCode,
    roomCount: 150,
    holdingPeriodYears: 5,
    purchasePrice: 36000000,
    acquisitionClosingCosts: 720000, // 2%
    immediatePipCapitalExpense: 4500000, // $30k/key renovation
    operationalWorkingCapital: 500000,
    stabilizedOccupancy: 0.76, // 76% occupancy
    baselineAdr: 245, // $245 ADR
    annualAdrGrowthRate: 0.035, // 3.5%
    annualInflationRate: 0.025, // 2.5%
    foodAndBeverageRevPor: 65,
    otherOperatedRevPor: 25,
    roomsExpenseRatio: 0.22,
    foodAndBeverageExpenseRatio: 0.72,
    otherOperatedExpenseRatio: 0.45,
    administrativeGeneralExpenseRatio: 0.08,
    salesAndMarketingExpenseRatio: 0.06,
    propertyOperationsAndMaintenanceRatio: 0.045,
    utilitiesExpenseRatio: 0.035,
    baseManagementFeeRatio: 0.03,
    incentiveManagementFeeRatio: 0.05,
    propertyTaxesAndInsuranceAnnual: 480000,
    ffeReserveContributionRatio: 0.04, // 4% FF&E reserve
    exitCapRate: 0.075, // 7.5% exit cap rate
    costOfSalePct: 0.02, // 2% broker/closing at exit
    discountRate: 0.10, // 10% discount rate
    yearsToStabilization: 1,
    debtFinancing: {
      loanAmount: 25000000,
      annualInterestRate: 0.0675, // 6.75%
      amortizationYears: 25,
      loanTermYears: 5,
      interestOnlyMonths: 12,
      originationFeesPct: 0.01,
      lenderName: 'Metropolitan Real Estate Capital Bank',
    },
  };

  const underwritingModel = financialUnderwritingEngine.calculateModel(baseAssumptions);

  // 5. Valuation
  const valuation = valuationEngine.calculateValuation({
    dealId,
    propertyCode,
    asOfDate: '2026-11-19',
    currency: 'USD',
    roomCount: 150,
    stabilizedNoi: underwritingModel.forecastYears[2]?.netOperatingIncome ?? 3200000,
    marketCapRate: 0.0725,
    forecastCashFlows: underwritingModel.forecastYears.map((y) => y.cashFlowToEquity),
    exitNoi: (underwritingModel.forecastYears[4]?.netOperatingIncome ?? 3500000) * 1.03,
    exitCapRate: 0.075,
    discountRate: 0.10,
    compPricePerKey: 255000,
    reproductionCostPerRoom: 320000,
    landValue: 6000000,
  });

  // 6. PIP Renovation Plan
  const renovationPlan = developmentRenovationStudio.createProjectPlan({
    projectId: 'proj_horizon_pip_01',
    dealId,
    projectName: 'Horizon Palms Full Guestroom & Pool Deck Transformation',
    projectType: 'PIP_RENOVATION',
    roomCount: 150,
    targetOpeningDate: '2027-04-01',
    durationMonths: 6,
    budgetComponents: {
      hardConstructionCost: 2800000,
      softProfessionalFees: 350000,
      ffeOsAndE: 1100000,
      preOpeningExpense: 150000,
      contingencyPct: 0.05,
    },
    renovationPhases: [
      { phaseNumber: 1, durationMonths: 3, roomsOutOfService: 75, revenueDisplacementPct: 0.35 },
      { phaseNumber: 2, durationMonths: 3, roomsOutOfService: 75, revenueDisplacementPct: 0.35 },
    ],
    adrBaseline: 245,
  });

  // 7. Scenarios & Sensitivity
  const scenarioSuite = scenarioSensitivityLab.runScenarioSuite(dealId, baseAssumptions);

  // 8. AI Council Review
  const aiReview = aiInvestmentCouncil.conductCouncilReview({
    dealId,
    dealName: 'Project Horizon — 150 Key Upscale Acquisition',
    purchasePriceUsd: 36000000,
    roomCount: 150,
    underwrittenIrr: underwritingModel.leveragedIrr as number,
    underwrittenNpv: underwritingModel.npv,
    exitCapRate: 0.075,
    marketCapRate: 0.0725,
    activeDdBlockers: 0,
  });

  // 9. Investment Committee Memo & Multi-Role Signatures
  const memo = investmentCommitteeEngine.submitMemo({
    memoId: 'memo_horizon_001',
    dealId,
    dealName: 'Project Horizon Acquisition',
    sponsorName: 'Apex Hospitality Capital Partners',
    modelParameters: baseAssumptions as any,
    underwrittenIrr: underwritingModel.leveragedIrr as number,
    underwrittenEquityMultiple: underwritingModel.equityMultiple,
    requiredEquity: underwritingModel.totalRequiredEquity,
    dueDiligenceCleared: true,
    activeBlockerCount: 0,
    requiredVotes: 3,
  });

  investmentCommitteeEngine.castVote({
    memoId: memo.memoId,
    voterRole: 'CHIEF_INVESTMENT_OFFICER',
    voterName: 'Eleanor Vance, CIO',
    vote: 'APPROVE',
  });

  investmentCommitteeEngine.castVote({
    memoId: memo.memoId,
    voterRole: 'CHIEF_FINANCIAL_OFFICER',
    voterName: 'Marcus Sterling, CFO',
    vote: 'APPROVE',
  });

  investmentCommitteeEngine.castVote({
    memoId: memo.memoId,
    voterRole: 'GENERAL_COUNSEL',
    voterName: 'Sarah Jenkins, Esq., GC',
    vote: 'APPROVE',
  });

  // 10. Transaction Milestones & Escrow Settlement
  const lifecycle = transactionMilestoneTracker.initializeTransaction(dealId, 'Project Horizon');
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'NDA_EXECUTED', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'PRELIMINARY_UNDERWRITING', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'LOI_ISSUED', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'LOI_COUNTERSIGNED', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'EXCLUSIVITY_PERIOD', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'DUE_DILIGENCE_OPEN', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'DEFINITIVE_PSA_DRAFTED', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'INVESTMENT_COMMITTEE_APPROVED', completedBy: 'CIO Eleanor Vance' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'PSA_EXECUTED_DEPOSIT_FUNDED', completedBy: 'usr_underwriter_01' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'LENDER_COMMITMENT_SECURED', completedBy: 'Metropolitan Real Estate Capital Bank' });
  transactionMilestoneTracker.advanceMilestone({ dealId, targetStage: 'TITLE_SURVEY_CLEARED', completedBy: 'First American Title Insurance' });

  transactionMilestoneTracker.certifyEscrowSettlement({
    dealId,
    escrowAgent: 'First American Title Insurance Co. — National Commercial Services',
    settlementStatementRef: 'FATCO-NCS-2026-HORIZON-36M',
    fundsDisbursedUsd: 36720000,
    closingDate: '2026-11-19',
    certifiedBy: 'Chief Financial Officer Marcus Sterling',
  });

  const handoff = transactionMilestoneTracker.triggerPhase16OnboardingHandoff(dealId, 'org_apex_horizon_fl');

  // 11. Asset Management Post-Close Recording
  const variance = assetManagementTracker.recordPeriodActuals({
    dealId,
    propertyCode,
    actuals: {
      periodMonth: '2026-12',
      roomCount: 150,
      availableRooms: 4650, // 150 rooms * 31 days
      soldRooms: 3580, // ~77.0% occupancy
      actualAdr: 248.50,
      actualTotalRevenue: 1320000,
      actualDepartmentalExpenses: 480000,
      actualUndistributedExpenses: 310000,
      actualManagementFees: 45000,
      actualFixedCharges: 42000,
      actualDebtService: 172000,
    },
    underwrittenRevPar: 186.20,
    underwrittenNoi: 435000,
    underwrittenDscr: 2.50,
    dscrCovenantThreshold: 1.25,
  });

  return {
    dealId,
    propertyCode,
    opportunity,
    dealRoom,
    ndaSigner,
    underwritingModel,
    valuation,
    renovationPlan,
    scenarioSuite,
    aiReview,
    memo: investmentCommitteeEngine.getMemo(memo.memoId),
    lifecycle: transactionMilestoneTracker.getLifecycle(dealId),
    handoff,
    variance,
  };
}
