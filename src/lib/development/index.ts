/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Master Barrel Export & Synthetic Development Pilot Orchestrator
 */

export * from './project-governance.server';
export * from './master-schedule-engine.server';
export * from './cost-and-contracts.server';
export * from './design-and-bim.server';
export * from './field-and-safety.server';
export * from './commissioning-laboratory.server';
export * from './room-and-asset-handover.server';
export * from './hotel-preopening-engine.server';
export * from './opening-governance-engine.server';
export * from './development-ai-council.server';

import { projectGovernance } from './project-governance.server';
import { masterScheduleEngine } from './master-schedule-engine.server';
import { costAndContracts } from './cost-and-contracts.server';
import { designAndBim } from './design-and-bim.server';
import { fieldAndSafety } from './field-and-safety.server';
import { commissioningLaboratory } from './commissioning-laboratory.server';
import { roomAndAssetHandover } from './room-and-asset-handover.server';
import { hotelPreOpeningEngine } from './hotel-preopening-engine.server';
import { openingGovernanceEngine } from './opening-governance-engine.server';
import { developmentAiCouncil } from './development-ai-council.server';

/**
 * Reset all in-memory development state for clean test isolation
 */
export function resetAllDevelopmentServices(): void {
  projectGovernance.reset();
  masterScheduleEngine.reset();
  costAndContracts.reset();
  designAndBim.reset();
  fieldAndSafety.reset();
  commissioningLaboratory.reset();
  roomAndAssetHandover.reset();
  hotelPreOpeningEngine.reset();
  openingGovernanceEngine.reset();
  developmentAiCouncil.reset();
}

/**
 * Setup Synthetic Pilot: Project Horizon — Hotel Development (120-Room Hotel Build)
 */
