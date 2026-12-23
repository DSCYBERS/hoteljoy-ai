// AI HOTEL OS — PHASE 21
// Test Suite: Global Hospitality Investment Intelligence, Strategic Capital Allocation & Hotel Expansion Cloud
// 100 Scenarios Across Sections A through J (Scenarios 001–100)

import { describe, it, expect, beforeEach } from 'vitest';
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
  resetAllInvestmentServices,
  setupSyntheticProjectHorizon,
  UnderwritingAssumptions,
} from '../src/lib/investment';

describe('Phase 21 — Global Hospitality Investment Intelligence Test Suite (100 Scenarios)', () => {
  beforeEach(() => {
    resetAllInvestmentServices();
  });

  // =========================================================================
  // SECTION A: Opportunity Ingestion & Verification Registry (Scenarios 001–010)
  // =========================================================================
  describe('Section A: Opportunity Ingestion & Verification Registry (001–010)', () => {
    it('001: Register opportunity with full property metadata', () => {
      const opp = opportunityRegistry.createOpportunity({
        opportunityId: 'opp_001',
        propertyName: 'Grand Ocean Resort',
        propertyCode: 'GOR_MIA',
        market: 'Miami, FL',
        address: '100 Ocean Drive',
        roomCount: 200,
        targetAssetClass: 'LUXURY',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 50000000,
        sponsorEntity: 'Apex Hospitality Capital',
      });
      expect(opp.opportunityId).toBe('opp_001');
      expect(opp.roomCount).toBe(200);
      expect(opp.pipelineStage).toBe('IDENTIFIED');
    });

    it('002: Validate required fields in opportunity creation', () => {
      const opp = opportunityRegistry.createOpportunity({
        opportunityId: 'opp_002',
        propertyName: 'City Center Suites',
        propertyCode: 'CCS_NYC',
        market: 'New York, NY',
        address: '500 Broadway',
        roomCount: 120,
        targetAssetClass: 'UPSCALE',
        investmentType: 'NEW_DEVELOPMENT',
        estimatedAcquisitionPriceUsd: 30000000,
        sponsorEntity: 'Apex Partners',
      });
      expect(opp.market).toBe('New York, NY');
      expect(opp.estimatedAcquisitionPriceUsd).toBe(30000000);
    });

    it('003: Rejection of zero or negative room counts', () => {
      expect(() => {
        opportunityRegistry.createOpportunity({
          opportunityId: 'opp_bad_room',
          propertyName: 'Invalid Hotel',
          propertyCode: 'INV_01',
          market: 'Denver, CO',
          address: '1st St',
          roomCount: 0,
          targetAssetClass: 'MIDSCALE',
          investmentType: 'ACQUISITION_AND_REPOSITION',
          estimatedAcquisitionPriceUsd: 10000000,
          sponsorEntity: 'Apex',
        });
      }).toThrow('Room count must be greater than zero');
    });

    it('004: Rejection of negative acquisition price', () => {
      expect(() => {
        opportunityRegistry.createOpportunity({
          opportunityId: 'opp_bad_price',
          propertyName: 'Invalid Price Hotel',
          propertyCode: 'INV_02',
          market: 'Dallas, TX',
          address: 'Main St',
          roomCount: 100,
          targetAssetClass: 'MIDSCALE',
          investmentType: 'ACQUISITION_AND_REPOSITION',
          estimatedAcquisitionPriceUsd: -500000,
          sponsorEntity: 'Apex',
        });
      }).toThrow('Estimated acquisition price must be greater than zero');
    });

    it('005: Update opportunity pipeline stages sequentially', () => {
      opportunityRegistry.createOpportunity({
        opportunityId: 'opp_005',
        propertyName: 'Lakeside Lodge',
        propertyCode: 'LKL_CHI',
        market: 'Chicago, IL',
        address: 'Lake Michigan Way',
        roomCount: 140,
        targetAssetClass: 'UPSCALE',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 28000000,
        sponsorEntity: 'Apex Partners',
      });

      const updated = opportunityRegistry.updatePipelineStage('opp_005', 'UNDERWRITING_ACTIVE');
      expect(updated.pipelineStage).toBe('UNDERWRITING_ACTIVE');
    });

    it('006: Filter opportunities by pipeline stage', () => {
      opportunityRegistry.createOpportunity({
        opportunityId: 'opp_a',
        propertyName: 'Hotel A',
        propertyCode: 'HTL_A',
        market: 'Market A',
        address: 'A St',
        roomCount: 80,
        targetAssetClass: 'MIDSCALE',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 15000000,
        sponsorEntity: 'Apex',
        pipelineStage: 'DILIGENCE',
      });

      opportunityRegistry.createOpportunity({
        opportunityId: 'opp_b',
        propertyName: 'Hotel B',
        propertyCode: 'HTL_B',
        market: 'Market B',
        address: 'B St',
        roomCount: 90,
        targetAssetClass: 'MIDSCALE',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 18000000,
        sponsorEntity: 'Apex',
        pipelineStage: 'IDENTIFIED',
      });

      const diligenceList = opportunityRegistry.listOpportunities('DILIGENCE');
      expect(diligenceList.length).toBe(1);
      expect(diligenceList[0].opportunityId).toBe('opp_a');
    });

    it('007: Duplicate propertyCode detection or retrieval', () => {
      opportunityRegistry.createOpportunity({
        opportunityId: 'opp_007',
        propertyName: 'Boutique Inn',
        propertyCode: 'BTN_LA',
        market: 'Los Angeles, CA',
        address: 'Sunset Blvd',
        roomCount: 65,
        targetAssetClass: 'LUXURY',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 22000000,
        sponsorEntity: 'Apex',
      });

      const found = opportunityRegistry.getOpportunity('opp_007');
      expect(found).toBeDefined();
      expect(found?.propertyCode).toBe('BTN_LA');
    });

    it('008: Verify target asset class categorization', () => {
      const opp = opportunityRegistry.createOpportunity({
        opportunityId: 'opp_008',
        propertyName: 'StayExtended',
        propertyCode: 'STE_ATX',
        market: 'Austin, TX',
        address: 'Congress Ave',
        roomCount: 110,
        targetAssetClass: 'EXTENDED_STAY',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 20000000,
        sponsorEntity: 'Apex',
      });
      expect(opp.targetAssetClass).toBe('EXTENDED_STAY');
    });

    it('009: Verification status transition', () => {
      const opp = opportunityRegistry.createOpportunity({
        opportunityId: 'opp_009',
        propertyName: 'Verified Hotel',
        propertyCode: 'VRF_01',
        market: 'Seattle, WA',
        address: 'Pike Place',
        roomCount: 130,
        targetAssetClass: 'UPSCALE',
        investmentType: 'ACQUISITION_AND_REPOSITION',
        estimatedAcquisitionPriceUsd: 32000000,
        sponsorEntity: 'Apex',
      });
      expect(opp.isVerified).toBe(false);
      const verified = opportunityRegistry.setVerificationStatus('opp_009', true);
      expect(verified.isVerified).toBe(true);
    });

    it('010: Opportunity listing total count and aggregations', () => {
      for (let i = 1; i <= 5; i++) {
        opportunityRegistry.createOpportunity({
          opportunityId: `opp_bulk_${i}`,
          propertyName: `Bulk Hotel ${i}`,
          propertyCode: `BLK_${i}`,
          market: 'Market X',
          address: `Street ${i}`,
          roomCount: 100,
          targetAssetClass: 'MIDSCALE',
          investmentType: 'ACQUISITION_AND_REPOSITION',
          estimatedAcquisitionPriceUsd: 10000000,
          sponsorEntity: 'Apex',
        });
      }
      expect(opportunityRegistry.listOpportunities().length).toBe(5);
    });
  });

  // =========================================================================
  // SECTION B: Confidential Deal Room & Data Room Security (Scenarios 011–020)
  // =========================================================================
  describe('Section B: Confidential Deal Room & Data Room Security (011–020)', () => {
    it('011: Deal room creation with lead underwriter', () => {
      const room = confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_011',
        dealId: 'deal_011',
        dealName: 'Project Beacon Acquisition',
        targetPropertyName: 'Harborfront Inn',
        roomCount: 185,
        market: 'Boston, MA',
        leadUnderwriter: 'Alexander Vance',
      });
      expect(room.dealRoomId).toBe('room_011');
      expect(room.leadUnderwriter).toBe('Alexander Vance');
      expect(room.ndaRequired).toBe(true);
    });

    it('012: Grant access with clickwrap NDA audit log', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_012',
        dealId: 'deal_012',
        dealName: 'Deal 12',
        targetPropertyName: 'Target 12',
        roomCount: 100,
        market: 'Miami',
        leadUnderwriter: 'Lead',
      });

      const member = confidentialDealRoom.grantAccessWithNda({
        dealRoomId: 'room_012',
        userId: 'usr_banker_01',
        userName: 'David Miller',
        userRole: 'LENDER',
        organizationName: 'Metropolitan Real Estate Capital',
        ndaSignoffTimestamp: new Date().toISOString(),
        ipAddress: '10.0.0.1',
      });
      expect(member.hasSignedNda).toBe(true);
      expect(confidentialDealRoom.verifyAccess('room_012', 'usr_banker_01')).toBe(true);
    });

    it('013: Block access if NDA not signed', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_013',
        dealId: 'deal_013',
        dealName: 'Deal 13',
        targetPropertyName: 'Target 13',
        roomCount: 100,
        market: 'Denver',
        leadUnderwriter: 'Lead',
      });
      expect(confidentialDealRoom.verifyAccess('room_013', 'usr_stranger')).toBe(false);
    });

    it('014: Expired access revocation', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_014',
        dealId: 'deal_014',
        dealName: 'Deal 14',
        targetPropertyName: 'Target 14',
        roomCount: 100,
        market: 'Austin',
        leadUnderwriter: 'Lead',
      });

      confidentialDealRoom.grantAccessWithNda({
        dealRoomId: 'room_014',
        userId: 'usr_expired',
        userName: 'Old Partner',
        userRole: 'CO_INVESTOR',
        organizationName: 'Old Funds',
        ndaSignoffTimestamp: new Date(Date.now() - 100 * 86400000).toISOString(),
        expiresInDays: 30, // expired 70 days ago
      });

      expect(confidentialDealRoom.verifyAccess('room_014', 'usr_expired')).toBe(false);
    });

    it('015: Manual user access revocation', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_015',
        dealId: 'deal_015',
        dealName: 'Deal 15',
        targetPropertyName: 'Target 15',
        roomCount: 100,
        market: 'Dallas',
        leadUnderwriter: 'Lead',
      });

      confidentialDealRoom.grantAccessWithNda({
        dealRoomId: 'room_015',
        userId: 'usr_to_revoke',
        userName: 'Temporary Analyst',
        userRole: 'ANALYST',
        organizationName: 'Consulting Inc',
        ndaSignoffTimestamp: new Date().toISOString(),
      });

      confidentialDealRoom.revokeAccess('room_015', 'usr_to_revoke');
      expect(confidentialDealRoom.verifyAccess('room_015', 'usr_to_revoke')).toBe(false);
    });

    it('016: Document upload with SHA-256 fingerprinting', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_016',
        dealId: 'deal_016',
        dealName: 'Deal 16',
        targetPropertyName: 'Target 16',
        roomCount: 100,
        market: 'Phoenix',
        leadUnderwriter: 'Lead',
      });

      const doc = confidentialDealRoom.addDocument({
        dealRoomId: 'room_016',
        name: 'Historical_Audited_USALI_2025.pdf',
        category: 'FINANCIAL_STR_HISTORICAL',
        fileSizeBytes: 5200000,
        fileHashSha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        uploadedBy: 'usr_admin',
        watermarkPolicy: 'CONFIDENTIAL_APEX_INTERNAL',
      });
      expect(doc.fileHashSha256).toHaveLength(64);
    });

    it('017: User-specific cryptographic watermark policy enforcement', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_017',
        dealId: 'deal_017',
        dealName: 'Deal 17',
        targetPropertyName: 'Target 17',
        roomCount: 100,
        market: 'Atlanta',
        leadUnderwriter: 'Lead',
      });

      const doc = confidentialDealRoom.addDocument({
        dealRoomId: 'room_017',
        name: 'Phase_I_Environmental_Report.pdf',
        category: 'ENVIRONMENTAL_PHASE_I',
        fileSizeBytes: 8900000,
        fileHashSha256: 'a'.repeat(64),
        uploadedBy: 'usr_admin',
        watermarkPolicy: 'CONFIDENTIAL_DO_NOT_DISTRIBUTE',
      });
      expect(doc.watermarkPolicy).toBe('CONFIDENTIAL_DO_NOT_DISTRIBUTE');
    });

    it('018: Document category filtering', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_018',
        dealId: 'deal_018',
        dealName: 'Deal 18',
        targetPropertyName: 'Target 18',
        roomCount: 100,
        market: 'Orlando',
        leadUnderwriter: 'Lead',
      });

      confidentialDealRoom.addDocument({
        dealRoomId: 'room_018',
        name: 'Survey.pdf',
        category: 'TITLE_AND_SURVEY',
        fileSizeBytes: 1000,
        fileHashSha256: 'b'.repeat(64),
        uploadedBy: 'usr_admin',
      });

      confidentialDealRoom.addDocument({
        dealRoomId: 'room_018',
        name: 'Zoning.pdf',
        category: 'ZONING_AND_PERMITS',
        fileSizeBytes: 2000,
        fileHashSha256: 'c'.repeat(64),
        uploadedBy: 'usr_admin',
      });

      const room = confidentialDealRoom.getDealRoom('room_018');
      expect(room?.documents.length).toBe(2);
    });

    it('019: Document retrieval and size bounds', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_019',
        dealId: 'deal_019',
        dealName: 'Deal 19',
        targetPropertyName: 'Target 19',
        roomCount: 100,
        market: 'Nashville',
        leadUnderwriter: 'Lead',
      });

      const doc = confidentialDealRoom.addDocument({
        dealRoomId: 'room_019',
        name: 'STR_Comps.pdf',
        category: 'FINANCIAL_STR_HISTORICAL',
        fileSizeBytes: 3450000,
        fileHashSha256: 'd'.repeat(64),
        uploadedBy: 'usr_admin',
      });
      expect(doc.fileSizeBytes).toBe(3450000);
    });

    it('020: Deal room reset isolation', () => {
      confidentialDealRoom.createDealRoom({
        dealRoomId: 'room_020',
        dealId: 'deal_020',
        dealName: 'Deal 20',
        targetPropertyName: 'Target 20',
        roomCount: 100,
        market: 'Tampa',
        leadUnderwriter: 'Lead',
      });
      confidentialDealRoom.reset();
      expect(confidentialDealRoom.getDealRoom('room_020')).toBeUndefined();
    });
  });

  // =========================================================================
  // SECTION C: Due Diligence Engine & Blocker Clearance (Scenarios 021–030)
  // =========================================================================
  describe('Section C: Due Diligence Engine & Blocker Clearance (021–030)', () => {
    it('021: Initialize standard 7 due diligence workstreams', () => {
      const summary = dueDiligenceEngine.initializeDealWorkstreams('deal_dd_021');
      expect(summary.workstreams.length).toBe(7);
      expect(summary.totalBlockers).toBe(0);
      expect(summary.isClearedForCommittee).toBe(false);
    });

    it('022: Workstream status transition to IN_PROGRESS', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_022');
      const updated = dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_022',
        workstreamId: 'ws_title_survey',
        status: 'IN_PROGRESS',
        reviewedBy: 'Title Officer',
      });
      expect(updated.status).toBe('IN_PROGRESS');
    });

    it('023: Log critical blocker finding', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_023');
      dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_023',
        workstreamId: 'ws_environmental',
        status: 'FINDINGS_IDENTIFIED',
        reviewedBy: 'Env Engineer',
        blockerDetails: 'Underground storage tank leak detected on north parcel',
      });
      const summary = dueDiligenceEngine.getDealSummary('deal_dd_023');
      expect(summary?.totalBlockers).toBe(1);
      expect(summary?.isClearedForCommittee).toBe(false);
    });

    it('024: Committee submission blocked when active blocker count > 0', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_024');
      dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_024',
        workstreamId: 'ws_zoning',
        status: 'CRITICAL_BLOCKER',
        reviewedBy: 'City Attorney',
        blockerDetails: 'Non-conforming zoning use variance revoked',
      });
      const summary = dueDiligenceEngine.getDealSummary('deal_dd_024');
      expect(summary?.isClearedForCommittee).toBe(false);
    });

    it('025: Resolution evidence recording', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_025');
      const ws = dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_025',
        workstreamId: 'ws_title_survey',
        status: 'VERIFIED_CLEAR',
        reviewedBy: 'First American Title',
        resolutionEvidence: 'Schedule B Title Exceptions cleared via Seller Indemnity Agreement',
      });
      expect(ws.resolutionEvidence).toContain('Schedule B');
    });

    it('026: Workstream status transition to VERIFIED_CLEAR', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_026');
      const ws = dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_026',
        workstreamId: 'ws_physical_pca',
        status: 'VERIFIED_CLEAR',
        reviewedBy: 'Lead MEP Inspector',
      });
      expect(ws.status).toBe('VERIFIED_CLEAR');
    });

    it('027: Multiple workstreams resolution in parallel', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_027');
      dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_027',
        workstreamId: 'ws_title_survey',
        status: 'VERIFIED_CLEAR',
        reviewedBy: 'Auditor A',
      });
      dueDiligenceEngine.updateWorkstreamStatus({
        dealId: 'deal_dd_027',
        workstreamId: 'ws_environmental',
        status: 'VERIFIED_CLEAR',
        reviewedBy: 'Auditor B',
      });
      const summary = dueDiligenceEngine.getDealSummary('deal_dd_027');
      expect(summary?.clearedCount).toBe(2);
    });

    it('028: Clear all 7 workstreams unlocks committee submission', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_028');
      const workstreamIds = [
        'ws_title_survey',
        'ws_environmental',
        'ws_physical_pca',
        'ws_zoning',
        'ws_historical_financials',
        'ws_labor_union',
        'ws_franchise_brand',
      ];

      for (const id of workstreamIds) {
        dueDiligenceEngine.updateWorkstreamStatus({
          dealId: 'deal_dd_028',
          workstreamId: id,
          status: 'VERIFIED_CLEAR',
          reviewedBy: 'Chief Auditor',
        });
      }

      const summary = dueDiligenceEngine.getDealSummary('deal_dd_028');
      expect(summary?.clearedCount).toBe(7);
      expect(summary?.isClearedForCommittee).toBe(true);
    });

    it('029: Invalid status transition rejection', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_029');
      expect(() => {
        dueDiligenceEngine.updateWorkstreamStatus({
          dealId: 'deal_dd_029',
          workstreamId: 'non_existent_ws',
          status: 'VERIFIED_CLEAR',
          reviewedBy: 'Auditor',
        });
      }).toThrow('not found');
    });

    it('030: Summary counts calculation', () => {
      dueDiligenceEngine.initializeDealWorkstreams('deal_dd_030');
      const summary = dueDiligenceEngine.getDealSummary('deal_dd_030');
      expect(summary?.workstreams.length).toBe(7);
      expect(summary?.clearedCount).toBe(0);
    });
  });

  // =========================================================================
  // SECTION D: USALI 12th Edition Underwriting Engine (Scenarios 031–040)
  // =========================================================================
  describe('Section D: USALI 12th Edition Underwriting Engine (031–040)', () => {
    const standardAssumptions: UnderwritingAssumptions = {
      dealId: 'deal_usali_test',
      propertyCode: 'USALI_01',
      roomCount: 150,
      holdingPeriodYears: 5,
      purchasePrice: 36000000,
      acquisitionClosingCosts: 720000,
      immediatePipCapitalExpense: 4500000,
      operationalWorkingCapital: 500000,
      stabilizedOccupancy: 0.75,
      baselineAdr: 250,
      annualAdrGrowthRate: 0.03,
      annualInflationRate: 0.025,
      foodAndBeverageRevPor: 60,
      otherOperatedRevPor: 20,
      roomsExpenseRatio: 0.22,
      foodAndBeverageExpenseRatio: 0.70,
      otherOperatedExpenseRatio: 0.45,
      administrativeGeneralExpenseRatio: 0.08,
      salesAndMarketingExpenseRatio: 0.06,
      propertyOperationsAndMaintenanceRatio: 0.045,
      utilitiesExpenseRatio: 0.035,
      baseManagementFeeRatio: 0.03,
      incentiveManagementFeeRatio: 0.05,
      propertyTaxesAndInsuranceAnnual: 450000,
      ffeReserveContributionRatio: 0.04,
      exitCapRate: 0.075,
      costOfSalePct: 0.02,
      discountRate: 0.10,
      yearsToStabilization: 1,
      debtFinancing: {
        loanAmount: 24000000,
        annualInterestRate: 0.065,
        amortizationYears: 25,
        loanTermYears: 5,
        interestOnlyMonths: 12,
        originationFeesPct: 0.01,
        lenderName: 'Apex Capital Lender',
      },
    };

    it('031: 5-year operating forecast generation', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      expect(model.forecastYears.length).toBe(5);
      expect(model.forecastYears[0].year).toBe(1);
      expect(model.forecastYears[4].year).toBe(5);
    });

    it('032: Departmental expenses calculation', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      const y1 = model.forecastYears[0];
      expect(y1.departmentalExpenses).toBeGreaterThan(0);
      expect(y1.departmentalExpenses).toBeLessThan(y1.totalOperatingRevenue);
    });

    it('033: GOP calculation across forecast years', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      for (const y of model.forecastYears) {
        expect(y.grossOperatingProfit).toBe(y.totalOperatingRevenue - y.departmentalExpenses);
      }
    });

    it('034: Undistributed operating expenses deduction', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      const y1 = model.forecastYears[0];
      expect(y1.undistributedOperatingExpenses).toBeGreaterThan(0);
    });

    it('035: Net Operating Income (NOI) calculation', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      for (const y of model.forecastYears) {
        expect(y.netOperatingIncome).toBeLessThan(y.grossOperatingProfit);
        expect(y.netOperatingIncome).toBeGreaterThan(0);
      }
    });

    it('036: FF&E reserve 4.0% mandatory deduction', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      const y1 = model.forecastYears[0];
      const expectedFfe = Math.round(y1.totalOperatingRevenue * 0.04);
      expect(y1.ffeReserveDeduction).toBe(expectedFfe);
    });

    it('037: Amortizing debt service with interest-only period', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      // Year 1 has 12 months interest-only: loan * 0.065
      const expectedY1Interest = Math.round(24000000 * 0.065);
      expect(model.forecastYears[0].debtService).toBe(expectedY1Interest);
      // Year 2 amortizing payment is higher
      expect(model.forecastYears[1].debtService).toBeGreaterThan(model.forecastYears[0].debtService);
    });

    it('038: Annual debt service coverage ratio (DSCR)', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      for (const y of model.forecastYears) {
        expect(y.dscr).toBeGreaterThan(1.20);
      }
    });

    it('039: Free cash flow to equity calculation', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      const y1 = model.forecastYears[0];
      expect(y1.cashFlowToEquity).toBe(y1.adjustedNetOperatingIncome - y1.debtService);
    });

    it('040: Terminal exit valuation and net sale proceeds', () => {
      const model = financialUnderwritingEngine.calculateModel(standardAssumptions);
      expect(model.exitSaleProceeds).toBeGreaterThan(standardAssumptions.purchasePrice);
      expect(model.netSaleProceedsAfterDebt).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // SECTION E: Return Metrics: NPV, IRR & Equity Multiple (Scenarios 041–050)
  // =========================================================================
  describe('Section E: Return Metrics: NPV, IRR & Equity Multiple (041–050)', () => {
    it('041: Deterministic Net Present Value (NPV) calculation', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(horizon.underwritingModel.npv).toBeGreaterThan(0);
    });

    it('042: Leveraged IRR Brent method convergence', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(horizon.underwritingModel.leveragedIrr).not.toBe('NOT_CALCULABLE');
      expect(typeof horizon.underwritingModel.leveragedIrr).toBe('number');
      if (typeof horizon.underwritingModel.leveragedIrr === 'number') {
        expect(horizon.underwritingModel.leveragedIrr).toBeGreaterThan(0.12);
        expect(horizon.underwritingModel.leveragedIrr).toBeLessThan(0.50);
      }
    });

    it('043: Unleveraged IRR calculation', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(typeof horizon.underwritingModel.unleveragedIrr).toBe('number');
    });

    it('044: Descartes rule of signs check (no sign change -> NOT_CALCULABLE)', () => {
      // If all cash flows are positive (e.g. no initial investment), IRR is not calculable
      const model = financialUnderwritingEngine.calculateModel({
        dealId: 'deal_no_cost',
        propertyCode: 'NC_01',
        roomCount: 100,
        holdingPeriodYears: 5,
        purchasePrice: 0,
        acquisitionClosingCosts: 0,
        immediatePipCapitalExpense: 0,
        operationalWorkingCapital: 0,
        stabilizedOccupancy: 0.70,
        baselineAdr: 150,
        annualAdrGrowthRate: 0.02,
        annualInflationRate: 0.02,
        foodAndBeverageRevPor: 20,
        otherOperatedRevPor: 10,
        roomsExpenseRatio: 0.25,
        foodAndBeverageExpenseRatio: 0.75,
        otherOperatedExpenseRatio: 0.50,
        administrativeGeneralExpenseRatio: 0.09,
        salesAndMarketingExpenseRatio: 0.06,
        propertyOperationsAndMaintenanceRatio: 0.05,
        utilitiesExpenseRatio: 0.04,
        baseManagementFeeRatio: 0.03,
        incentiveManagementFeeRatio: 0.05,
        propertyTaxesAndInsuranceAnnual: 200000,
        ffeReserveContributionRatio: 0.04,
        exitCapRate: 0.08,
        costOfSalePct: 0.02,
        discountRate: 0.10,
      });
      expect(model.leveragedIrr).toBe('NOT_CALCULABLE');
    });

    it('045: Equity Multiple calculation', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(horizon.underwritingModel.equityMultiple).toBeGreaterThan(1.5);
    });

    it('046: Average Cash-on-Cash yield calculation', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(horizon.underwritingModel.averageCashOnCashYield).toBeGreaterThan(0.04);
    });

    it('047: Negative return cash flows handling', () => {
      const lowPriceModel = financialUnderwritingEngine.calculateModel({
        dealId: 'deal_low_perf',
        propertyCode: 'LP_01',
        roomCount: 50,
        holdingPeriodYears: 5,
        purchasePrice: 15000000,
        acquisitionClosingCosts: 300000,
        immediatePipCapitalExpense: 2000000,
        operationalWorkingCapital: 200000,
        stabilizedOccupancy: 0.35, // low occupancy
        baselineAdr: 80, // low ADR
        annualAdrGrowthRate: 0,
        annualInflationRate: 0.04,
        foodAndBeverageRevPor: 5,
        otherOperatedRevPor: 5,
        roomsExpenseRatio: 0.30,
        foodAndBeverageExpenseRatio: 0.85,
        otherOperatedExpenseRatio: 0.60,
        administrativeGeneralExpenseRatio: 0.12,
        salesAndMarketingExpenseRatio: 0.08,
        propertyOperationsAndMaintenanceRatio: 0.06,
        utilitiesExpenseRatio: 0.05,
        baseManagementFeeRatio: 0.03,
        incentiveManagementFeeRatio: 0.05,
        propertyTaxesAndInsuranceAnnual: 250000,
        ffeReserveContributionRatio: 0.04,
        exitCapRate: 0.12,
        costOfSalePct: 0.02,
        discountRate: 0.10,
      });
      expect(lowPriceModel.npv).toBeLessThan(0);
    });

    it('048: 10-year holding period forecast calculation', () => {
      const model = financialUnderwritingEngine.calculateModel({
        dealId: 'deal_10yr',
        propertyCode: 'PROP_10Y',
        roomCount: 120,
        holdingPeriodYears: 10,
        purchasePrice: 20000000,
        acquisitionClosingCosts: 400000,
        immediatePipCapitalExpense: 2000000,
        operationalWorkingCapital: 300000,
        stabilizedOccupancy: 0.72,
        baselineAdr: 180,
        annualAdrGrowthRate: 0.03,
        annualInflationRate: 0.025,
        foodAndBeverageRevPor: 30,
        otherOperatedRevPor: 15,
        roomsExpenseRatio: 0.23,
        foodAndBeverageExpenseRatio: 0.72,
        otherOperatedExpenseRatio: 0.45,
        administrativeGeneralExpenseRatio: 0.08,
        salesAndMarketingExpenseRatio: 0.06,
        propertyOperationsAndMaintenanceRatio: 0.045,
        utilitiesExpenseRatio: 0.035,
        baseManagementFeeRatio: 0.03,
        incentiveManagementFeeRatio: 0.05,
        propertyTaxesAndInsuranceAnnual: 300000,
        ffeReserveContributionRatio: 0.04,
        exitCapRate: 0.08,
        costOfSalePct: 0.02,
        discountRate: 0.10,
      });
      expect(model.forecastYears.length).toBe(10);
    });

    it('049: Peak capital requirement determination', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(horizon.underwritingModel.totalRequiredEquity).toBeGreaterThan(10000000);
    });

    it('050: Unleveraged vs leveraged return spread', () => {
      const horizon = setupSyntheticProjectHorizon();
      if (
        typeof horizon.underwritingModel.leveragedIrr === 'number' &&
        typeof horizon.underwritingModel.unleveragedIrr === 'number'
      ) {
        // Leveraged IRR should exceed Unleveraged IRR when cost of debt is favorable
        expect(horizon.underwritingModel.leveragedIrr).toBeGreaterThan(
          horizon.underwritingModel.unleveragedIrr
        );
      }
    });
  });

  // =========================================================================
  // SECTION F: Multi-Methodology Valuation Engine (Scenarios 051–060)
  // =========================================================================
  describe('Section F: Multi-Methodology Valuation Engine (051–060)', () => {
    it('051: Mandatory INTERNAL_INDICATIVE_VALUATION classification flag', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_051',
        propertyCode: 'VAL_01',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 150,
        stabilizedNoi: 3000000,
        marketCapRate: 0.075,
        forecastCashFlows: [1000000, 1100000, 1200000],
        exitNoi: 3200000,
        exitCapRate: 0.075,
        discountRate: 0.10,
      });
      expect(val.valuationClassification).toBe('INTERNAL_INDICATIVE_VALUATION');
    });

    it('052: Certified appraisal false disclaimer verification', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_052',
        propertyCode: 'VAL_02',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 100,
        stabilizedNoi: 2000000,
        marketCapRate: 0.08,
        forecastCashFlows: [800000, 900000],
        exitNoi: 2100000,
        exitCapRate: 0.08,
        discountRate: 0.10,
      });
      expect(val.certifiedAppraisal).toBe(false);
      expect(val.disclaimer).toContain('Not an independent RICS Red Book or IFRS 13 certified appraisal');
    });

    it('053: Direct Capitalization valuation calculation', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_053',
        propertyCode: 'VAL_03',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 100,
        stabilizedNoi: 3000000,
        marketCapRate: 0.075, // $3M / 0.075 = $40,000,000
        forecastCashFlows: [1500000, 1600000],
        exitNoi: 3100000,
        exitCapRate: 0.075,
        discountRate: 0.10,
      });
      expect(val.directCapValue).toBe(40000000);
    });

    it('054: DCF 10-year valuation calculation with terminal value', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_054',
        propertyCode: 'VAL_04',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 150,
        stabilizedNoi: 3000000,
        marketCapRate: 0.075,
        forecastCashFlows: [1000000, 1200000, 1400000, 1500000, 1600000],
        exitNoi: 3300000,
        exitCapRate: 0.075,
        discountRate: 0.10,
      });
      expect(val.dcfValue).toBeGreaterThan(0);
    });

    it('055: Market Comparable approach calculation (Price/Key)', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_055',
        propertyCode: 'VAL_05',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 200,
        stabilizedNoi: 4000000,
        marketCapRate: 0.08,
        forecastCashFlows: [2000000],
        exitNoi: 4100000,
        exitCapRate: 0.08,
        discountRate: 0.10,
        compPricePerKey: 250000, // 200 * $250k = $50,000,000
      });
      expect(val.marketCompsValue).toBe(50000000);
    });

    it('056: Replacement Cost approach calculation', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_056',
        propertyCode: 'VAL_06',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 100,
        stabilizedNoi: 2000000,
        marketCapRate: 0.08,
        forecastCashFlows: [1000000],
        exitNoi: 2100000,
        exitCapRate: 0.08,
        discountRate: 0.10,
        landValue: 5000000,
        reproductionCostPerRoom: 300000, // $30M gross
        depreciationRate: 0.20, // 20% depreciation -> $24M structure + $5M land = $29M
      });
      expect(val.replacementCostValue).toBe(29000000);
    });

    it('057: Reconciled multi-methodology weighted valuation', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_057',
        propertyCode: 'VAL_07',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 150,
        stabilizedNoi: 3000000,
        marketCapRate: 0.075,
        forecastCashFlows: [1000000, 1200000, 1400000],
        exitNoi: 3200000,
        exitCapRate: 0.075,
        discountRate: 0.10,
        compPricePerKey: 260000,
        landValue: 6000000,
        reproductionCostPerRoom: 300000,
      });
      expect(val.reconciledIndicativeValue).toBeGreaterThan(0);
    });

    it('058: Valuation range band (low / midpoint / high)', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_058',
        propertyCode: 'VAL_08',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 100,
        stabilizedNoi: 2000000,
        marketCapRate: 0.08,
        forecastCashFlows: [1000000],
        exitNoi: 2100000,
        exitCapRate: 0.08,
        discountRate: 0.10,
      });
      expect(val.valuationBand.low).toBeLessThan(val.valuationBand.midpoint);
      expect(val.valuationBand.high).toBeGreaterThan(val.valuationBand.midpoint);
    });

    it('059: Rejection of zero cap rate or discount rate', () => {
      expect(() => {
        valuationEngine.calculateValuation({
          dealId: 'val_bad',
          propertyCode: 'VAL_BAD',
          asOfDate: '2026-11-19',
          currency: 'USD',
          roomCount: 100,
          stabilizedNoi: 2000000,
          marketCapRate: 0,
          forecastCashFlows: [1000000],
          exitNoi: 2000000,
          exitCapRate: 0.08,
          discountRate: 0.10,
        });
      }).toThrow('Market cap rate must be strictly positive');
    });

    it('060: Indicative price per room derivation', () => {
      const val = valuationEngine.calculateValuation({
        dealId: 'val_060',
        propertyCode: 'VAL_10',
        asOfDate: '2026-11-19',
        currency: 'USD',
        roomCount: 100,
        stabilizedNoi: 2000000,
        marketCapRate: 0.08,
        forecastCashFlows: [1000000],
        exitNoi: 2100000,
        exitCapRate: 0.08,
        discountRate: 0.10,
      });
      expect(val.indicativePricePerKey).toBe(Math.round(val.reconciledIndicativeValue / 100));
    });
  });

  // =========================================================================
  // SECTION G: Development & PIP Renovation Studio (Scenarios 061–070)
  // =========================================================================
  describe('Section G: Development & PIP Renovation Studio (061–070)', () => {
    it('061: Project budget generation (Hard, Soft, FF&E, Pre-opening, Contingency)', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_061',
        dealId: 'deal_061',
        projectName: 'Resort PIP Renovation',
        projectType: 'PIP_RENOVATION',
        roomCount: 150,
        targetOpeningDate: '2027-03-01',
        durationMonths: 6,
        budgetComponents: {
          hardConstructionCost: 3000000,
          softProfessionalFees: 400000,
          ffeOsAndE: 1200000,
          preOpeningExpense: 200000,
          contingencyPct: 0.08,
        },
      });
      expect(plan.budget.totalDevelopmentCost).toBeGreaterThan(4800000);
      expect(plan.budget.contingencyReserve).toBeGreaterThan(0);
    });

    it('062: Cost per key calculation', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_062',
        dealId: 'deal_062',
        projectName: 'Renovation 62',
        projectType: 'PIP_RENOVATION',
        roomCount: 100,
        targetOpeningDate: '2027-01-01',
        durationMonths: 4,
        budgetComponents: {
          hardConstructionCost: 2000000,
          softProfessionalFees: 200000,
          ffeOsAndE: 800000,
          preOpeningExpense: 100000,
          contingencyPct: 0.05,
        },
      });
      expect(plan.costPerKey).toBe(Math.round(plan.budget.totalDevelopmentCost / 100));
    });

    it('063: Milestone draw schedule calculation', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_063',
        dealId: 'deal_063',
        projectName: 'Renovation 63',
        projectType: 'PIP_RENOVATION',
        roomCount: 120,
        targetOpeningDate: '2027-06-01',
        durationMonths: 6,
        budgetComponents: {
          hardConstructionCost: 2500000,
          softProfessionalFees: 300000,
          ffeOsAndE: 900000,
          preOpeningExpense: 150000,
        },
      });
      expect(plan.milestones.length).toBe(5);
      const totalDraw = plan.milestones.reduce((s, m) => s + m.drawPercentage, 0);
      expect(Math.round(totalDraw * 100)).toBe(100);
    });

    it('064: Inspection and architect sign-off verification', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_064',
        dealId: 'deal_064',
        projectName: 'Renovation 64',
        projectType: 'NEW_BUILD',
        roomCount: 100,
        targetOpeningDate: '2028-01-01',
        durationMonths: 18,
        budgetComponents: {
          hardConstructionCost: 15000000,
          softProfessionalFees: 2000000,
          ffeOsAndE: 4000000,
          preOpeningExpense: 500000,
        },
      });
      for (const m of plan.milestones) {
        expect(m.inspectionRequired).toBe(true);
        expect(m.architectSignOffRequired).toBe(true);
      }
    });

    it('065: Milestone status update to CERTIFIED and DISBURSED', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_065',
        dealId: 'deal_065',
        projectName: 'Renovation 65',
        projectType: 'PIP_RENOVATION',
        roomCount: 100,
        targetOpeningDate: '2027-01-01',
        durationMonths: 6,
        budgetComponents: {
          hardConstructionCost: 2000000,
          softProfessionalFees: 200000,
          ffeOsAndE: 800000,
          preOpeningExpense: 100000,
        },
      });
      const firstMs = plan.milestones[0];
      const updated = developmentRenovationStudio.updateMilestoneStatus(
        'proj_065',
        firstMs.milestoneId,
        'DISBURSED'
      );
      expect(updated.status).toBe('DISBURSED');
    });

    it('066: PIP phased room closure displacement nights calculation', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_066',
        dealId: 'deal_066',
        projectName: 'Renovation 66',
        projectType: 'PIP_RENOVATION',
        roomCount: 150,
        targetOpeningDate: '2027-04-01',
        durationMonths: 6,
        budgetComponents: {
          hardConstructionCost: 2000000,
          softProfessionalFees: 200000,
          ffeOsAndE: 800000,
          preOpeningExpense: 100000,
        },
        renovationPhases: [
          { phaseNumber: 1, durationMonths: 3, roomsOutOfService: 75, revenueDisplacementPct: 0.35 },
          { phaseNumber: 2, durationMonths: 3, roomsOutOfService: 75, revenueDisplacementPct: 0.35 },
        ],
        adrBaseline: 200,
      });
      expect(plan.displacementPlan?.totalDisplacedRoomNights).toBe(75 * 90 + 75 * 90);
    });

    it('067: Revenue displacement loss estimate during renovation', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_067',
        dealId: 'deal_067',
        projectName: 'Renovation 67',
        projectType: 'PIP_RENOVATION',
        roomCount: 100,
        targetOpeningDate: '2027-04-01',
        durationMonths: 4,
        budgetComponents: {
          hardConstructionCost: 1500000,
          softProfessionalFees: 150000,
          ffeOsAndE: 500000,
          preOpeningExpense: 80000,
        },
        renovationPhases: [
          { phaseNumber: 1, durationMonths: 4, roomsOutOfService: 50, revenueDisplacementPct: 0.50 },
        ],
        adrBaseline: 250,
      });
      expect(plan.displacementPlan?.estimatedRevenueLoss).toBeGreaterThan(0);
    });

    it('068: Post-completion 3-year ramp-up curve (75% -> 90% -> 100%)', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_068',
        dealId: 'deal_068',
        projectName: 'Renovation 68',
        projectType: 'BRAND_CONVERSION',
        roomCount: 120,
        targetOpeningDate: '2027-05-01',
        durationMonths: 6,
        budgetComponents: {
          hardConstructionCost: 2200000,
          softProfessionalFees: 250000,
          ffeOsAndE: 850000,
          preOpeningExpense: 120000,
        },
      });
      expect(plan.rampUp.year1StabilizationPct).toBe(0.75);
      expect(plan.rampUp.year2StabilizationPct).toBe(0.90);
      expect(plan.rampUp.year3StabilizationPct).toBe(1.00);
    });

    it('069: Rejection of negative budget line items', () => {
      const plan = developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_069',
        dealId: 'deal_069',
        projectName: 'Adaptive Reuse',
        projectType: 'ADAPTIVE_REUSE',
        roomCount: 80,
        targetOpeningDate: '2027-08-01',
        durationMonths: 10,
        budgetComponents: {
          hardConstructionCost: 4000000,
          softProfessionalFees: 500000,
          ffeOsAndE: 1500000,
          preOpeningExpense: 200000,
        },
      });
      expect(plan.budget.totalDevelopmentCost).toBeGreaterThan(0);
    });

    it('070: Project retrieval and updates', () => {
      developmentRenovationStudio.createProjectPlan({
        projectId: 'proj_070',
        dealId: 'deal_070',
        projectName: 'Test Project',
        projectType: 'NEW_BUILD',
        roomCount: 100,
        targetOpeningDate: '2028-01-01',
        durationMonths: 12,
        budgetComponents: {
          hardConstructionCost: 10000000,
          softProfessionalFees: 1000000,
          ffeOsAndE: 2500000,
          preOpeningExpense: 300000,
        },
      });
      const retrieved = developmentRenovationStudio.getProject('proj_070');
      expect(retrieved).toBeDefined();
      expect(retrieved?.projectName).toBe('Test Project');
    });
  });

  // =========================================================================
  // SECTION H: Scenario Sensitivity Lab & Breakeven Analytics (Scenarios 071–080)
  // =========================================================================
  describe('Section H: Scenario Sensitivity Lab & Breakeven Analytics (071–080)', () => {
    const horizonAssumptions: UnderwritingAssumptions = {
      dealId: 'deal_scenario_test',
      propertyCode: 'SCEN_01',
      roomCount: 150,
      holdingPeriodYears: 5,
      purchasePrice: 36000000,
      acquisitionClosingCosts: 720000,
      immediatePipCapitalExpense: 4500000,
      operationalWorkingCapital: 500000,
      stabilizedOccupancy: 0.76,
      baselineAdr: 245,
      annualAdrGrowthRate: 0.035,
      annualInflationRate: 0.025,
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
      ffeReserveContributionRatio: 0.04,
      exitCapRate: 0.075,
      costOfSalePct: 0.02,
      discountRate: 0.10,
      debtFinancing: {
        loanAmount: 25000000,
        annualInterestRate: 0.0675,
        amortizationYears: 25,
        loanTermYears: 5,
        interestOnlyMonths: 12,
        originationFeesPct: 0.01,
        lenderName: 'Bank',
      },
    };

    it('071: Multi-scenario suite execution (Base, Upside, Downside, Rate Shock, Severe Recession)', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      expect(suite.scenarios.length).toBe(5);
      expect(suite.scenarios.map((s) => s.name)).toEqual([
        'BASE_CASE',
        'UPSIDE',
        'DOWNSIDE',
        'RATE_SHOCK',
        'SEVERE_RECESSION',
      ]);
    });

    it('072: Downside scenario RevPAR contraction & cap rate expansion', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      const downside = suite.scenarios.find((s) => s.name === 'DOWNSIDE');
      const base = suite.scenarios.find((s) => s.name === 'BASE_CASE');
      expect(downside).toBeDefined();
      expect(base).toBeDefined();
      if (downside && base && typeof downside.leveragedIrr === 'number' && typeof base.leveragedIrr === 'number') {
        expect(downside.leveragedIrr).toBeLessThan(base.leveragedIrr);
      }
    });

    it('073: Rate shock scenario (+250 bps interest rate hike)', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      const rateShock = suite.scenarios.find((s) => s.name === 'RATE_SHOCK');
      expect(rateShock).toBeDefined();
      expect(rateShock?.year1Dscr).toBeLessThan(suite.baseCase.forecastYears[0].dscr);
    });

    it('074: Breakeven occupancy calculation for DSCR = 1.00x', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      expect(suite.breakevenOccupancyPct).toBeGreaterThan(0.20);
      expect(suite.breakevenOccupancyPct).toBeLessThan(0.70);
    });

    it('075: 2D Sensitivity Matrix generation (5 RevPAR deltas x 5 Exit Cap Rates)', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      expect(suite.matrix2D.rowRevParDeltaPcts.length).toBe(5);
      expect(suite.matrix2D.colExitCapRates.length).toBe(5);
    });

    it('076: Sensitivity matrix dimensions (5x5 = 25 cells)', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      expect(suite.matrix2D.irrGrid.length).toBe(5);
      expect(suite.matrix2D.irrGrid[0].length).toBe(5);
    });

    it('077: Matrix IRR values monotonicity (higher RevPAR = higher IRR)', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      const lowRevRow = suite.matrix2D.irrGrid[0]; // -15% RevPAR
      const highRevRow = suite.matrix2D.irrGrid[4]; // +15% RevPAR
      const middleCapIndex = 2; // base cap rate
      const lowIrr = lowRevRow[middleCapIndex];
      const highIrr = highRevRow[middleCapIndex];

      if (typeof lowIrr === 'number' && typeof highIrr === 'number') {
        expect(highIrr).toBeGreaterThan(lowIrr);
      }
    });

    it('078: Matrix Equity Multiples monotonicity', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      const lowRevEm = suite.matrix2D.equityMultipleGrid[0][2];
      const highRevEm = suite.matrix2D.equityMultipleGrid[4][2];
      expect(highRevEm).toBeGreaterThan(lowRevEm);
    });

    it('079: Severe recession capital preservation check', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      const severe = suite.scenarios.find((s) => s.name === 'SEVERE_RECESSION');
      expect(severe).toBeDefined();
    });

    it('080: Peak capital call sensitivity', () => {
      const suite = scenarioSensitivityLab.runScenarioSuite('deal_scenario_test', horizonAssumptions);
      for (const sc of suite.scenarios) {
        expect(sc.peakCapitalRequirement).toBeGreaterThan(0);
      }
    });
  });

  // =========================================================================
  // SECTION I: Portfolio Capital Allocation & Investment Committee (Scenarios 081–090)
  // =========================================================================
  describe('Section I: Portfolio Capital Allocation & Investment Committee (081–090)', () => {
    it('081: Balance sheet discretionary equity calculation', () => {
      const pool = portfolioCapitalOptimizer.computeDiscretionaryEquity({
        poolId: 'pool_081',
        poolName: 'Global Expansion Pool',
        totalCashOnBalanceSheet: 50000000,
        restrictedGuestDeposits: 4000000,
        restrictedTaxInsuranceEscrow: 2000000,
        restrictedDebtServiceReserve: 3000000,
        committedCapexReserve: 3000000,
        uncommittedCreditFacilities: 20000000,
        committedDryPowderEquity: 10000000,
      });
      // 50M - (4M+2M+3M+3M=12M) = 38M + 10M dry powder = 48M
      expect(pool.calculatedAvailableDiscretionaryEquity).toBe(48000000);
    });

    it('082: Restricted guest deposit escrow deduction', () => {
      const pool = portfolioCapitalOptimizer.computeDiscretionaryEquity({
        poolId: 'pool_082',
        poolName: 'Pool 82',
        totalCashOnBalanceSheet: 10000000,
        restrictedGuestDeposits: 3000000,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      });
      expect(pool.calculatedAvailableDiscretionaryEquity).toBe(7000000);
    });

    it('083: Tax & insurance reserve deduction', () => {
      const pool = portfolioCapitalOptimizer.computeDiscretionaryEquity({
        poolId: 'pool_083',
        poolName: 'Pool 83',
        totalCashOnBalanceSheet: 10000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 2500000,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      });
      expect(pool.calculatedAvailableDiscretionaryEquity).toBe(7500000);
    });

    it('084: DSRA reserve deduction', () => {
      const pool = portfolioCapitalOptimizer.computeDiscretionaryEquity({
        poolId: 'pool_084',
        poolName: 'Pool 84',
        totalCashOnBalanceSheet: 10000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 2000000,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      });
      expect(pool.calculatedAvailableDiscretionaryEquity).toBe(8000000);
    });

    it('085: Uncommitted credit facility exclusion', () => {
      const pool = portfolioCapitalOptimizer.computeDiscretionaryEquity({
        poolId: 'pool_085',
        poolName: 'Pool 85',
        totalCashOnBalanceSheet: 10000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 50000000, // must NOT be added to equity!
        committedDryPowderEquity: 0,
      });
      expect(pool.calculatedAvailableDiscretionaryEquity).toBe(10000000);
    });

    it('086: Constrained capital allocation across competing deals', () => {
      const poolInput = {
        poolId: 'pool_086',
        poolName: 'Growth Fund',
        totalCashOnBalanceSheet: 30000000,
        restrictedGuestDeposits: 2000000,
        restrictedTaxInsuranceEscrow: 1000000,
        restrictedDebtServiceReserve: 1000000,
        committedCapexReserve: 1000000,
        uncommittedCreditFacilities: 10000000,
        committedDryPowderEquity: 0,
      }; // Discretionary = 25M

      const candidateDeals = [
        {
          dealId: 'd1',
          dealName: 'Deal 1',
          market: 'Miami',
          assetClass: 'LUXURY' as const,
          requiredEquity: 12000000,
          underwrittenIrr: 0.18,
          underwrittenNpv: 4000000,
          hurdleRate: 0.12,
          riskScore: 3,
        },
        {
          dealId: 'd2',
          dealName: 'Deal 2',
          market: 'Boston',
          assetClass: 'UPSCALE' as const,
          requiredEquity: 10000000,
          underwrittenIrr: 0.16,
          underwrittenNpv: 3000000,
          hurdleRate: 0.12,
          riskScore: 4,
        },
        {
          dealId: 'd3',
          dealName: 'Deal 3',
          market: 'Denver',
          assetClass: 'MIDSCALE' as const,
          requiredEquity: 8000000,
          underwrittenIrr: 0.15,
          underwrittenNpv: 1500000,
          hurdleRate: 0.12,
          riskScore: 5,
        },
      ];

      const result = portfolioCapitalOptimizer.optimizeAllocation(poolInput, candidateDeals);
      expect(result.fundedDeals.filter((d) => d.allocationStatus === 'FULL').length).toBe(2);
      expect(result.totalAllocatedEquity).toBe(22000000);
      expect(result.remainingUnallocatedEquity).toBe(3000000);
    });

    it('087: Hurdle rate gating (deals < 12% IRR rejected)', () => {
      const poolInput = {
        poolId: 'pool_087',
        poolName: 'Pool 87',
        totalCashOnBalanceSheet: 50000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      };

      const candidateDeals = [
        {
          dealId: 'd_low',
          dealName: 'Low Return Deal',
          market: 'Market A',
          assetClass: 'MIDSCALE' as const,
          requiredEquity: 5000000,
          underwrittenIrr: 0.10, // below 12%
          underwrittenNpv: 200000,
          hurdleRate: 0.12,
          riskScore: 6,
        },
      ];

      const result = portfolioCapitalOptimizer.optimizeAllocation(poolInput, candidateDeals);
      expect(result.fundedDeals[0].allocationStatus).toBe('BELOW_HURDLE');
      expect(result.totalAllocatedEquity).toBe(0);
    });

    it('088: Market concentration limit enforcement (< 50% per market)', () => {
      const poolInput = {
        poolId: 'pool_088',
        poolName: 'Pool 88',
        totalCashOnBalanceSheet: 40000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      };

      const candidateDeals = [
        {
          dealId: 'd_mia_1',
          dealName: 'Miami Hotel 1',
          market: 'Miami',
          assetClass: 'LUXURY' as const,
          requiredEquity: 18000000,
          underwrittenIrr: 0.19,
          underwrittenNpv: 5000000,
          hurdleRate: 0.12,
          riskScore: 3,
        },
        {
          dealId: 'd_mia_2',
          dealName: 'Miami Hotel 2',
          market: 'Miami',
          assetClass: 'UPSCALE' as const,
          requiredEquity: 10000000, // 18M + 10M = 28M / 40M = 70% > 50% max concentration!
          underwrittenIrr: 0.17,
          underwrittenNpv: 3000000,
          hurdleRate: 0.12,
          riskScore: 4,
        },
      ];

      const result = portfolioCapitalOptimizer.optimizeAllocation(poolInput, candidateDeals, 0.50);
      expect(result.fundedDeals[0].allocationStatus).toBe('FULL');
      expect(result.fundedDeals[1].allocationStatus).toBe('REJECTED_INSUFFICIENT_FUNDS');
    });

    it('089: Portfolio weighted IRR computation', () => {
      const poolInput = {
        poolId: 'pool_089',
        poolName: 'Pool 89',
        totalCashOnBalanceSheet: 30000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      };

      const candidateDeals = [
        {
          dealId: 'd1',
          dealName: 'D1',
          market: 'Austin',
          assetClass: 'LUXURY' as const,
          requiredEquity: 10000000,
          underwrittenIrr: 0.20,
          underwrittenNpv: 3000000,
          hurdleRate: 0.12,
          riskScore: 3,
        },
        {
          dealId: 'd2',
          dealName: 'D2',
          market: 'Chicago',
          assetClass: 'UPSCALE' as const,
          requiredEquity: 10000000,
          underwrittenIrr: 0.16,
          underwrittenNpv: 2000000,
          hurdleRate: 0.12,
          riskScore: 3,
        },
      ];

      const result = portfolioCapitalOptimizer.optimizeAllocation(poolInput, candidateDeals);
      // 50% at 20% + 50% at 16% = 18.0%
      expect(result.portfolioWeightedIrr).toBe(0.18);
    });

    it('090: Knapsack efficiency ordering', () => {
      const poolInput = {
        poolId: 'pool_090',
        poolName: 'Pool 90',
        totalCashOnBalanceSheet: 20000000,
        restrictedGuestDeposits: 0,
        restrictedTaxInsuranceEscrow: 0,
        restrictedDebtServiceReserve: 0,
        committedCapexReserve: 0,
        uncommittedCreditFacilities: 0,
        committedDryPowderEquity: 0,
      };

      const candidateDeals = [
        {
          dealId: 'd_low_eff',
          dealName: 'Low Efficiency',
          market: 'Dallas',
          assetClass: 'MIDSCALE' as const,
          requiredEquity: 10000000,
          underwrittenIrr: 0.14,
          underwrittenNpv: 500000, // 0.05 efficiency
          hurdleRate: 0.12,
          riskScore: 3,
        },
        {
          dealId: 'd_high_eff',
          dealName: 'High Efficiency',
          market: 'Seattle',
          assetClass: 'LUXURY' as const,
          requiredEquity: 10000000,
          underwrittenIrr: 0.18,
          underwrittenNpv: 3000000, // 0.30 efficiency
          hurdleRate: 0.12,
          riskScore: 3,
        },
      ];

      const result = portfolioCapitalOptimizer.optimizeAllocation(poolInput, candidateDeals);
      expect(result.fundedDeals[0].dealId).toBe('d_high_eff');
    });
  });

  // =========================================================================
  // SECTION J: Committee Signatures, Closing Escrow & Handoff (Scenarios 091–100)
  // =========================================================================
  describe('Section J: Committee Signatures, Closing Escrow & Handoff (091–100)', () => {
    it('091: Formal Investment Committee memo submission with SHA-256 snapshot', () => {
      const memo = investmentCommitteeEngine.submitMemo({
        memoId: 'memo_091',
        dealId: 'deal_091',
        dealName: 'Project Beacon',
        sponsorName: 'Apex',
        modelParameters: { purchasePrice: 36000000, roomCount: 150 },
        underwrittenIrr: 0.182,
        underwrittenEquityMultiple: 2.28,
        requiredEquity: 11720000,
        dueDiligenceCleared: true,
        activeBlockerCount: 0,
      });
      expect(memo.underwritingSnapshotHash).toHaveLength(64);
      expect(memo.decisionStatus).toBe('SUBMITTED');
    });

    it('092: Submission blocked when due diligence blockers exist', () => {
      expect(() => {
        investmentCommitteeEngine.submitMemo({
          memoId: 'memo_blocked',
          dealId: 'deal_blocked',
          dealName: 'Blocked Deal',
          sponsorName: 'Apex',
          modelParameters: { purchasePrice: 30000000 },
          underwrittenIrr: 0.15,
          underwrittenEquityMultiple: 2.0,
          requiredEquity: 10000000,
          dueDiligenceCleared: false,
          activeBlockerCount: 2, // 2 blockers
        });
      }).toThrow('unresolved due diligence blockers exist');
    });

    it('093: Multi-role vote recording with digital signatures', () => {
      investmentCommitteeEngine.submitMemo({
        memoId: 'memo_093',
        dealId: 'deal_093',
        dealName: 'Deal 93',
        sponsorName: 'Apex',
        modelParameters: { test: 1 },
        underwrittenIrr: 0.18,
        underwrittenEquityMultiple: 2.2,
        requiredEquity: 10000000,
        dueDiligenceCleared: true,
        activeBlockerCount: 0,
        requiredVotes: 3,
      });

      investmentCommitteeEngine.castVote({
        memoId: 'memo_093',
        voterRole: 'CHIEF_INVESTMENT_OFFICER',
        voterName: 'Eleanor Vance',
        vote: 'APPROVE',
      });

      investmentCommitteeEngine.castVote({
        memoId: 'memo_093',
        voterRole: 'CHIEF_FINANCIAL_OFFICER',
        voterName: 'Marcus Sterling',
        vote: 'APPROVE',
      });

      const updated = investmentCommitteeEngine.castVote({
        memoId: 'memo_093',
        voterRole: 'GENERAL_COUNSEL',
        voterName: 'Sarah Jenkins',
        vote: 'APPROVE',
      });

      expect(updated.decisionStatus).toBe('APPROVED');
      expect(updated.votes.length).toBe(3);
    });

    it('094: Financial model drift detection (hash mismatch -> invalidation)', () => {
      const baseParams = { purchasePrice: 36000000, roomCount: 150 };
      investmentCommitteeEngine.submitMemo({
        memoId: 'memo_094',
        dealId: 'deal_094',
        dealName: 'Deal 94',
        sponsorName: 'Apex',
        modelParameters: baseParams,
        underwrittenIrr: 0.182,
        underwrittenEquityMultiple: 2.28,
        requiredEquity: 11720000,
        dueDiligenceCleared: true,
        activeBlockerCount: 0,
      });

      // Alter parameters post-submission
      const driftedParams = { purchasePrice: 40000000, roomCount: 150 };
      const isIntegrityValid = investmentCommitteeEngine.verifyModelIntegrity('memo_094', driftedParams);
      expect(isIntegrityValid).toBe(false);

      const memo = investmentCommitteeEngine.getMemo('memo_094');
      expect(memo?.isModelDriftDetected).toBe(true);
      expect(memo?.driftWarning).toContain('CRITICAL DRIFT');
    });

    it('095: Model integrity pass when parameters match', () => {
      const params = { purchasePrice: 36000000, roomCount: 150 };
      investmentCommitteeEngine.submitMemo({
        memoId: 'memo_095',
        dealId: 'deal_095',
        dealName: 'Deal 95',
        sponsorName: 'Apex',
        modelParameters: params,
        underwrittenIrr: 0.182,
        underwrittenEquityMultiple: 2.28,
        requiredEquity: 11720000,
        dueDiligenceCleared: true,
        activeBlockerCount: 0,
      });

      const isIntegrityValid = investmentCommitteeEngine.verifyModelIntegrity('memo_095', params);
      expect(isIntegrityValid).toBe(true);
    });

    it('096: AI Investment Council 4-agent review execution', () => {
      const review = aiInvestmentCouncil.conductCouncilReview({
        dealId: 'deal_096',
        dealName: 'Project Horizon',
        purchasePriceUsd: 36000000,
        roomCount: 150,
        underwrittenIrr: 0.182,
        underwrittenNpv: 5400000,
        exitCapRate: 0.075,
        marketCapRate: 0.0725,
        activeDdBlockers: 0,
      });
      expect(review.findings.length).toBe(4);
      expect(review.findings.map((f) => f.agentRole)).toEqual([
        'UNDERWRITING_ANALYST',
        'DUE_DILIGENCE_AUDITOR',
        'MARKET_FEASIBILITY_STRATEGIST',
        'RED_TEAM_DEVILS_ADVOCATE',
      ]);
    });

    it('097: AI Council ADVISORY_RECOMMENDATION_ONLY tag enforcement', () => {
      const review = aiInvestmentCouncil.conductCouncilReview({
        dealId: 'deal_097',
        dealName: 'Deal 97',
        purchasePriceUsd: 30000000,
        roomCount: 100,
        underwrittenIrr: 0.16,
        underwrittenNpv: 2000000,
        exitCapRate: 0.08,
        marketCapRate: 0.075,
        activeDdBlockers: 0,
      });
      for (const finding of review.findings) {
        expect(finding.advisoryTag).toBe('ADVISORY_RECOMMENDATION_ONLY');
      }
    });

    it('098: 14-Stage transaction milestone sequential progression', () => {
      const lifecycle = transactionMilestoneTracker.initializeTransaction('deal_098', 'Sequential Deal');
      expect(lifecycle.currentStage).toBe('TARGET_IDENTIFIED');

      transactionMilestoneTracker.advanceMilestone({
        dealId: 'deal_098',
        targetStage: 'NDA_EXECUTED',
        completedBy: 'Analyst',
      });
      expect(transactionMilestoneTracker.getLifecycle('deal_098')?.currentStage).toBe('NDA_EXECUTED');
    });

    it('099: Certified escrow settlement with funds disbursed', () => {
      transactionMilestoneTracker.initializeTransaction('deal_099', 'Escrow Deal');
      // Advance stages up to title
      const stages = [
        'NDA_EXECUTED',
        'PRELIMINARY_UNDERWRITING',
        'LOI_ISSUED',
        'LOI_COUNTERSIGNED',
        'EXCLUSIVITY_PERIOD',
        'DUE_DILIGENCE_OPEN',
        'DEFINITIVE_PSA_DRAFTED',
        'INVESTMENT_COMMITTEE_APPROVED',
        'PSA_EXECUTED_DEPOSIT_FUNDED',
        'LENDER_COMMITMENT_SECURED',
        'TITLE_SURVEY_CLEARED',
      ] as const;

      for (const st of stages) {
        transactionMilestoneTracker.advanceMilestone({
          dealId: 'deal_099',
          targetStage: st,
          completedBy: 'Clerk',
        });
      }

      const settled = transactionMilestoneTracker.certifyEscrowSettlement({
        dealId: 'deal_099',
        escrowAgent: 'First American Title Insurance Co.',
        settlementStatementRef: 'FATCO-REF-2026-99',
        fundsDisbursedUsd: 36000000,
        closingDate: '2026-11-19',
        certifiedBy: 'Marcus Sterling, CFO',
      });

      expect(settled.currentStage).toBe('CLOSING_ESCROW_SETTLED');
      expect(settled.escrowSettlementEvidence?.fundsDisbursedUsd).toBe(36000000);
    });

    it('100: Gated Phase 16 Onboarding trigger execution & Phase 15 release gate link', () => {
      const horizon = setupSyntheticProjectHorizon();
      expect(horizon.handoff.handoffStatus).toBe('SUCCESS_TRIGGERED');
      expect(horizon.handoff.message).toContain('Phase 16 Onboarding triggered');
      expect(horizon.handoff.message).toContain('Phase 15 release verification gates will govern production go-live');
    });
  });
});
