// AI HOTEL OS — PHASE 7 V2
// Typed Server Functions with Zod Validation for Enterprise Launch Command Center V2

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from 'zod';
import {
  HotelImplementationCrmService,
  MigrationIntelligenceStudioService,
  AiMappingAdvisorService,
  ReservationIntegrityEngineService,
  FinancialReconciliationSafetyService,
  MigrationDryrunDigitaltwinService,
  DistributionTakeoverCenterService,
  OtaCertificationFactoryService,
  LaunchGatekeeperService,
  LiveCutoverCommanderService,
  AiImplementationSupervisorService,
  CustomerSuccessV2Service,
} from './launch-v2';

function seedDemoLaunchV2Data() {
  const propertyId = 'prop_grand_azure';
  const projectId = 'proj_azure_01';

  // Seed Assessment if none exists
  if (!HotelImplementationCrmService.getAssessment(propertyId)) {
    HotelImplementationCrmService.recordAssessment({
      projectId,
      propertyId,
      hotelType: 'RESORT',
      roomCount: 150,
      floorCount: 8,
      fnbOutletsCount: 3,
      currentPms: 'Opera Cloud',
      currentChannelManager: 'SiteMinder',
      networkBandwidthMbps: 500,
      hardwareConstraints: 'Keycard encoders using TCP/IP on subnet 192.168.10.x',
      requirements: [
        { title: 'Folio Routing & Company Billing', category: 'FINANCIAL', classification: 'SUPPORTED' },
        { title: 'Direct WhatsApp Concierge', category: 'GUEST_EXP', classification: 'CONFIGURATION_REQUIRED' },
        { title: 'Golf Course Teetime Integration', category: 'POS', classification: 'CONFIGURATION_REQUIRED' },
      ],
      assessedBy: 'Vikram Mehta, Lead Enterprise Architect',
    });

    // Seed Manifest & Staged Migration
    const sampleCsv = `legacyId,guestName,roomType,checkInDate,checkOutDate,status,totalAmountCents\nLEG_9001,Lady Eleanor Vance,DELUXE_KING,2026-12-01,2026-12-05,CONFIRMED,120000\nLEG_9002,Marcus Wright,STANDARD_QUEEN,2026-12-02,2026-12-06,CONFIRMED,80000`;
    const man = MigrationIntelligenceStudioService.registerManifest({
      propertyId,
      sourceSystem: 'Opera Cloud CSV Export',
      fileName: 'opera_reservations_dec2026.csv',
      fileContent: sampleCsv,
      passType: 'PASS_B_FUTURE_BASE',
      uploadedBy: 'Vikram Mehta',
    });

    const staged = MigrationIntelligenceStudioService.stageMigrationJob({
      propertyId,
      manifestId: man.manifestId,
      passType: 'PASS_B_FUTURE_BASE',
      records: [
        {
          legacyId: 'LEG_9001',
          guestName: 'Lady Eleanor Vance',
          roomType: 'DELUXE_KING',
          ratePlan: 'BAR_ROOM_ONLY',
          checkInDate: '2026-12-01',
          checkOutDate: '2026-12-05',
          status: 'CONFIRMED',
          totalAmountCents: 120000,
          paidAmountCents: 120000,
          sourceModifiedAt: '2026-11-18T10:00:00Z',
        },
        {
          legacyId: 'LEG_9002',
          guestName: 'Marcus Wright',
          roomType: 'STANDARD_QUEEN',
          ratePlan: 'BAR_WITH_BREAKFAST',
          checkInDate: '2026-12-02',
          checkOutDate: '2026-12-06',
          status: 'CONFIRMED',
          totalAmountCents: 80000,
          paidAmountCents: 0,
          sourceModifiedAt: '2026-11-18T10:00:00Z',
        },
      ],
    });

    MigrationIntelligenceStudioService.approveJob(staged.jobId, 'Sarah Jenkins', 'ENTERPRISE_ARCHITECT');
    MigrationIntelligenceStudioService.executeImport(staged.jobId, 'Sarah Jenkins', 'ENTERPRISE_ARCHITECT');

    // Seed Mapping Suggestions
    AiMappingAdvisorService.generateMappingSuggestions({
      propertyId,
      sourceCategory: 'ROOM_TYPE',
      sourceValues: ['DLX KNG OCEAN', 'STD TWIN GARDEN', 'PRES SUITE VILLA'],
    });

    // Seed Inventory Audit
    ReservationIntegrityEngineService.auditInventoryBalance({
      propertyId,
      stayDates: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'],
      roomType: 'DELUXE_KING',
      physicalCapacity: 30,
      reservations: [
        {
          id: 'LEG_9001',
          roomType: 'DELUXE_KING',
          checkInDate: '2026-12-01',
          checkOutDate: '2026-12-05',
          status: 'CONFIRMED',
        },
      ],
    });

    // Seed Distribution Takeover
    DistributionTakeoverCenterService.registerLegacyManager({
      propertyId,
      channelId: 'BOOKING_COM',
      incumbentManagerName: 'SiteMinder',
    });
    DistributionTakeoverCenterService.initiateTakeover({
      propertyId,
      channelId: 'BOOKING_COM',
      initiatedBy: 'Vikram Mehta',
    });
    DistributionTakeoverCenterService.confirmLegacyRevocation(propertyId, 'BOOKING_COM');
    DistributionTakeoverCenterService.completeTakeover(propertyId, 'BOOKING_COM');

    // Seed OTA Certification
    OtaCertificationFactoryService.createSuite({
      provider: 'BOOKING_COM',
      isMockSimulation: false,
    });
    OtaCertificationFactoryService.submitToProvider('BOOKING_COM');
    OtaCertificationFactoryService.recordProviderDecision({
      provider: 'BOOKING_COM',
      approved: true,
    });

    // Seed Gatekeeper
    LaunchGatekeeperService.evaluateProperty({ propertyId });
    LaunchGatekeeperService.signOffCutover({
      propertyId,
      signerName: 'Alexander Vance, VP Hospitality Operations',
      signerRole: 'EXECUTIVE_SPONSOR',
    });

    // Seed Live War Room Session
    LiveCutoverCommanderService.startWarRoom({
      propertyId,
      commander: 'Sarah Jenkins',
    });
    LiveCutoverCommanderService.advanceCheckpoint(propertyId);

    // Seed AI Advisory
    AiImplementationSupervisorService.generateAdvice({
      agentRole: 'COORDINATOR_AGENT',
      propertyId,
      context: { stage: 'CUTOVER_APPROVAL' },
    });
    AiImplementationSupervisorService.generateAdvice({
      agentRole: 'INVENTORY_INTEGRITY_AGENT',
      propertyId,
      context: { equilibrium: 100 },
    });

    // Seed Customer Success
    CustomerSuccessV2Service.registerSaasAccount({
      organizationId: 'org_azure_resort',
      planName: 'ENTERPRISE_CHAIN',
      monthlyFeeCents: 49900,
    });
    CustomerSuccessV2Service.createTicket({
      propertyId,
      title: 'Keycard encoder TCP socket timeout under peak check-in load',
      description: 'Minor socket timeout seen in secondary encoder unit.',
      priority: 'P3_NORMAL',
    });
  }
}