export function setupSyntheticProjectHorizonDevelopment() {
  resetAllDevelopmentServices();

  const dealId = 'deal_project_horizon_001';
  const projectId = 'proj_horizon_dev_01';
  const projectCode = 'HORIZON_MIA_DEV';
  const legalEntityId = 'org_apex_horizon_fl';

  // 1. Register approved Phase 21 investment linkage
  projectGovernance.registerApprovedInvestment(dealId);

  // 2. Initialize Development Project
  const project = projectGovernance.createProject({
    projectId,
    dealId,
    legalEntityId,
    projectName: 'Project Horizon — Hotel Development Execution',
    projectCode,
    projectType: 'MAJOR_RENOVATION',
    roomCount: 120,
    targetOpeningDate: '2027-05-01',
    approvedBudgetUsd: 14500000,
    contingencyBudgetUsd: 1160000, // 8%
    sponsorName: 'Apex Hospitality Capital Partners',
    projectManager: 'Christopher Hayes, PE, PMP',
  });

  // 3. Approve Project Charter
  const charter = projectGovernance.approveCharter(projectId, {
    scopeSummary: 'Comprehensive 120-key hotel transformation including structural reinforcement, MEP replacement, guestroom fit-out, and pre-opening cutover.',
    sponsorSignoffName: 'Eleanor Vance, Chief Investment Officer',
  });

  // Advance to Baseline Planning
  projectGovernance.advanceStage(projectId, 'BASELINE_PLANNING', 'Project Controls Lead');

  // 4. Budget & Cost Setup
  costAndContracts.setProjectBudget(projectId, 14500000, 1160000);
  const generalContract = costAndContracts.registerContract({
    contractId: 'cnt_horizon_gc_01',
    projectId,
    contractorName: 'Coastal Atlantic Construction Corp',
    contractCode: 'CACC-2026-HORIZON',
    contractForm: 'FIDIC_SILVER',
    contractValueUsd: 12800000,
    retentionPct: 0.05,
    effectiveDate: '2026-11-20',
  });

  // 5. Controlled Design Variation Order
  const variation = costAndContracts.submitVariation({
    variationId: 'var_horizon_elec_01',
    projectId,
    contractId: generalContract.contractId,
    variationCode: 'VO-ELEC-001',
    title: 'Guestroom Smart Keyless Access Electrical Conduit Routing',
    scopeDelta: 'Re-route low-voltage conduit channels through corridor ceiling plenums to support Phase 10 smart locks',
    costDeltaUsd: 185000,
    scheduleImpactDays: 2,
  });

  costAndContracts.approveVariation(variation.variationId, 'Christopher Hayes, Lead Engineer');

  // 6. Payment Certificate (with 5% retention)
  const paymentCert = costAndContracts.issuePaymentCertificate({
    certificateId: 'cert_horizon_001',
    projectId,
    contractId: generalContract.contractId,
    certificateNumber: 'IPC-01',
    periodEndDate: '2026-12-31',
    applicationAmountUsd: 2500000,
    certifiedAmountUsd: 2500000,
    certifiedBy: 'Marcus Sterling, Chief Financial Officer',
  });

  // 7. Master Schedule Activities & Dependencies
  masterScheduleEngine.addActivity({
    activityId: 'act_01_site',
    projectId,
    packageId: 'pkg_site',
    activityCode: 'ACT-001',
    name: 'Site Prep & Demolition',
    durationDays: 20,
    isMilestone: false,
  });

  masterScheduleEngine.addActivity({
    activityId: 'act_02_struct',
    projectId,
    packageId: 'pkg_struct',
    activityCode: 'ACT-002',
    name: 'Structural Reinforcement & Core MEP',
    durationDays: 45,
    isMilestone: false,
  });

  masterScheduleEngine.addActivity({
    activityId: 'act_03_fitout',
    projectId,
    packageId: 'pkg_fitout',
    activityCode: 'ACT-003',
    name: 'Guestroom Architectural Fit-Out (Levels 1-4)',
    durationDays: 60,
    isMilestone: false,
  });

  masterScheduleEngine.addActivity({
    activityId: 'act_04_comm',
    projectId,
    packageId: 'pkg_comm',
    activityCode: 'ACT-004',
    name: 'MEP & Life-Safety Commissioning',
    durationDays: 25,
    isMilestone: false,
  });

  masterScheduleEngine.addActivity({
    activityId: 'act_05_preopening',
    projectId,
    packageId: 'pkg_preopen',
    activityCode: 'ACT-005',
    name: 'Hotel Operations Drills & Soft Opening',
    durationDays: 20,
    isMilestone: false,
  });

  masterScheduleEngine.addActivity({
    activityId: 'act_06_opening',
    projectId,
    packageId: 'pkg_open',
    activityCode: 'ACT-006',
    name: 'Hotel Grand Opening Authorization',
    durationDays: 0,
    isMilestone: true,
  });

  // Link Finish-to-Start dependencies
  masterScheduleEngine.addDependency({ dependencyId: 'dep_1_2', projectId, predecessorId: 'act_01_site', successorId: 'act_02_struct', dependencyType: 'FS', lagDays: 0 });
  masterScheduleEngine.addDependency({ dependencyId: 'dep_2_3', projectId, predecessorId: 'act_02_struct', successorId: 'act_03_fitout', dependencyType: 'FS', lagDays: 0 });
  masterScheduleEngine.addDependency({ dependencyId: 'dep_3_4', projectId, predecessorId: 'act_03_fitout', successorId: 'act_04_comm', dependencyType: 'FS', lagDays: 0 });
  masterScheduleEngine.addDependency({ dependencyId: 'dep_4_5', projectId, predecessorId: 'act_04_comm', successorId: 'act_05_preopening', dependencyType: 'FS', lagDays: 0 });
  masterScheduleEngine.addDependency({ dependencyId: 'dep_5_6', projectId, predecessorId: 'act_05_preopening', successorId: 'act_06_opening', dependencyType: 'FS', lagDays: 0 });

  const scheduleEval = masterScheduleEngine.evaluateSchedule(projectId);

  // 8. Design Revision & Superseding
  designAndBim.publishRevision({
    documentId: 'dwg_horizon_a101_r0',
    projectId,
    drawingNumber: 'A-101',
    title: 'Typical Guestroom Layout Plan',
    discipline: 'ARCHITECTURAL',
    revision: 'Rev 0',
    fileContent: 'Initial Layout Blueprint A-101 v0',
  });

  const updatedDrawing = designAndBim.publishRevision({
    documentId: 'dwg_horizon_a101_r1',
    projectId,
    drawingNumber: 'A-101',
    title: 'Typical Guestroom Layout Plan (Updated Desk & Bath)',
    discipline: 'ARCHITECTURAL',
    revision: 'Rev 1',
    fileContent: 'Superseding Layout Blueprint A-101 v1',
  });

  // 9. Field Quality & Hold Points
  const holdPoint = fieldAndSafety.registerHoldPoint({
    holdPointId: 'hp_horizon_fire_01',
    projectId,
    holdPointType: 'HP_FIRE_PRESSURE',
    title: 'Standpipe & Sprinkler Hydrostatic Pressure Test',
    description: 'Witness 200 psi pressure hold for 2 hours with zero pressure drop',
    requiredInspectorRole: 'FIRE_MARSHAL',
  });

  fieldAndSafety.releaseHoldPoint({
    holdPointId: holdPoint.holdPointId,
    releasedBy: 'Fire Marshal Captain David Torres',
    inspectorRole: 'FIRE_MARSHAL',
    releaseEvidenceRef: 'MDFR-PERMIT-FIRE-2026-991',
  });

  // Log Defect in Room 204 and verify remediation
  const defect = fieldAndSafety.logDefectNcr({
    projectId,
    roomNumber: '204',
    systemCode: 'MEP_HVAC',
    severity: 'CRITICAL_LIFE_SAFETY',
    title: 'Smoke damper actuator cable disconnected',
    description: 'Damper in ceiling plenum failed fail-safe closure test',
    contractorName: 'Coastal Atlantic Construction Corp',
  });

  fieldAndSafety.recordReinspection(defect.defectId, 'PASSED', 'Lead QA/QC Inspector Sarah Klein');

  // 10. Commissioning Tests
  commissioningLaboratory.registerSystem(projectId, {
    systemCode: 'FIRE_SMOKE_EVAC',
    name: 'Stairwell Pressurization & Smoke Evacuation',
    category: 'LIFE_SAFETY',
    isPrecheckComplete: true,
    status: 'READY_FOR_TEST',
  });

  const commTest = commissioningLaboratory.executeTest({
    projectId,
    systemCode: 'FIRE_SMOKE_EVAC',
    testName: 'Stairwell 1 & 2 Differential Pressure Hold',
    procedureVersion: 'ASHRAE-202-SMK-V2',
    measuredValues: {
      doorOpeningForceLbs: 22,
      stairwellDifferentialPressureInWg: 0.08,
      damperActuationTimeSeconds: 4.5,
    },
    acceptanceThresholds: {
      doorOpeningForceLbs: { max: 30 },
      stairwellDifferentialPressureInWg: { min: 0.05, max: 0.18 },
      damperActuationTimeSeconds: { max: 10 },
    },
    witnessName: 'Chief Fire Inspector David Torres',
    witnessRole: 'FIRE_MARSHAL',
    isAiCertified: false,
  });

  // 11. Room-by-Room Acceptance for 120 Rooms
  for (let fl = 1; fl <= 4; fl++) {
    for (let rm = 1; rm <= 30; rm++) {
      const roomNum = `${fl}${rm.toString().padStart(2, '0')}`;
      const pmsId = `pms_room_horizon_${roomNum}`;
      roomAndAssetHandover.registerRoom({ projectId, roomNumber: roomNum, floorNumber: fl, pmsRoomId: pmsId });
      roomAndAssetHandover.inspectRoom(projectId, roomNum);
      roomAndAssetHandover.completeHousekeeping(projectId, roomNum);
      roomAndAssetHandover.acceptPhysicalRoom(projectId, roomNum, 'Hotel General Manager Elena Gomez');
      roomAndAssetHandover.releaseRoomToPms(projectId, roomNum, pmsId);
    }
  }

  // 12. Pre-Opening Department Checkpoints
  hotelPreOpeningEngine.initializeDepartments(projectId);
  const departments = ['FRONT_OFFICE', 'HOUSEKEEPING', 'ENGINEERING', 'FOOD_AND_BEVERAGE', 'INFORMATION_TECHNOLOGY', 'FINANCE'] as const;
  for (const d of departments) {
    hotelPreOpeningEngine.updateDepartmentCheckpoint({
      projectId,
      department: d,
      ownerName: `Director of ${d}`,
      isStaffTrained: true,
      trainingEvidenceRef: `TRAIN-CERT-P13-${d}-100PCT`,
      isSopAcknowledged: true,
    });
  }

  // 13. Synthetic Soft-Opening Simulation
  const drill = hotelPreOpeningEngine.executeSoftOpeningSimulation({
    projectId,
    guestName: 'Dr. Julian Thorne (VIP Synthetic Guest)',
    roomNumber: '304',
    simulatedSpendUsd: 385.50,
  });

  // 14. 12 Opening Gates Evaluation
  const openingAssessment = openingGovernanceEngine.evaluateOpeningGates({
    openingPlanId: 'opening_horizon_001',
    projectId,
    propertyId: 'prop_horizon_mia',
    environment: 'SYNTHETIC_SANDBOX',
    requestedRoomIds: roomAndAssetHandover.listRooms(projectId).map((r) => r.roomNumber),
    requestedCapabilities: ['PMS', 'FRONT_DESK', 'HOUSEKEEPING', 'FNB', 'PAYMENTS', 'GUEST_WIFI'],
    evidence: {
      hasValidOccupancyCertificate: true,
      occupancyCertRef: 'CITY-MIA-BCH-CO-2026-8812',
      hasLifeSafetyApproval: true,
      lifeSafetyRef: 'MDFR-FINAL-SIGNOFF-2026-992',
      isCommissioningComplete: true,
      areRoomsPhysicallyAccepted: true,
      unacceptedRoomCount: 0,
      isStaffTrained: true,
      isPmsConfigured: true,
      isOtaCredentialsVerified: true,
      isPaymentGatewayLive: true,
      isFnBHealthPermitValid: true,
      isNetworkVlanSegregated: true,
      isPhase15AssurancePassed: true,
      executiveSignoffCount: 4,
    },
  });

  // 15. AI Council Review
  const aiReview = developmentAiCouncil.conductProjectReview({
    projectId,
    projectName: 'Project Horizon — Hotel Development Execution',
    criticalPathDays: scheduleEval.totalProjectDurationDays,
    budgetVarianceUsd: costAndContracts.getCostSummary(projectId).costVarianceUsd,
    openCriticalDefectCount: 0,
    unmetOpeningGateCount: 0,
  });

  return {
    projectId,
    project,
    charter,
    generalContract,
    variation,
    paymentCert,
    scheduleEval,
    updatedDrawing,
    holdPoint,
    defect,
    commTest,
    roomCount: 120,
    drill,
    openingAssessment,
    aiReview,
  };
}
