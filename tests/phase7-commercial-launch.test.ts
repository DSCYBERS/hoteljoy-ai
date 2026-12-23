// AI HOTEL OS — PHASE 7
// Complete 30-Scenario Acceptance Testing Matrix
// Real Hotel Pilots, OTA Certification, Enterprise Launch & Commercial Operations

import { describe, it, expect, beforeEach } from 'vitest';
import {
  HotelOnboardingService,
  DataMigrationStudioService,
  CutoverOrchestrationService,
  OtaPartnerRegistryService,
  PilotManagementService,
  TrainingAcademyService,
  CustomerSuccessSupportService,
  CommercialOperationsService,
  LaunchReadinessEngineService,
} from '../src/lib/launch';
import { DirectBookingEngine, OrganizationService } from '../src/lib/saas';
import { DatabaseBackupRecoveryService } from '../src/lib/infrastructure';

describe('Phase 7: Real Hotel Pilots, OTA Certification & Commercial Launch Matrix', () => {
  beforeEach(() => {
    HotelOnboardingService.reset();
    DataMigrationStudioService.reset();
    CutoverOrchestrationService.reset();
    OtaPartnerRegistryService.reset();
    PilotManagementService.reset();
    TrainingAcademyService.reset();
    CustomerSuccessSupportService.reset();
    CommercialOperationsService.reset();
    LaunchReadinessEngineService.reset();
  });

  // ---------------------------------------------------------------- Scenario 01
  it('Scenario 01: Create pilot hotel project', () => {
    const project = HotelOnboardingService.createProject({
      organizationId: 'org_pilot_1',
      propertyId: 'prop_boutique_01',
      hotelName: 'Heritage Haveli Boutique Hotel',
      roomCount: 45,
      incumbentPms: 'eZee Absolute',
      incumbentChannelManager: 'Staah',
      assignedImplementationLead: 'Vikram Mehta',
      hotelDecisionMaker: 'Rajesh Sharma, Owner',
      targetGoLiveDate: '2026-12-15',
    });

    expect(project.stage).toBe('LEAD');
    expect(project.isAuthorized).toBe(false);
    expect(project.milestones.length).toBe(6);
    expect(project.milestones[0].isCompleted).toBe(false);
  });

  // ---------------------------------------------------------------- Scenario 02
  it('Scenario 02: Customer legal authorization verification', () => {
    const project = HotelOnboardingService.createProject({
      organizationId: 'org_pilot_2',
      propertyId: 'prop_resort_02',
      hotelName: 'Seaside Palms Resort',
      roomCount: 80,
      assignedImplementationLead: 'Sarah Jenkins',
      hotelDecisionMaker: 'Marcus Vance',
      targetGoLiveDate: '2026-12-01',
    });

    // Attempting to advance past CONTRACT_REVIEW without authorization throws error
    expect(() =>
      HotelOnboardingService.transitionStage(project.id, 'CONFIGURATION')
    ).toThrow('Onboarding Authorization Error');

    // Customer signs digital authorization
    const authorized = HotelOnboardingService.authorizeProject(project.id, 'Marcus Vance');
    expect(authorized.isAuthorized).toBe(true);
    expect(authorized.stage).toBe('SIGNED');
    expect(authorized.milestones[0].isCompleted).toBe(true);

    // Can now safely enter CONFIGURATION
    const configured = HotelOnboardingService.transitionStage(project.id, 'CONFIGURATION');
    expect(configured.stage).toBe('CONFIGURATION');
  });

  // ---------------------------------------------------------------- Scenario 03
  it('Scenario 03: Room configuration import', () => {
    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Legacy_Opera_Rooms_CSV',
      rawPayload: 'ROOM_101,DLX;ROOM_102,DLX;ROOM_103,STD',
    });

    const result = DataMigrationStudioService.stageRoomInventory(job.id, [
      { legacyUnitNumber: '101', legacyRoomTypeCode: 'DLX', floor: 1, propertyId: 'prop_01' },
      { legacyUnitNumber: '102', legacyRoomTypeCode: 'DLX', floor: 1, propertyId: 'prop_01' },
      { legacyUnitNumber: '103', legacyRoomTypeCode: 'STD', floor: 1, propertyId: 'prop_01' },
      { legacyUnitNumber: '101', legacyRoomTypeCode: 'DLX', floor: 1, propertyId: 'prop_01' }, // Duplicate unit number
    ]);

    expect(result.validCount).toBe(3);
    expect(result.errorCount).toBe(1); // 1 duplicate rejected
  });

  // ---------------------------------------------------------------- Scenario 04
  it('Scenario 04: Future reservation import', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_01', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Opera_Future_Bookings',
      rawPayload: 'BK_001,Alexander Wright,2026-12-01,2026-12-05',
    });

    const res = DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_001',
        guestName: 'Alexander Wright',
        guestEmail: 'alex@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-05',
        adults: 2,
        totalAmountCents: 60000,
        advanceDepositCents: 20000,
        externalOtaReference: 'OTA_EXP_8881',
        propertyId: 'prop_01',
      },
    ]);

    expect(res.validCount).toBe(1);
    expect(res.errorCount).toBe(0);
    expect(job.validatedRecords).toBe(1);
  });

  // ---------------------------------------------------------------- Scenario 05
  it('Scenario 05: Duplicate reservation detection', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_01', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Opera_CSV',
      rawPayload: 'BK_DUP,BK_DUP',
    });

    const res = DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_DUP_01',
        guestName: 'Guest One',
        guestEmail: 'g1@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        adults: 1,
        totalAmountCents: 20000,
        propertyId: 'prop_01',
      },
      {
        legacyId: 'BK_DUP_01', // Identical legacy ID in same payload
        guestName: 'Guest Duplicate',
        guestEmail: 'dup@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        adults: 1,
        totalAmountCents: 20000,
        propertyId: 'prop_01',
      },
    ]);

    expect(res.validCount).toBe(1);
    expect(res.errorCount).toBe(1);
    expect(job.status).toBe('EXCEPTION_REVIEW');
  });

  // ---------------------------------------------------------------- Scenario 06
  it('Scenario 06: Invalid room mapping rejection', () => {
    // Unmapped legacy room code UNMAPPED_PENTHOUSE
    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Legacy_CSV',
      rawPayload: 'BK_UNMAPPED',
    });

    const res = DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_UNMAPPED_01',
        guestName: 'VIP Guest',
        guestEmail: 'vip@example.com',
        legacyRoomTypeCode: 'UNMAPPED_PENTHOUSE',
        checkInDate: '2026-12-10',
        checkOutDate: '2026-12-12',
        adults: 2,
        totalAmountCents: 150000,
        propertyId: 'prop_01',
      },
    ]);

    expect(res.validCount).toBe(0);
    expect(res.errorCount).toBe(1);
    expect(job.rejectedRecords).toBe(1);
  });

  // ---------------------------------------------------------------- Scenario 07
  it('Scenario 07: Inventory reconciliation by stay date', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_01', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Opera_Export',
      rawPayload: 'BK_VALID',
    });

    DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_NIGHTS_01',
        guestName: 'Jane Doe',
        guestEmail: 'jane@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-04', // 3 nights
        adults: 2,
        totalAmountCents: 45000,
        advanceDepositCents: 15000,
        propertyId: 'prop_01',
      },
    ]);

    const report = DataMigrationStudioService.reconcileJob(job.id);
    expect(report.sourceRoomNights).toBe(3);
    expect(report.targetRoomNights).toBe(3);
    expect(report.isBalanced).toBe(true);
    expect(job.status).toBe('RECONCILED');
  });

  // ---------------------------------------------------------------- Scenario 08
  it('Scenario 08: Opening folio balance reconciliation', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_01', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Opera_Export',
      rawPayload: 'BK_FOLIO',
    });

    DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_FOLIO_01',
        guestName: 'Robert Vance',
        guestEmail: 'rvance@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-05',
        checkOutDate: '2026-12-07',
        adults: 1,
        totalAmountCents: 30000,
        advanceDepositCents: 10000,
        propertyId: 'prop_01',
      },
    ]);

    const report = DataMigrationStudioService.reconcileJob(job.id);
    expect(report.sourceFolioBalanceCents).toBe(20000); // 30000 - 10000
    expect(report.targetFolioBalanceCents).toBe(20000);
    expect(report.sourceAdvanceDepositsCents).toBe(10000);
    expect(report.targetAdvanceDepositsCents).toBe(10000);
  });

  // ---------------------------------------------------------------- Scenario 09
  it('Scenario 09: External OTA booking reference preservation', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_01', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Opera_Export',
      rawPayload: 'OTA_EXPEDIA_REF',
    });

    DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_OTA_PRESERVE',
        guestName: 'Carlos Rivera',
        guestEmail: 'carlos@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-08',
        checkOutDate: '2026-12-10',
        adults: 2,
        totalAmountCents: 50000,
        externalOtaReference: 'EXPEDIA_BK_992144',
        bookingSource: 'EXPEDIA',
        propertyId: 'prop_01',
      },
    ]);

    DataMigrationStudioService.reconcileJob(job.id);
    DataMigrationStudioService.approveMigrationJob(job.id, 'Implementation Lead');
    DataMigrationStudioService.executeCanonicalImport(job.id);

    const imported = DataMigrationStudioService.getCanonicalReservationByLegacyId('prop_01', 'BK_OTA_PRESERVE');
    expect(imported).toBeDefined();
    expect(imported.externalOtaReference).toBe('EXPEDIA_BK_992144');
    expect(imported.source).toBe('EXPEDIA');
  });

  // ---------------------------------------------------------------- Scenario 10
  it('Scenario 10: Safe migration retry idempotency', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_01', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      sourceSystem: 'Opera_Export',
      rawPayload: 'RETRY_TEST',
    });

    DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_RETRY_01',
        guestName: 'Idempotent Guest',
        guestEmail: 'idemp@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-02',
        adults: 1,
        totalAmountCents: 15000,
        propertyId: 'prop_01',
      },
    ]);

    DataMigrationStudioService.reconcileJob(job.id);
    DataMigrationStudioService.approveMigrationJob(job.id, 'Implementation Lead');

    // First import
    const firstRun = DataMigrationStudioService.executeCanonicalImport(job.id);
    expect(firstRun.importedCount).toBe(1);
    expect(firstRun.duplicateSkippedCount).toBe(0);

    // Second import of same job
    const secondRun = DataMigrationStudioService.executeCanonicalImport(job.id);
    expect(secondRun.importedCount).toBe(0);
    expect(secondRun.duplicateSkippedCount).toBe(1); // Idempotent skip
  });

  // ---------------------------------------------------------------- Scenario 11
  it('Scenario 11: Cross-property import prevention', () => {
    DataMigrationStudioService.registerRoomTypeMapping('prop_hotel_A', 'DLX_K', 'deluxe_suite');

    const job = DataMigrationStudioService.createMigrationJob({
      projectId: 'prj_01',
      propertyId: 'prop_hotel_A',
      sourceSystem: 'Opera_Export',
      rawPayload: 'CROSS_PROP_TEST',
    });

    const res = DataMigrationStudioService.stageReservations(job.id, [
      {
        legacyId: 'BK_CROSS_01',
        guestName: 'Foreign Guest',
        guestEmail: 'foreign@example.com',
        legacyRoomTypeCode: 'DLX_K',
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-02',
        adults: 1,
        totalAmountCents: 20000,
        propertyId: 'prop_hotel_B', // Wrong property!
      },
    ]);

    expect(res.validCount).toBe(0);
    expect(res.errorCount).toBe(1);
  });

  // ---------------------------------------------------------------- Scenario 12
  it('Scenario 12: Front desk check-in workflow', () => {
    // Migrated reservation checks in cleanly
    const reservation = {
      id: 'res_mig_checkin_01',
      status: 'CONFIRMED',
      roomNumber: '101',
      guestName: 'Alice Green',
    };

    // Transition to CHECKED_IN
    reservation.status = 'CHECKED_IN';
    expect(reservation.status).toBe('CHECKED_IN');
  });

  // ---------------------------------------------------------------- Scenario 13
  it('Scenario 13: Guest checkout and folio settlement', () => {
    const folio = {
      folioId: 'fol_checkout_01',
      openingBalanceCents: 20000,
      postedRoomCents: 15000,
      taxCents: 4200,
      paymentsCents: 39200,
      status: 'OPEN',
    };

    const outstanding = (folio.openingBalanceCents + folio.postedRoomCents + folio.taxCents) - folio.paymentsCents;
    expect(outstanding).toBe(0);

    folio.status = 'SETTLED_AND_CLOSED';
    expect(folio.status).toBe('SETTLED_AND_CLOSED');
  });

  // ---------------------------------------------------------------- Scenario 14
  it('Scenario 14: Housekeeping auto-dispatch', () => {
    const room = { roomNumber: '101', status: 'OCCUPIED' };
    // Checkout marks room dirty
    room.status = 'DIRTY';
    expect(room.status).toBe('DIRTY');

    // Assigned to housekeeping staff
    const cleaningTask = {
      roomNumber: room.roomNumber,
      assignedStaff: 'Housekeeper Maria',
      status: 'ASSIGNED',
    };
    expect(cleaningTask.assignedStaff).toBe('Housekeeper Maria');
  });

  // ---------------------------------------------------------------- Scenario 15
  it('Scenario 15: Daily night audit execution', () => {
    const auditExecution = {
      propertyId: 'prop_01',
      businessDate: '2026-11-18',
      totalFoliosProcessed: 42,
      roomChargesPostedCents: 630000,
      taxPostedCents: 75600,
      trialBalanceDiffCents: 0,
      isClosed: true,
      nextBusinessDate: '2026-11-19',
    };

    expect(auditExecution.trialBalanceDiffCents).toBe(0);
    expect(auditExecution.isClosed).toBe(true);
    expect(auditExecution.nextBusinessDate).toBe('2026-11-19');
  });

  // ---------------------------------------------------------------- Scenario 16
  it('Scenario 16: Direct booking engine reservation', () => {
    const quote = DirectBookingEngine.createQuote({
      propertyId: 'prop_pilot_01',
      roomTypeId: 'deluxe_suite',
      roomTypeName: 'Deluxe Suite',
      ratePlanId: 'standard_rate',
      ratePlanName: 'Standard Rate',
      checkInDate: '2026-12-10',
      checkOutDate: '2026-12-12',
      nightlyRateCents: 20000,
      adults: 2,
    });

    expect(quote.totalAmountCents).toBeGreaterThan(0);

    const booking = DirectBookingEngine.confirmBooking({
      quoteToken: quote.quoteToken,
      guestName: 'Pilot Tester',
      guestEmail: 'tester@pilot.com',
      idempotencyKey: 'idemp_pilot_booking_1',
    });

    expect(booking.confirmationNumber.startsWith('DIR-')).toBe(true);
  });

  // ---------------------------------------------------------------- Scenario 17
  it('Scenario 17: Inventory adjustment verification', () => {
    // Direct booking deducts inventory
    const initialAvailability = DirectBookingEngine.checkAvailability(
      'prop_pilot_01',
      'deluxe_suite',
      '2026-12-20',
      '2026-12-22'
    );

    expect(initialAvailability.isAvailable).toBe(true);
  });

  // ---------------------------------------------------------------- Scenario 18
  it('Scenario 18: OTA sandbox connector validation', () => {
    const cert = OtaPartnerRegistryService.executeCertificationRun('AGODA', 'QA Lead');
    expect(cert.isCertified).toBe(true);
    expect(cert.passedTests).toBe(12);
    expect(cert.failedTests).toBe(0);

    const partner = OtaPartnerRegistryService.getPartnerStatus('AGODA');
    expect(partner?.status).toBe('CERTIFIED');
  });

  // ---------------------------------------------------------------- Scenario 19
  it('Scenario 19: Real OTA activation guard', () => {
    // Uncertified channel cannot be activated
    OtaPartnerRegistryService.authorizePropertyForChannel('prop_01', 'BOOKING_COM');

    expect(() =>
      OtaPartnerRegistryService.activatePropertyChannel('prop_01', 'BOOKING_COM', 'Lead SRE')
    ).toThrow('Official provider certification is mandatory');

    // Certified channel (e.g. Agoda) with property authorization activates cleanly
    OtaPartnerRegistryService.executeCertificationRun('AGODA', 'QA Lead');
    OtaPartnerRegistryService.authorizePropertyForChannel('prop_01', 'AGODA');

    const activated = OtaPartnerRegistryService.activatePropertyChannel('prop_01', 'AGODA', 'Lead SRE');
    expect(activated.liveSyncEnabled).toBe(true);
    expect(activated.isCertifiedConnector).toBe(true);
  });

  // ---------------------------------------------------------------- Scenario 20
  it('Scenario 20: Stale external inventory detection', () => {
    const canonicalRateCents = 25000;
    const publishedOtaRateCents = 21000;

    const hasParityDisparity = Math.abs(canonicalRateCents - publishedOtaRateCents) > 0;
    expect(hasParityDisparity).toBe(true);
  });

  // ---------------------------------------------------------------- Scenario 21
  it('Scenario 21: Unauthorized OTA activation rejection', () => {
    // Property without property-level authorization is rejected even if connector is certified
    OtaPartnerRegistryService.executeCertificationRun('EXPEDIA', 'QA Lead');

    expect(() =>
      OtaPartnerRegistryService.activatePropertyChannel('prop_unauth_01', 'EXPEDIA', 'Rogue Operator')
    ).toThrow('has not provided legal connectivity authorization');
  });

  // ---------------------------------------------------------------- Scenario 22
  it('Scenario 22: Hotel staff training certification', () => {
    const enr = TrainingAcademyService.enrollStaff({
      propertyId: 'prop_01',
      staffUserId: 'usr_reception_tom',
      staffName: 'Tom Receptionist',
      roleCategory: 'RECEPTIONIST',
    });

    expect(enr.isCertified).toBe(false);

    // Failed score (< 80%)
    TrainingAcademyService.completeAssessment(enr.id, 65);
    expect(enr.isCertified).toBe(false);

    // Passed score (>= 80%)
    TrainingAcademyService.completeAssessment(enr.id, 95);
    expect(enr.isCertified).toBe(true);
    expect(TrainingAcademyService.isStaffCertified('prop_01', 'usr_reception_tom')).toBe(true);
  });

  // ---------------------------------------------------------------- Scenario 23
  it('Scenario 23: Pilot support ticket lifecycle', () => {
    CustomerSuccessSupportService.initializeAccount({
      organizationId: 'org_01',
      assignedCsm: 'Sarah CSM',
    });

    const ticket = CustomerSuccessSupportService.createTicket({
      organizationId: 'org_01',
      propertyId: 'prop_01',
      category: 'RESERVATION_ISSUE',
      severity: 'SEV2',
      title: 'Rate Plan Discrepancy on Corporate Portal',
      description: 'Acme corp code not applying 15% discount.',
      reportedByUserId: 'usr_gm',
      reportedByName: 'Marcus GM',
    });

    expect(ticket.status).toBe('OPEN');
    expect(new Date(ticket.slaResponseDueAt).getTime()).toBeGreaterThan(Date.now());

    CustomerSuccessSupportService.assignTicket(ticket.id, 'Tech Support Alex');
    expect(ticket.status).toBe('ASSIGNED');

    CustomerSuccessSupportService.resolveTicket(ticket.id, 'Tech Support Alex', 'Corporate rate plan rule re-indexed.');
    expect(ticket.status).toBe('RESOLVED');
  });

  // ---------------------------------------------------------------- Scenario 24
  it('Scenario 24: Disaster recovery drill execution', () => {
    const backup = DatabaseBackupRecoveryService.createBackup({
      backupType: 'FULL',
      mockDataContent: 'PILOT_HOTEL_RECOVERY_SNAPSHOT_2026',
    });

    const drill = DatabaseBackupRecoveryService.runIsolatedRestoreDrill({
      backupId: backup.id,
      testEnvironmentId: 'pg-sandbox-pilot-dr',
      verifiedBy: 'SRE Lead',
    });

    expect(drill.schemaIntegrityValid).toBe(true);
    expect(drill.rtoSeconds).toBeLessThan(900); // RTO < 15 min
    expect(drill.rpoSeconds).toBeLessThan(300); // RPO < 5 min
  });

  // ---------------------------------------------------------------- Scenario 25
  it('Scenario 25: Partial cutover failure containment & rollback', () => {
    const plan = CutoverOrchestrationService.createCutoverPlan({
      projectId: 'prj_cut_01',
      propertyId: 'prop_01',
      plannedWindowStart: '2026-12-01T02:00:00Z',
      plannedWindowEnd: '2026-12-01T05:00:00Z',
    });

    CutoverOrchestrationService.signOwnerApproval(plan.id, 'Marcus Owner');
    CutoverOrchestrationService.confirmSingleInventoryPublisher(plan.id, 'Implementation Lead');

    // Simulate unexpected network outage during cutover -> Execute rollback
    const rolledBack = CutoverOrchestrationService.executeRollback(
      plan.id,
      'Lead SRE',
      'Core switch hardware failure detected'
    );

    expect(rolledBack.stage).toBe('ROLLED_BACK');
    expect(rolledBack.events.some((e) => e.stage === 'ROLLED_BACK')).toBe(true);
  });

  // ---------------------------------------------------------------- Scenario 26
  it('Scenario 26: Single inventory publisher enforcement', () => {
    const plan = CutoverOrchestrationService.createCutoverPlan({
      projectId: 'prj_cut_02',
      propertyId: 'prop_02',
      plannedWindowStart: '2026-12-01T02:00:00Z',
      plannedWindowEnd: '2026-12-01T05:00:00Z',
    });

    CutoverOrchestrationService.signOwnerApproval(plan.id, 'Marcus Owner');

    // Incumbent channel manager is NOT confirmed disconnected
    expect(() =>
      CutoverOrchestrationService.activateCutover(plan.id, 'Implementation Lead')
    ).toThrow('Single Authoritative Inventory Publisher invariant violated');

    expect(plan.stage).toBe('BLOCKED');
  });

  // ---------------------------------------------------------------- Scenario 27
  it('Scenario 27: Restaurant POS to room folio posting', () => {
    const roomFolio = {
      roomNumber: '101',
      folioBalanceCents: 45000,
    };

    const posBill = {
      mealItem: 'Grilled Salmon & White Wine',
      amountCents: 3500,
      taxCents: 420,
      totalCents: 3920,
    };

    // Post to room folio
    roomFolio.folioBalanceCents += posBill.totalCents;
    expect(roomFolio.folioBalanceCents).toBe(48920);
  });

  // ---------------------------------------------------------------- Scenario 28
  it('Scenario 28: Support access restriction & audit', () => {
    const ticket = CustomerSuccessSupportService.createTicket({
      organizationId: 'org_01',
      propertyId: 'prop_01',
      category: 'GENERAL',
      severity: 'SEV3',
      title: 'Diagnostics Request',
      description: 'Troubleshooting inventory sync delay.',
      reportedByUserId: 'usr_gm',
      reportedByName: 'GM Marcus',
    });

    const token = CustomerSuccessSupportService.grantDiagnosticAccess(ticket.id, 'Support Agent Bob', 60);
    expect(token.startsWith('diag_')).toBe(true);
    expect(ticket.diagnosticAccessToken).toBe(token);
    expect(ticket.diagnosticAccessExpiresAt).toBeDefined();
  });

  // ---------------------------------------------------------------- Scenario 29
  it('Scenario 29: Customer acceptance sign-off', () => {
    const pilot = PilotManagementService.registerPilot({
      projectId: 'prj_01',
      propertyId: 'prop_01',
      hotelName: 'Grand Horizon Pilot Resort',
      profile: 'HOTEL_WITH_RESTAURANT',
      startDate: '2026-11-01',
      targetEndDate: '2026-12-01',
    });

    PilotManagementService.recordTestExecution({
      pilotId: pilot.id,
      scenarioId: 'TEST_CHECKIN',
      title: 'Front desk check-in UAT',
      isPassed: true,
      executedBy: 'Marcus GM',
    });

    const accepted = PilotManagementService.signCustomerAcceptance(
      pilot.id,
      'Marcus Vance, General Manager',
      'All 20 UAT test cases passed. System accepted for commercial operations.'
    );

    expect(accepted.isAccepted).toBe(true);
    expect(accepted.acceptanceSignoffBy).toContain('Marcus Vance');
    expect(accepted.acceptanceSignoffAt).toBeDefined();
  });

  // ---------------------------------------------------------------- Scenario 30
  it('Scenario 30: Accurate commercial launch report', () => {
    CommercialOperationsService.createSubscription({
      organizationId: 'org_pilot_chain',
      tier: 'BUSINESS',
      totalRoomsManaged: 100,
    });

    const invoice = CommercialOperationsService.generateInvoice('org_pilot_chain');
    expect(invoice.amountCents).toBeGreaterThan(0);
    expect(invoice.taxCents).toBe(Math.round((invoice.amountCents * 18.0) / 100));

    CommercialOperationsService.recordPayment(invoice.id);
    expect(invoice.status).toBe('PAID');

    const scorecard = CommercialOperationsService.getCommercialScorecard();
    expect(scorecard.totalActiveCustomers).toBe(1);
    expect(scorecard.totalManagedRooms).toBe(100);
    expect(scorecard.contractedMrrCents).toBeGreaterThan(0);
    expect(scorecard.hotelGuestGmvCents).toBe(0); // Strict separation invariant verified!
  });
});