export const getLaunchV2Overview = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async () => {
  seedDemoLaunchV2Data();
  const propertyId = 'prop_grand_azure';

  return {
    propertyId,
    assessment: HotelImplementationCrmService.getAssessment(propertyId),
    mappings: AiMappingAdvisorService.getSuggestions(propertyId),
    integrityFindings: ReservationIntegrityEngineService.getFindings(propertyId),
    inventoryAudits: ReservationIntegrityEngineService.getAudits(propertyId),
    takeover: DistributionTakeoverCenterService.getOwnership(propertyId, 'BOOKING_COM'),
    certSuite: OtaCertificationFactoryService.getSuite('BOOKING_COM'),
    gatekeeper: LaunchGatekeeperService.getReport(propertyId),
    warRoom: LiveCutoverCommanderService.getSession(propertyId),
    recommendations: AiImplementationSupervisorService.getRecommendations(propertyId),
    tickets: CustomerSuccessV2Service.getTicketsForProperty(propertyId, propertyId),
    featureRequests: CustomerSuccessV2Service.getFeatureRequests(propertyId),
    auditTrail: CustomerSuccessV2Service.getAuditTrail(propertyId),
  };
});

export const stageMigrationBatch = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      propertyId: z.string(),
      fileName: z.string(),
      fileContent: z.string(),
      passType: z.enum([
        'PASS_A_HISTORICAL',
        'PASS_B_FUTURE_BASE',
        'PASS_C_INTERMEDIATE_DELTA',
        'PASS_D_CUTOVER_DELTA',
      ]),
      uploadedBy: z.string(),
    })
  )
  .handler(async ({ data }) => {
    const man = MigrationIntelligenceStudioService.registerManifest({
      propertyId: data.propertyId,
      sourceSystem: 'User Upload CSV',
      fileName: data.fileName,
      fileContent: data.fileContent,
      passType: data.passType,
      uploadedBy: data.uploadedBy,
    });

    return { manifest: man };
  });

export const reviewAiMapping = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      suggestionId: z.string(),
      action: z.enum(['ACCEPT', 'REJECT', 'OVERRIDE']),
      targetValueOverride: z.string().optional(),
      reviewerName: z.string(),
      reviewerRole: z.string(),
    })
  )
  .handler(async ({ data }) => {
    const res = AiMappingAdvisorService.reviewSuggestion(data);
    return { suggestion: res };
  });

export const advanceWarRoomCheckpoint = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ propertyId: z.string() }))
  .handler(async ({ data }) => {
    const session = LiveCutoverCommanderService.advanceCheckpoint(data.propertyId);
    return { session };
  });
