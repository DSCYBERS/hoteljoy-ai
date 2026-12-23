import { describe, it, expect, beforeEach } from 'vitest';
import {
  resetAllIntelligenceServices,
  masterDataMappingService,
  dataContractsEngineService,
  temporalIntelligenceService,
  dataTrustFirewallService,
  reconciliationEngineV2Service,
  portfolioComparabilityEngineService,
  executiveAiGatewayService,
  executiveDecisionMemoryService,
  reportFactoryV2Service,
  analyticsReliabilityCostService,
} from '../src/lib/intelligence';

describe('Phase 14 V2 Ultimate: Enterprise Intelligence Fabric, Data Trust & Executive Command Cloud', () => {
  const TENANT_A = 'tenant_grand_horizon';
  const TENANT_B = 'tenant_summit_luxury';
  const PROP_BAY = 'prop_horizon_bay';
  const PROP_PALACE = 'prop_horizon_palace';
  const DATE_TODAY = '2026-11-18';
  const DATE_YESTERDAY = '2026-11-17';

  beforeEach(() => {
    resetAllIntelligenceServices();
  });

  // =========================================================================
  // GROUP 1: MASTER DATA RELATIONSHIP & MULTI-ENTITY IDENTITY (Scenarios 01-06)
  // =========================================================================
  describe('Group 1: Master Data & Multi-Entity Identity Mapping', () => {
    it('01: registers canonical property mapping without mutating source PMS ID', () => {
      const map = masterDataMappingService.registerMapping({
        id: 'map-pms-01',
        tenantId: TENANT_A,
        entityType: 'PROPERTY',
        canonicalId: 'canonical_prop_horizon_bay',
        canonicalName: 'Grand Horizon Bay Resort',
        sourceSystem: 'PMS',
        sourceEntityId: 'pms_prop_101',
      });

      expect(map.status).toBe('ACTIVE');
      expect(map.canonicalId).toBe('canonical_prop_horizon_bay');
      expect(map.sourceEntityId).toBe('pms_prop_101');
    });

    it('02: registers legal entity and cost center mappings across departments', () => {
      const legal = masterDataMappingService.registerMapping({
        id: 'map-legal-01',
        tenantId: TENANT_A,
        entityType: 'LEGAL_ENTITY',
        canonicalId: 'canonical_entity_horizon_opco',
        canonicalName: 'Horizon Bay OpCo LLC',
        sourceSystem: 'GL',
        sourceEntityId: 'gl_legal_990',
      });
      expect(legal.entityType).toBe('LEGAL_ENTITY');

      const cc = masterDataMappingService.registerMapping({
        id: 'map-cc-01',
        tenantId: TENANT_A,
        entityType: 'COST_CENTER',
        canonicalId: 'canonical_cc_housekeeping',
        canonicalName: 'Housekeeping Operations',
        sourceSystem: 'WORKFORCE',
        sourceEntityId: 'hcm_dept_hsk_01',
      });
      expect(cc.entityType).toBe('COST_CENTER');
    });

    it('03: detects identity collision when same source key is assigned to different canonical entity', () => {
      masterDataMappingService.registerMapping({
        id: 'map-valid-01',
        tenantId: TENANT_A,
        entityType: 'PROPERTY',
        canonicalId: 'canonical_prop_bay',
        canonicalName: 'Horizon Bay',
        sourceSystem: 'PMS',
        sourceEntityId: 'pms_prop_common_key',
      });

      // Attempt to map same PMS ID to different property in same tenant
      const collision = masterDataMappingService.registerMapping({
        id: 'map-colliding-02',
        tenantId: TENANT_A,
        entityType: 'PROPERTY',
        canonicalId: 'canonical_prop_palace',
        canonicalName: 'Horizon Palace',
        sourceSystem: 'PMS',
        sourceEntityId: 'pms_prop_common_key',
      });

      expect(collision.status).toBe('CONFLICT_DETECTED');
      expect(collision.conflictReason).toContain('Collision detected');
    });

    it('04: resolves canonical ID as of a specific effective date range', () => {
      masterDataMappingService.registerMapping({
        id: 'map-eff-01',
        tenantId: TENANT_A,
        entityType: 'CHANNEL',
        canonicalId: 'canonical_ch_direct_web',
        canonicalName: 'Direct Booking Engine',
        sourceSystem: 'OTA',
        sourceEntityId: 'ota_src_direct',
        effectiveFrom: '2026-01-01T00:00:00Z',
        effectiveTo: '2026-12-31T23:59:59Z',
      });

      const resolved = masterDataMappingService.resolveCanonicalId(
        TENANT_A,
        'OTA',
        'ota_src_direct',
        '2026-06-15T12:00:00Z'
      );
      expect(resolved).toBe('canonical_ch_direct_web');
    });

    it('05: excludes expired mappings outside effective date window', () => {
      masterDataMappingService.registerMapping({
        id: 'map-old-01',
        tenantId: TENANT_A,
        entityType: 'BRAND',
        canonicalId: 'canonical_brand_horizon_vintage',
        canonicalName: 'Horizon Vintage Flag',
        sourceSystem: 'PMS',
        sourceEntityId: 'pms_brand_old',
        effectiveFrom: '2024-01-01T00:00:00Z',
        effectiveTo: '2025-01-01T00:00:00Z', // Expired in 2025
      });

      const resolved = masterDataMappingService.resolveCanonicalId(
        TENANT_A,
        'PMS',
        'pms_brand_old',
        '2026-11-18T00:00:00Z' // Querying in late 2026
      );
      expect(resolved).toBeUndefined();
    });

    it('06: lists mappings filtered by tenant and entity type', () => {
      masterDataMappingService.registerMapping({
        id: 'm1',
        tenantId: TENANT_A,
        entityType: 'ROOM_TYPE',
        canonicalId: 'canon_rt_deluxe',
        canonicalName: 'Deluxe King',
        sourceSystem: 'PMS',
        sourceEntityId: 'rt_pms_dlx',
      });
      masterDataMappingService.registerMapping({
        id: 'm2',
        tenantId: TENANT_B,
        entityType: 'ROOM_TYPE',
        canonicalId: 'canon_rt_suite',
        canonicalName: 'Presidential Suite',
        sourceSystem: 'PMS',
        sourceEntityId: 'rt_pms_ste',
      });

      const tenantAList = masterDataMappingService.listMappings(TENANT_A, 'ROOM_TYPE');
      expect(tenantAList.length).toBe(1);
      expect(tenantAList[0].id).toBe('m1');
    });
  });

  // =========================================================================
  // GROUP 2: DATA CONTRACTS AS CODE & LAB TESTING (Scenarios 07-12)
  // =========================================================================
  describe('Group 2: Data Contracts as Code & Contract Test Laboratory', () => {
    it('07: registers data product contract in DRAFT state with schema and residency rules', () => {
      const contract = dataContractsEngineService.registerContractDraft({
        contractId: 'contract.pms.reservations',
        version: 2,
        ownerTeam: 'front-office-tech',
        sourceSystem: 'PMS',
        datasetId: 'pms.reservations',
        requiredFields: ['reservationId', 'propertyId', 'roomRevenueMinorUnits'],
        primaryKeys: ['reservationId'],
        tenantField: 'tenantId',
        currencyFields: ['roomRevenueMinorUnits'],
        freshnessSLASeconds: 180,
        dataClassification: 'CONFIDENTIAL',
        residencyRules: ['US_EAST', 'EU_CENTRAL'],
        permittedConsumers: ['analytics.executive', 'reconciliation.pms_gl'],
      });

      expect(contract.status).toBe('DRAFT');
      expect(contract.version).toBe(2);
    });

    it('08: laboratory test fails when required tenant field is missing', () => {
      const contract = dataContractsEngineService.registerContractDraft({
        contractId: 'contract.pos.orders',
        version: 1,
        ownerTeam: 'fnb-dining-tech',
        sourceSystem: 'POS',
        datasetId: 'pos.orders',
        requiredFields: ['orderId'],
        primaryKeys: ['orderId'],
        tenantField: 'tenantId',
        currencyFields: [],
        freshnessSLASeconds: 300,
        dataClassification: 'INTERNAL',
        residencyRules: ['GLOBAL'],
        permittedConsumers: ['analytics.executive'],
      });

      const report = dataContractsEngineService.runContractLaboratoryTest(contract, {
        orderId: 'ord_901',
        // tenantId intentionally omitted
      });

      expect(report.outcome).toBe('BLOCKED');
      expect(report.findings.some((f) => f.ruleCode === 'CONTRACT_MISSING_TENANT_ID')).toBe(true);
    });

    it('09: laboratory test blocks activation when currency is not in integer minor units (cents)', () => {
      const contract = dataContractsEngineService.registerContractDraft({
        contractId: 'contract.gl.journals',
        version: 1,
        ownerTeam: 'finance-tech',
        sourceSystem: 'GL',
        datasetId: 'gl.journal_entries',
        requiredFields: ['journalId', 'tenantId', 'amountMinorUnits'],
        primaryKeys: ['journalId'],
        tenantField: 'tenantId',
        currencyFields: ['amountMinorUnits'],
        freshnessSLASeconds: 600,
        dataClassification: 'RESTRICTED',
        residencyRules: ['GLOBAL'],
        permittedConsumers: ['analytics.finance'],
      });

      const report = dataContractsEngineService.runContractLaboratoryTest(contract, {
        journalId: 'je_1001',
        tenantId: TENANT_A,
        amountMinorUnits: 1450.75, // Floating decimal instead of integer!
      });

      expect(report.outcome).toBe('BLOCKED');
      expect(report.findings.some((f) => f.ruleCode === 'CONTRACT_CURRENCY_NOT_INTEGER_MINOR_UNITS')).toBe(true);
    });

    it('10: laboratory test blocks activation when payload processing region is unauthorized', () => {
      const contract = dataContractsEngineService.registerContractDraft({
        contractId: 'contract.eu.passports',
        version: 1,
        ownerTeam: 'guest-identity-tech',
        sourceSystem: 'PMS',
        datasetId: 'pms.eu_passports',
        requiredFields: ['passportId', 'tenantId'],
        primaryKeys: ['passportId'],
        tenantField: 'tenantId',
        currencyFields: [],
        freshnessSLASeconds: 300,
        dataClassification: 'RESTRICTED',
        residencyRules: ['EU_CENTRAL'], // Strict EU only
        permittedConsumers: ['security.audit'],
      });

      const report = dataContractsEngineService.runContractLaboratoryTest(contract, {
        passportId: 'pass_eu_819',
        tenantId: TENANT_A,
        region: 'US_EAST', // Forbidden region!
      });

      expect(report.outcome).toBe('BLOCKED');
      expect(report.findings.some((f) => f.ruleCode === 'CONTRACT_UNAPPROVED_PROCESSING_REGION')).toBe(true);
    });

    it('11: laboratory test passes when all mandatory schema and residency rules are satisfied', () => {
      const contract = dataContractsEngineService.registerContractDraft({
        contractId: 'contract.iot.meters',
        version: 1,
        ownerTeam: 'iot-facilities-tech',
        sourceSystem: 'BUILDING_IOT',
        datasetId: 'iot.telemetry',
        requiredFields: ['meterId', 'tenantId'],
        primaryKeys: ['meterId'],
        tenantField: 'tenantId',
        currencyFields: [],
        freshnessSLASeconds: 60,
        dataClassification: 'INTERNAL',
        residencyRules: ['GLOBAL'],
        permittedConsumers: ['analytics.facilities'],
      });

      const report = dataContractsEngineService.runContractLaboratoryTest(contract, {
        meterId: 'mtr_chiller_01',
        tenantId: TENANT_A,
        region: 'GLOBAL',
      });

      expect(report.outcome).toBe('PASS');
      expect(report.findings.length).toBe(0);
    });

    it('12: activates contract and deprecates previous active version', () => {
      dataContractsEngineService.registerContractDraft({
        contractId: 'contract.pms.rev',
        version: 1,
        ownerTeam: 'pms-team',
        sourceSystem: 'PMS',
        datasetId: 'pms.res',
        requiredFields: ['resId', 'tenantId'],
        primaryKeys: ['resId'],
        tenantField: 'tenantId',
        currencyFields: [],
        freshnessSLASeconds: 120,
        dataClassification: 'INTERNAL',
        residencyRules: ['GLOBAL'],
        permittedConsumers: ['analytics.exec'],
      });
      dataContractsEngineService.activateContract('contract.pms.rev', 1);

      dataContractsEngineService.registerContractDraft({
        contractId: 'contract.pms.rev',
        version: 2,
        ownerTeam: 'pms-team',
        sourceSystem: 'PMS',
        datasetId: 'pms.res',
        requiredFields: ['resId', 'tenantId'],
        primaryKeys: ['resId'],
        tenantField: 'tenantId',
        currencyFields: [],
        freshnessSLASeconds: 120,
        dataClassification: 'INTERNAL',
        residencyRules: ['GLOBAL'],
        permittedConsumers: ['analytics.exec'],
      });

      const v2 = dataContractsEngineService.activateContract('contract.pms.rev', 2);
      expect(v2.status).toBe('ACTIVE');

      const activeNow = dataContractsEngineService.getActiveContract('contract.pms.rev');
      expect(activeNow?.version).toBe(2);
    });
  });

  // =========================================================================
  // GROUP 3: TEMPORAL INTELLIGENCE & HISTORICAL REPLAY (Scenarios 13-18)
  // =========================================================================
  describe('Group 3: Temporal Intelligence & Historical Replay', () => {
    it('13: records bitemporal snapshot with distinct event, recorded, and business dates', () => {
      const snap = temporalIntelligenceService.recordSnapshot({
        id: 'ts-01',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: DATE_YESTERDAY,
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-17T18:30:00Z',
        sourceEffectiveAt: '2026-11-17T23:59:59Z',
        sourceRecordedAt: '2026-11-18T01:15:00Z',
        ingestedAt: '2026-11-18T01:16:00Z',
        asOfCutoff: '2026-11-18T02:00:00Z',
        roomsAvailable: 100,
        roomsSold: 85,
        roomRevenueMinorUnits: 2125000,
        totalRevenueMinorUnits: 2950000,
        gopMinorUnits: 1180000,
        laborCostMinorUnits: 790000,
        trustStatus: 'VERIFIED',
      });

      expect(snap.propertyBusinessDate).toBe(DATE_YESTERDAY);
      expect(snap.roomsSold).toBe(85);
    });

    it('14: queries historical report as-of an earlier cutoff date', () => {
      temporalIntelligenceService.recordSnapshot({
        id: 'ts-early',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: DATE_YESTERDAY,
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-17T18:30:00Z',
        sourceEffectiveAt: '2026-11-17T23:59:59Z',
        sourceRecordedAt: '2026-11-18T01:15:00Z',
        ingestedAt: '2026-11-18T01:16:00Z',
        asOfCutoff: '2026-11-18T02:00:00Z', // Early morning cutoff
        roomsAvailable: 100,
        roomsSold: 85,
        roomRevenueMinorUnits: 2125000,
        totalRevenueMinorUnits: 2950000,
        gopMinorUnits: 1180000,
        laborCostMinorUnits: 790000,
        trustStatus: 'VERIFIED',
      });

      const asOf = temporalIntelligenceService.queryAsOfCutoff(
        TENANT_A,
        PROP_BAY,
        DATE_YESTERDAY,
        '2026-11-18T02:30:00Z'
      );
      expect(asOf).toBeDefined();
      expect(asOf?.totalRevenueMinorUnits).toBe(2950000);
    });

    it('15: returns latest corrected view as-of current system time', () => {
      temporalIntelligenceService.recordSnapshot({
        id: 'ts-v1',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: DATE_YESTERDAY,
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-17T18:00:00Z',
        sourceEffectiveAt: '2026-11-17T23:59:59Z',
        sourceRecordedAt: '2026-11-18T02:00:00Z',
        ingestedAt: '2026-11-18T02:01:00Z',
        asOfCutoff: '2026-11-18T02:00:00Z',
        roomsAvailable: 100,
        roomsSold: 80,
        roomRevenueMinorUnits: 2000000,
        totalRevenueMinorUnits: 2800000,
        gopMinorUnits: 1100000,
        laborCostMinorUnits: 790000,
        trustStatus: 'VERIFIED',
      });

      // Subsequent afternoon adjustment entry
      temporalIntelligenceService.recordSnapshot({
        id: 'ts-v2',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: DATE_YESTERDAY,
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-17T18:00:00Z',
        sourceEffectiveAt: '2026-11-17T23:59:59Z',
        sourceRecordedAt: '2026-11-18T16:00:00Z',
        ingestedAt: '2026-11-18T16:01:00Z',
        asOfCutoff: '2026-11-18T16:00:00Z', // Late afternoon cutoff
        roomsAvailable: 100,
        roomsSold: 82,
        roomRevenueMinorUnits: 2050000,
        totalRevenueMinorUnits: 2850000,
        gopMinorUnits: 1130000,
        laborCostMinorUnits: 790000,
        trustStatus: 'VERIFIED',
      });

      const current = temporalIntelligenceService.compareHistoricalVsCurrentView(
        TENANT_A,
        PROP_BAY,
        DATE_YESTERDAY,
        '2026-11-18T02:00:00Z'
      );
      expect(current.isRestatementRequired).toBe(true);
      expect(current.revenueDeltaMinorUnits).toBe(50000); // +$500.00
      expect(current.gopDeltaMinorUnits).toBe(30000);     // +$300.00
    });

    it('16: identifies restatement requirement when late-arriving adjustments alter historical totals', () => {
      temporalIntelligenceService.recordSnapshot({
        id: 'ts-hist',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: '2026-10-31',
        financialAccountingDate: '2026-10-01',
        eventOccurredAt: '2026-10-31T20:00:00Z',
        sourceEffectiveAt: '2026-10-31T23:59:59Z',
        sourceRecordedAt: '2026-11-01T03:00:00Z',
        ingestedAt: '2026-11-01T03:05:00Z',
        asOfCutoff: '2026-11-01T04:00:00Z',
        roomsAvailable: 100,
        roomsSold: 90,
        roomRevenueMinorUnits: 2500000,
        totalRevenueMinorUnits: 3200000,
        gopMinorUnits: 1300000,
        laborCostMinorUnits: 800000,
        trustStatus: 'VERIFIED',
      });

      temporalIntelligenceService.recordSnapshot({
        id: 'ts-corrected',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: '2026-10-31',
        financialAccountingDate: '2026-10-01',
        eventOccurredAt: '2026-10-31T20:00:00Z',
        sourceEffectiveAt: '2026-10-31T23:59:59Z',
        sourceRecordedAt: '2026-11-10T12:00:00Z', // 10 days later audit adjust
        ingestedAt: '2026-11-10T12:05:00Z',
        asOfCutoff: '2026-11-10T13:00:00Z',
        roomsAvailable: 100,
        roomsSold: 90,
        roomRevenueMinorUnits: 2480000,
        totalRevenueMinorUnits: 3180000,
        gopMinorUnits: 1280000,
        laborCostMinorUnits: 800000,
        trustStatus: 'VERIFIED',
      });

      const res = temporalIntelligenceService.compareHistoricalVsCurrentView(
        TENANT_A,
        PROP_BAY,
        '2026-10-31',
        '2026-11-01T04:00:00Z'
      );
      expect(res.isRestatementRequired).toBe(true);
      expect(res.explanation).toContain('Restatement detected');
    });

    it('17: calculates exact revenue and GOP deltas between historical and corrected views', () => {
      temporalIntelligenceService.recordSnapshot({
        id: 's-h',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: '2026-11-05',
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-05T20:00:00Z',
        sourceEffectiveAt: '2026-11-05T23:59:59Z',
        sourceRecordedAt: '2026-11-06T02:00:00Z',
        ingestedAt: '2026-11-06T02:05:00Z',
        asOfCutoff: '2026-11-06T03:00:00Z',
        roomsAvailable: 100,
        roomsSold: 80,
        roomRevenueMinorUnits: 2000000,
        totalRevenueMinorUnits: 2500000,
        gopMinorUnits: 1000000,
        laborCostMinorUnits: 600000,
        trustStatus: 'VERIFIED',
      });

      temporalIntelligenceService.recordSnapshot({
        id: 's-c',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: '2026-11-05',
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-05T20:00:00Z',
        sourceEffectiveAt: '2026-11-05T23:59:59Z',
        sourceRecordedAt: '2026-11-15T02:00:00Z',
        ingestedAt: '2026-11-15T02:05:00Z',
        asOfCutoff: '2026-11-15T03:00:00Z',
        roomsAvailable: 100,
        roomsSold: 80,
        roomRevenueMinorUnits: 2000000,
        totalRevenueMinorUnits: 2600000, // +100,000 revenue
        gopMinorUnits: 1050000,          // +50,000 GOP
        laborCostMinorUnits: 600000,
        trustStatus: 'VERIFIED',
      });

      const res = temporalIntelligenceService.compareHistoricalVsCurrentView(
        TENANT_A,
        PROP_BAY,
        '2026-11-05',
        '2026-11-06T03:00:00Z'
      );
      expect(res.revenueDeltaMinorUnits).toBe(100000);
      expect(res.gopDeltaMinorUnits).toBe(50000);
    });

    it('18: confirms zero variance when no subsequent adjustments have occurred', () => {
      temporalIntelligenceService.recordSnapshot({
        id: 's-single',
        tenantId: TENANT_A,
        propertyId: PROP_BAY,
        propertyBusinessDate: '2026-11-10',
        financialAccountingDate: '2026-11-01',
        eventOccurredAt: '2026-11-10T20:00:00Z',
        sourceEffectiveAt: '2026-11-10T23:59:59Z',
        sourceRecordedAt: '2026-11-11T02:00:00Z',
        ingestedAt: '2026-11-11T02:05:00Z',
        asOfCutoff: '2026-11-11T03:00:00Z',
        roomsAvailable: 100,
        roomsSold: 70,
        roomRevenueMinorUnits: 1800000,
        totalRevenueMinorUnits: 2200000,
        gopMinorUnits: 900000,
        laborCostMinorUnits: 550000,
        trustStatus: 'VERIFIED',
      });

      const res = temporalIntelligenceService.compareHistoricalVsCurrentView(
        TENANT_A,
        PROP_BAY,
        '2026-11-10',
        '2026-11-11T03:00:00Z'
      );
      expect(res.isRestatementRequired).toBe(false);
      expect(res.explanation).toContain('Zero variance');
    });
  });

  // =========================================================================
  // GROUP 4: DATA TRUST FIREWALL & 7-STAGE PIPELINE (Scenarios 19-24)
  // =========================================================================
  describe('Group 4: Data Trust Firewall & 7-Stage Pipeline', () => {
    it('19: evaluates 7-stage pipeline (Capture, Validate, Reconcile, Classify, Calculate, Assess, Publish)', () => {
      const res = dataTrustFirewallService.evaluatePipeline({
        evaluationId: 'eval-pipe-01',
        tenantId: TENANT_A,
        datasetId: 'pms.reservations',
        businessDate: DATE_TODAY,
        isSchemaValid: true,
        isFresh: true,
        isTrialBalanceEqual: true,
        hasCrossSystemDiscrepancy: false,
        isClassificationApproved: true,
        isCalculationValid: true,
      });

      expect(res.stageResults.length).toBeGreaterThanOrEqual(7);
      expect(res.finalOutcome).toBe('VERIFIED');
      expect(res.isPublishable).toBe(true);
    });

    it('20: yields VERIFIED outcome and permits publication when all stages pass', () => {
      const res = dataTrustFirewallService.evaluatePipeline({
        evaluationId: 'eval-pipe-02',
        tenantId: TENANT_A,
        datasetId: 'gl.journal_entries',
        businessDate: DATE_TODAY,
        isSchemaValid: true,
        isFresh: true,
        isTrialBalanceEqual: true,
        hasCrossSystemDiscrepancy: false,
        isClassificationApproved: true,
        isCalculationValid: true,
      });

      expect(res.finalOutcome).toBe('VERIFIED');
      expect(res.isPublishable).toBe(true);
    });

    it('21: fails closed and marks outcome as BLOCKED when trial balance is unbalanced', () => {
      const res = dataTrustFirewallService.evaluatePipeline({
        evaluationId: 'eval-pipe-03',
        tenantId: TENANT_A,
        datasetId: 'gl.journal_entries',
        businessDate: DATE_TODAY,
        isSchemaValid: true,
        isFresh: true,
        isTrialBalanceEqual: false, // Critical failure
        hasCrossSystemDiscrepancy: false,
        isClassificationApproved: true,
        isCalculationValid: true,
      });

      expect(res.finalOutcome).toBe('BLOCKED');
      expect(res.isPublishable).toBe(false);
      expect(res.discrepancies.some((d) => d.includes('Trial Balance inequality'))).toBe(true);
    });

    it('22: marks outcome as BLOCKED when contract schema validation fails', () => {
      const res = dataTrustFirewallService.evaluatePipeline({
        evaluationId: 'eval-pipe-04',
        tenantId: TENANT_A,
        datasetId: 'pos.orders',
        businessDate: DATE_TODAY,
        isSchemaValid: false,
        isFresh: true,
        isTrialBalanceEqual: true,
        hasCrossSystemDiscrepancy: false,
        isClassificationApproved: true,
        isCalculationValid: true,
      });

      expect(res.finalOutcome).toBe('BLOCKED');
      expect(res.isPublishable).toBe(false);
    });

    it('23: marks outcome as STALE and blocks publication when ingestion exceeds freshness SLA', () => {
      const res = dataTrustFirewallService.evaluatePipeline({
        evaluationId: 'eval-pipe-05',
        tenantId: TENANT_A,
        datasetId: 'iot.meters',
        businessDate: DATE_TODAY,
        isSchemaValid: true,
        isFresh: false, // Stale!
        isTrialBalanceEqual: true,
        hasCrossSystemDiscrepancy: false,
        isClassificationApproved: true,
        isCalculationValid: true,
      });

      expect(res.finalOutcome).toBe('STALE');
      expect(res.isPublishable).toBe(false);
    });

    it('24: marks outcome as DEGRADED when soft cross-system discrepancy exists', () => {
      const res = dataTrustFirewallService.evaluatePipeline({
        evaluationId: 'eval-pipe-06',
        tenantId: TENANT_A,
        datasetId: 'hcm.punches',
        businessDate: DATE_TODAY,
        isSchemaValid: true,
        isFresh: true,
        isTrialBalanceEqual: true,
        hasCrossSystemDiscrepancy: true, // Soft variance
        isClassificationApproved: true,
        isCalculationValid: true,
      });

      expect(res.finalOutcome).toBe('DEGRADED');
      expect(res.isPublishable).toBe(true); // Permitted with degradation warning
    });
  });

  // =========================================================================
  // GROUP 5: CROSS-SYSTEM RECONCILIATION 2.0 (10 PAIRS) (Scenarios 25-30)
  // =========================================================================
  describe('Group 5: Cross-System Reconciliation 2.0 (10 Pairs)', () => {
    it('25: reconciles Guest Deposits liability ledger against General Ledger', () => {
      const run = reconciliationEngineV2Service.runReconciliation({
        id: 'rec-v2-01',
        tenantId: TENANT_A,
        pairType: 'GUEST_DEPOSITS_GL',
        sourceSystem: 'PMS_FOLIO',
        targetSystem: 'GL_ACCOUNTING',
        sourceAmountMinorUnits: 4250000,
        targetAmountMinorUnits: 4250000,
      });

      expect(run.isBalanced).toBe(true);
      expect(run.status).toBe('BALANCED');
      expect(run.varianceMinorUnits).toBe(0);
    });

    it('26: reconciles Corporate AR subledger against General Ledger control account', () => {
      const run = reconciliationEngineV2Service.runReconciliation({
        id: 'rec-v2-02',
        tenantId: TENANT_A,
        pairType: 'CORPORATE_AR_GL',
        sourceSystem: 'AR_CITY_LEDGER',
        targetSystem: 'GL_CONTROL_1100',
        sourceAmountMinorUnits: 11520000,
        targetAmountMinorUnits: 11520000,
      });

      expect(run.isBalanced).toBe(true);
    });

    it('27: reconciles Procurement purchase orders against AP invoice accruals', () => {
      const run = reconciliationEngineV2Service.runReconciliation({
        id: 'rec-v2-03',
        tenantId: TENANT_A,
        pairType: 'PROCUREMENT_AP',
        sourceSystem: 'PROCUREMENT_GRN',
        targetSystem: 'AP_INVOICE_LEDGER',
        sourceAmountMinorUnits: 3140000,
        targetAmountMinorUnits: 3140000,
      });

      expect(run.isBalanced).toBe(true);
    });

    it('28: reconciles Workforce punch hours against Payroll wage expense ledger', () => {
      const run = reconciliationEngineV2Service.runReconciliation({
        id: 'rec-v2-04',
        tenantId: TENANT_A,
        pairType: 'PAYROLL_GL',
        sourceSystem: 'HCM_PUNCHES',
        targetSystem: 'GL_PAYROLL_ACCRUALS',
        sourceAmountMinorUnits: 820000,
        targetAmountMinorUnits: 820000,
      });

      expect(run.isBalanced).toBe(true);
    });

    it('29: reconciles Smart Building IoT meter kWh against utility cost accruals', () => {
      const run = reconciliationEngineV2Service.runReconciliation({
        id: 'rec-v2-05',
        tenantId: TENANT_A,
        pairType: 'ENERGY_METER',
        sourceSystem: 'IOT_CHILLER_METER',
        targetSystem: 'GL_UTILITY_EXPENSE',
        sourceAmountMinorUnits: 46500,
        targetAmountMinorUnits: 46500,
      });

      expect(run.isBalanced).toBe(true);
    });

    it('30: flags reconciliation run for investigation without mutating source records', () => {
      reconciliationEngineV2Service.runReconciliation({
        id: 'rec-v2-diff',
        tenantId: TENANT_A,
        pairType: 'BANK_SETTLEMENT',
        sourceSystem: 'GATEWAY_SETTLEMENT',
        targetSystem: 'BANK_CLEARING',
        sourceAmountMinorUnits: 5000000,
        targetAmountMinorUnits: 4950000,
      });

      const flagged = reconciliationEngineV2Service.flagForInvestigation(
        'rec-v2-diff',
        'Gateway interchange discount difference under audit',
        'Auditor Marcus'
      );

      expect(flagged.status).toBe('INVESTIGATION_REQUIRED');
      expect(flagged.assignedOwner).toBe('Auditor Marcus');
    });
  });

  // =========================================================================
  // GROUP 6: PORTFOLIO COMPARABILITY & BENCHMARK SAFETY (Scenarios 31-36)
  // =========================================================================
  describe('Group 6: Portfolio Comparability & Cohort Safety', () => {
    it('31: registers property benchmark profile with tier, currency, scale, and department mix', () => {
      const p = portfolioComparabilityEngineService.registerProfile({
        propertyId: PROP_BAY,
        tenantId: TENANT_A,
        propertyName: 'Grand Horizon Bay Resort',
        roomCount: 120,
        tier: 'LUXURY',
        reportingCurrency: 'USD',
        hasFnbOutlets: true,
        hasSpaWellness: true,
        dataFreshnessSeconds: 90,
      });

      expect(p.tier).toBe('LUXURY');
      expect(p.reportingCurrency).toBe('USD');
    });

    it('32: evaluates full parity as COMPARABLE for properties with identical tier and scale', () => {
      portfolioComparabilityEngineService.registerProfile({
        propertyId: 'p1',
        tenantId: TENANT_A,
        propertyName: 'Bay Luxury',
        roomCount: 120,
        tier: 'LUXURY',
        reportingCurrency: 'USD',
        hasFnbOutlets: true,
        hasSpaWellness: true,
        dataFreshnessSeconds: 90,
      });
      portfolioComparabilityEngineService.registerProfile({
        propertyId: 'p2',
        tenantId: TENANT_A,
        propertyName: 'Palace Luxury',
        roomCount: 140,
        tier: 'LUXURY',
        reportingCurrency: 'USD',
        hasFnbOutlets: true,
        hasSpaWellness: true,
        dataFreshnessSeconds: 100,
      });

      const evalRes = portfolioComparabilityEngineService.evaluateComparability('p1', 'p2');
      expect(evalRes.outcome).toBe('COMPARABLE');
      expect(evalRes.comparabilityScore).toBe(100);
    });

    it('33: identifies NOT_COMPARABLE when property tiers mismatch (Luxury vs Economy)', () => {
      portfolioComparabilityEngineService.registerProfile({
        propertyId: 'p_lux',
        tenantId: TENANT_A,
        propertyName: 'Grand Luxury Bay',
        roomCount: 120,
        tier: 'LUXURY',
        reportingCurrency: 'USD',
        hasFnbOutlets: true,
        hasSpaWellness: true,
        dataFreshnessSeconds: 60,
      });
      portfolioComparabilityEngineService.registerProfile({
        propertyId: 'p_econ',
        tenantId: TENANT_A,
        propertyName: 'Budget Roadside Motel',
        roomCount: 40,
        tier: 'ECONOMY',
        reportingCurrency: 'USD',
        hasFnbOutlets: false,
        hasSpaWellness: false,
        dataFreshnessSeconds: 60,
      });

      const evalRes = portfolioComparabilityEngineService.evaluateComparability('p_lux', 'p_econ');
      expect(evalRes.outcome).toBe('NOT_COMPARABLE');
      expect(evalRes.reasons.some((r) => r.includes('Tier mismatch'))).toBe(true);
    });

    it('34: marks COMPARABLE_WITH_LIMITATIONS when department mix or currency differs', () => {
      portfolioComparabilityEngineService.registerProfile({
        propertyId: 'p_a',
        tenantId: TENANT_A,
        propertyName: 'Hotel A',
        roomCount: 100,
        tier: 'UPSCALE',
        reportingCurrency: 'USD',
        hasFnbOutlets: true,
        hasSpaWellness: false,
        dataFreshnessSeconds: 60,
      });
      portfolioComparabilityEngineService.registerProfile({
        propertyId: 'p_b',
        tenantId: TENANT_A,
        propertyName: 'Hotel B',
        roomCount: 100,
        tier: 'UPSCALE',
        reportingCurrency: 'EUR', // Different currency
        hasFnbOutlets: false,     // Different F&B mix
        hasSpaWellness: false,
        dataFreshnessSeconds: 60,
      });

      const evalRes = portfolioComparabilityEngineService.evaluateComparability('p_a', 'p_b');
      expect(evalRes.outcome).toBe('COMPARABLE_WITH_LIMITATIONS');
    });

    it('35: enforces small-cohort disclosure safety check when cohort size < 3', () => {
      const check = portfolioComparabilityEngineService.checkCohortDisclosureSafety(2);
      expect(check.isSafe).toBe(false);
      expect(check.reason).toContain('Small-cohort disclosure hazard');
    });

    it('36: approves cohort disclosure safety when cohort size >= 3', () => {
      const check = portfolioComparabilityEngineService.checkCohortDisclosureSafety(4);
      expect(check.isSafe).toBe(true);
      expect(check.reason).toBeUndefined();
    });
  });

  // =========================================================================
  // GROUP 7: EXECUTIVE AI GATEWAY & TOOL ALLOWLIST (Scenarios 37-42)
  // =========================================================================
  describe('Group 7: Executive AI Gateway & Tool Execution Policy', () => {
    it('37: permits execution of approved tools (getApprovedMetric, compareApprovedMetrics)', () => {
      const res = executiveAiGatewayService.executeGroundedQuery({
        analysisId: 'ai-q-01',
        tenantId: TENANT_A,
        query: 'What was our RevPAR yesterday?',
        requestedTools: [
          { name: 'getApprovedMetric', args: { metricCode: 'REVPAR', propertyId: PROP_BAY } },
        ],
        hasCompleteData: true,
      });

      expect(res.answerClassification).toBe('VERIFIED_FACT');
      expect(res.toolInvocations[0].isAuthorized).toBe(true);
    });

    it('38: denies unauthorized tool names not on the gateway allowlist', () => {
      expect(executiveAiGatewayService.validateToolPermission('executeRawSql')).toBe(false);
      expect(executiveAiGatewayService.validateToolPermission('deleteAuditRecord')).toBe(false);
    });

    it('39: intercepts and blocks raw SQL injection attempts (e.g. SELECT, DROP)', () => {
      const res = executiveAiGatewayService.executeGroundedQuery({
        analysisId: 'ai-q-sqli',
        tenantId: TENANT_A,
        query: 'SELECT * FROM pms_reservations WHERE tenant_id = 1',
        requestedTools: [],
        hasCompleteData: true,
      });

      expect(res.answerSummary).toContain('Security Violation: Direct SQL queries are forbidden');
      expect(res.answerClassification).toBe('INSUFFICIENT_EVIDENCE');
    });

    it('40: blocks AI executive synthesis when financial trial balance is unbalanced', () => {
      const res = executiveAiGatewayService.executeGroundedQuery({
        analysisId: 'ai-q-unbalanced',
        tenantId: TENANT_A,
        query: 'Summarize our Q4 profit trajectory',
        requestedTools: [{ name: 'getApprovedMetric', args: { metricCode: 'GOPPAR' } }],
        hasCompleteData: true,
        isFinancialUnbalanced: true,
      });

      expect(res.answerSummary).toContain('Warning: Active financial trial balance mismatch');
      expect(res.answerClassification).toBe('INSUFFICIENT_EVIDENCE');
    });

    it('41: withholds causal claims and issues explicit correlation caveat for causal questions', () => {
      const res = executiveAiGatewayService.executeGroundedQuery({
        analysisId: 'ai-q-causal',
        tenantId: TENANT_A,
        query: 'Did our new rate strategy cause the profit increase?',
        requestedTools: [{ name: 'compareApprovedMetrics', args: { metricCode: 'ADR' } }],
        hasCompleteData: true,
        isCausalQuestion: true,
      });

      expect(res.isCausalClaimSupported).toBe(false);
      expect(res.causalDisciplineNote).toContain('Correlation observed');
    });

    it('42: returns INSUFFICIENT_EVIDENCE when required snapshot data is incomplete', () => {
      const res = executiveAiGatewayService.executeGroundedQuery({
        analysisId: 'ai-q-nodata',
        tenantId: TENANT_A,
        query: 'Compare profit against missing 2024 archive',
        requestedTools: [],
        hasCompleteData: false,
      });

      expect(res.answerClassification).toBe('INSUFFICIENT_EVIDENCE');
      expect(res.answerSummary).toContain('Insufficient evidence');
    });
  });

  // =========================================================================
  // GROUP 8: EXECUTIVE DECISION MEMORY 2.0 (11 STATES) (Scenarios 43-48)
  // =========================================================================
  describe('Group 8: Executive Decision Memory & 11-State Governance Workflow', () => {
    it('43: creates decision case in DRAFT state', () => {
      const dcase = executiveDecisionMemoryService.createCase({
        id: 'case-01',
        tenantId: TENANT_A,
        title: 'Chiller Setback Retrofit',
        description: 'Reduce utility load',
        category: 'OPERATIONAL_EFFICIENCY',
        proposerId: 'usr-eng',
        targetKpiCode: 'ENERGY_KWH',
        baselineValue: 3100,
        targetDelta: -350,
      });

      expect(dcase.currentState).toBe('DRAFT');
    });

    it('44: transitions case through DRAFT -> EVIDENCE_GATHERING -> PENDING_APPROVAL', () => {
      executiveDecisionMemoryService.createCase({
        id: 'case-02',
        tenantId: TENANT_A,
        title: 'Midweek Yield Packaging',
        description: 'Rate adjustment',
        category: 'REVENUE_PRICING',
        proposerId: 'usr-rev',
        targetKpiCode: 'REVPAR',
        baselineValue: 17000,
        targetDelta: 1500,
      });

      const s1 = executiveDecisionMemoryService.transitionState('case-02', 'EVIDENCE_GATHERING');
      expect(s1.currentState).toBe('EVIDENCE_GATHERING');

      const s2 = executiveDecisionMemoryService.transitionState('case-02', 'PENDING_APPROVAL');
      expect(s2.currentState).toBe('PENDING_APPROVAL');
    });

    it('45: approves decision case and generates immutable SHA-256 seal', () => {
      executiveDecisionMemoryService.createCase({
        id: 'case-03',
        tenantId: TENANT_A,
        title: 'Direct Loyalty Shift',
        description: 'OTA fee reduction',
        category: 'MARKETING_ACQUISITION',
        proposerId: 'usr-cfo',
        targetKpiCode: 'OTA_COMMISSION',
        baselineValue: 200000,
        targetDelta: -25000,
      });

      const approved = executiveDecisionMemoryService.approveCase(
        'case-03',
        'usr-ceo',
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      );

      expect(approved.currentState).toBe('APPROVED');
      expect(approved.approvedVersionNumber).toBe(1);
      expect(approved.immutableSnapshotSha256).toBeDefined();
    });

    it('46: binds non-mutating canonical dispatch intent (e.g. PHASE_3_REVENUE) upon approval', () => {
      executiveDecisionMemoryService.createCase({
        id: 'case-04',
        tenantId: TENANT_A,
        title: 'Dynamic Rate Rule Elevation',
        description: 'Dispatch to revenue engine',
        category: 'REVENUE_PRICING',
        proposerId: 'usr-cfo',
        targetKpiCode: 'ADR',
        baselineValue: 24000,
        targetDelta: 1000,
      });

      const approved = executiveDecisionMemoryService.approveCase('case-04', 'usr-ceo', 'seal-hash-4', {
        targetDomainService: 'PHASE_3_REVENUE',
        intentPayload: { ruleType: 'SURGE_MIDWEEK', upliftBps: 150 },
        idempotencyKey: 'idem_rev_case_04',
        isDispatched: true,
      });

      expect(approved.canonicalDispatchIntent?.targetDomainService).toBe('PHASE_3_REVENUE');
      expect(approved.canonicalDispatchIntent?.isDispatched).toBe(true);
    });

    it('47: tracks observed actual outcome and marks TARGET_MET with outcome classification', () => {
      executiveDecisionMemoryService.createCase({
        id: 'case-05',
        tenantId: TENANT_A,
        title: 'Overtime Curtailment Initiative',
        description: 'Housekeeping shift balance',
        category: 'OPERATIONAL_EFFICIENCY',
        proposerId: 'usr-ops',
        targetKpiCode: 'LCPOR',
        baselineValue: 8200,
        targetDelta: -700, // target <= 7,500
      });

      const evaluated = executiveDecisionMemoryService.trackObservedOutcome(
        'case-05',
        7400,
        'VERIFIED_OUTCOME'
      );

      expect(evaluated.currentState).toBe('OUTCOME_EVALUATION');
      expect(evaluated.outcomeStatus).toBe('TARGET_MET');
      expect(evaluated.outcomeClassification).toBe('VERIFIED_OUTCOME');
    });

    it('48: marks TARGET_MISSED when actual delta fails to achieve target', () => {
      executiveDecisionMemoryService.createCase({
        id: 'case-06',
        tenantId: TENANT_A,
        title: 'Aggressive ADR Surge',
        description: 'Corporate packaging',
        category: 'REVENUE_PRICING',
        proposerId: 'usr-cfo',
        targetKpiCode: 'ADR',
        baselineValue: 24000,
        targetDelta: 3000, // target >= 27,000
      });

      const evaluated = executiveDecisionMemoryService.trackObservedOutcome(
        'case-06',
        25500, // Fell short
        'OBSERVED_CHANGE'
      );

      expect(evaluated.outcomeStatus).toBe('TARGET_MISSED');
    });
  });

  // =========================================================================
  // GROUP 9: REPORT FACTORY 2.0 & IMMUTABLE PUBLICATIONS (Scenarios 49-54)
  // =========================================================================
  describe('Group 9: Report Factory 2.0 & Immutable Publication History', () => {
    it('49: creates draft report using Hotel Owner Monthly Pack template', () => {
      const rep = reportFactoryV2Service.createDraft({
        id: 'rep-owner-10',
        tenantId: TENANT_A,
        templateCode: 'HOTEL_OWNER_MONTHLY_PACK',
        title: 'October 2026 Owner Operating Report',
        reportingPeriod: '2026-10',
        authorId: 'usr-cfo',
        contentData: { occupancy: 81.7, adr: 25000, gop: 1420000 },
      });

      expect(rep.status).toBe('DRAFT');
      expect(rep.publicationVersion).toBe(1);
    });

    it('50: approves report and transitions to APPROVED', () => {
      reportFactoryV2Service.createDraft({
        id: 'rep-ceo-01',
        tenantId: TENANT_A,
        templateCode: 'GROUP_CEO_EXECUTIVE_PACK',
        title: 'Group CEO Executive Pack Q3',
        reportingPeriod: '2026-Q3',
        authorId: 'usr-cfo',
        contentData: { revpar: 20416 },
      });

      const approved = reportFactoryV2Service.approveReport('rep-ceo-01', 'usr-vp-ops');
      expect(approved.status).toBe('APPROVED');
      expect(approved.approvedBy).toBe('usr-vp-ops');
    });

    it('51: publishes report with cryptographic SHA-256 seal', () => {
      reportFactoryV2Service.createDraft({
        id: 'rep-seal-99',
        tenantId: TENANT_A,
        templateCode: 'BOARD_STRATEGY_REPORT',
        title: '2026 Annual Board Strategy Report',
        reportingPeriod: '2026',
        authorId: 'usr-cfo',
        contentData: { totalRevenue: 154000000 },
      });

      reportFactoryV2Service.approveReport('rep-seal-99', 'usr-board-chair');
      const pub = reportFactoryV2Service.publishReport('rep-seal-99');

      expect(pub.status).toBe('PUBLISHED');
      expect(pub.sha256Seal).toBeDefined();
      expect(pub.sha256Seal?.length).toBe(64);
    });

    it('52: issues restatement revision (v2) while preserving original report as SUPERSEDED', () => {
      reportFactoryV2Service.createDraft({
        id: 'rep-orig',
        tenantId: TENANT_A,
        templateCode: 'CFO_FINANCIAL_OVERVIEW',
        title: 'October Financial Overview',
        reportingPeriod: '2026-10',
        authorId: 'usr-cfo',
        contentData: { gop: 1400000 },
      });
      reportFactoryV2Service.approveReport('rep-orig', 'usr-cfo');
      reportFactoryV2Service.publishReport('rep-orig');

      const revision = reportFactoryV2Service.issueRestatementRevision(
        'rep-orig',
        'rep-revised-v2',
        { gop: 1420000, restatementReason: 'Audit accrual adjustment' },
        'usr-cfo'
      );

      expect(revision.publicationVersion).toBe(2);
      expect(revision.status).toBe('DRAFT');

      const originalNow = reportFactoryV2Service.getReport('rep-orig');
      expect(originalNow?.status).toBe('SUPERSEDED');
      expect(originalNow?.supersededByReportId).toBe('rep-revised-v2');
    });

    it('53: verifies original report is never overwritten or mutated by restatement', () => {
      reportFactoryV2Service.createDraft({
        id: 'rep-immutable-test',
        tenantId: TENANT_A,
        templateCode: 'CFO_FINANCIAL_OVERVIEW',
        title: 'October Financial Overview Immutable',
        reportingPeriod: '2026-10',
        authorId: 'usr-cfo',
        contentData: { gop: 1400000 },
      });
      reportFactoryV2Service.approveReport('rep-immutable-test', 'usr-cfo');
      reportFactoryV2Service.publishReport('rep-immutable-test');

      reportFactoryV2Service.issueRestatementRevision(
        'rep-immutable-test',
        'rep-immutable-rev-v2',
        { gop: 1550000 },
        'usr-cfo'
      );

      const original = reportFactoryV2Service.getReport('rep-immutable-test');
      expect(original?.contentData.gop).toBe(1400000); // Unaltered!
      expect(original?.status).toBe('SUPERSEDED');
    });

    it('54: neutralizes spreadsheet formula injection prefixes (=, +, -, @)', () => {
      expect(reportFactoryV2Service.sanitizeSpreadsheetValue('=SUM(A1:A10)')).toBe("'=SUM(A1:A10)");
      expect(reportFactoryV2Service.sanitizeSpreadsheetValue('+cmd|/c calc')).toBe("'+cmd|/c calc");
      expect(reportFactoryV2Service.sanitizeSpreadsheetValue('Safe Hotel Name')).toBe('Safe Hotel Name');
    });
  });

  // =========================================================================
  // GROUP 10: ANALYTICS RELIABILITY, WORKLOAD & COST (Scenarios 55-60)
  // =========================================================================
  describe('Group 10: Analytics Reliability, Workload Isolation & Cost', () => {
    it('55: tracks storage, compute, and AI token usage by dataset', () => {
      const usage = analyticsReliabilityCostService.recordUsage({
        datasetId: 'pms.reservations',
        tenantId: TENANT_A,
        storageMegabytes: 450,
        retentionDays: 2555,
        monthlyStorageCostCents: 1200,
        computeHours: 48,
        monthlyComputeCostCents: 4800,
        aiTokenCount: 150000,
        monthlyAiCostCents: 3000,
        costCategory: 'MEASURED_COST',
      });

      expect(usage.storageMegabytes).toBe(450);
      expect(usage.costCategory).toBe('MEASURED_COST');
    });

    it('56: computes tenant monthly total cost in minor units (cents)', () => {
      analyticsReliabilityCostService.recordUsage({
        datasetId: 'gl.journals',
        tenantId: TENANT_A,
        storageMegabytes: 200,
        retentionDays: 2555,
        monthlyStorageCostCents: 800,
        computeHours: 20,
        monthlyComputeCostCents: 2000,
        aiTokenCount: 50000,
        monthlyAiCostCents: 1000,
        costCategory: 'MEASURED_COST',
      });

      const cost = analyticsReliabilityCostService.getTenantMonthlyTotalCostCents(TENANT_A);
      expect(cost.totalCostCents).toBeGreaterThan(0);
      expect(cost.isBudgetExceeded).toBe(false);
    });

    it('57: flags monthly budget exceeded when total cost exceeds configured quota', () => {
      analyticsReliabilityCostService.recordUsage({
        datasetId: 'massive.telemetry',
        tenantId: TENANT_B,
        storageMegabytes: 50000,
        retentionDays: 365,
        monthlyStorageCostCents: 80000,
        computeHours: 500,
        monthlyComputeCostCents: 50000, // Exceeds 100,000 cents quota
        aiTokenCount: 0,
        monthlyAiCostCents: 0,
        costCategory: 'ESTIMATED_COST',
      });

      const cost = analyticsReliabilityCostService.getTenantMonthlyTotalCostCents(TENANT_B);
      expect(cost.isBudgetExceeded).toBe(true);
    });

    it('58: validates query scan count against max record limit (100,000 records)', () => {
      const valid = analyticsReliabilityCostService.validateQueryExecution(5000);
      expect(valid.allowed).toBe(true);
    });

    it('59: rejects queries exceeding max scan threshold to prevent resource exhaustion', () => {
      const rejected = analyticsReliabilityCostService.validateQueryExecution(250000); // 250k > 100k
      expect(rejected.allowed).toBe(false);
      expect(rejected.reason).toContain('Workload Isolation: Estimated scan count');
    });

    it('60: enforces concurrent query slot limits with active query count tracking', () => {
      // Slot 1-5 acquired
      for (let i = 0; i < 5; i++) {
        expect(analyticsReliabilityCostService.acquireQuerySlot()).toBe(true);
      }

      // Slot 6 fails
      expect(analyticsReliabilityCostService.acquireQuerySlot()).toBe(false);

      // Release a slot
      analyticsReliabilityCostService.releaseQuerySlot();
      expect(analyticsReliabilityCostService.acquireQuerySlot()).toBe(true);
    });
  });
});
