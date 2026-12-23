// AI HOTEL OS — PHASE 13
// Typed Server Functions for Enterprise Hotel Workforce OS, Staff Intelligence & HCM

import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  employeeMasterService,
  employmentLifecycleService,
  laborPolicyEngine,
  shiftSchedulingEngine,
  constraintOptimizer,
  attendanceTimesheetService,
  leaveManagementService,
  payrollPreparationService,
  trainingSkillsRegistry,
  workplaceSafetyService,
  aiWorkforceSupervisor,
  employeeTrustGraphService,
  laborPolicyCompiler,
  staffingDigitalTwin,
  advancedRosterOptimizer,
  shiftMarketplaceService,
  crossPropertyExchangeService,
  attendanceIntegrityV2,
  payrollReconciliationNetwork,
  tipsServiceCharges,
  laborCostScenarioLab,
  careerSkillsStudio,
  confidentialHRCases,
  aiWorkforceGovernance,
} from './workforce';

// 1. Employee Master Data & Assignments
export const createEmployeePersonFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      legalName: string;
      preferredName?: string;
      email: string;
      phone?: string;
      dateOfBirth?: string;
      nationalTaxIdEncrypted?: string;
      emergencyContact?: { name: string; relationship: string; phone: string };
    }) => input
  )
  .handler(async ({ data }) => {
    return employeeMasterService.createPerson(data);
  });

export const createEmploymentRelationshipFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      legalEntityId: string;
      employeePersonId: string;
      applicationUserId?: string;
      contractType?: any;
      baseHourlyRateCents: number;
      overtimeMultiplierBps?: number;
      startDate: string;
      endDate?: string;
      noticePeriodDays?: number;
    }) => input
  )
  .handler(async ({ data }) => {
    return employeeMasterService.createEmployment(data);
  });

export const getMaskedEmployeeProfileFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      employmentId: string;
      requesterTenantId: string;
      requesterPropertyId?: string;
      roleTier: any;
    }) => input
  )
  .handler(async ({ data }) => {
    return employeeMasterService.getMaskedEmployeeProfile(data);
  });

export const assignEmployeePropertyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      employmentId: string;
      isPrimary?: boolean;
      startDate: string;
      endDate?: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return employeeMasterService.assignProperty(data);
  });

export const assignEmployeeDepartmentFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      employmentId: string;
      department: any;
      roleTitle: string;
      isSupervisor?: boolean;
    }) => input
  )
  .handler(async ({ data }) => {
    return employeeMasterService.assignDepartment(data);
  });

// 2. Employment Lifecycle
export const initializeOnboardingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { employmentId: string }) => input)
  .handler(async ({ data }) => {
    return employmentLifecycleService.initializeOnboarding(data.employmentId);
  });

export const completeOnboardingTaskFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { employmentId: string; taskId: string; verifiedBy: string }) => input)
  .handler(async ({ data }) => {
    return employmentLifecycleService.completeOnboardingTask(data);
  });

export const executeOffboardingFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      employmentId: string;
      reason: any;
      authorizedByHrId: string;
      effectiveDate: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return employmentLifecycleService.executeOffboarding(data);
  });

export const updateEmploymentStatusFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      employmentId: string;
      newStatus: any;
      actorRole: any;
      reason: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return employmentLifecycleService.updateStatus(data);
  });

// 3. Labor Policy
export const registerWorkforcePolicyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return laborPolicyEngine.registerPolicy(data);
  });

export const validateDailyHoursFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { tenantId: string; jurisdiction: string; durationHours: number }) => input)
  .handler(async ({ data }) => {
    return laborPolicyEngine.validateDailyHours(data.tenantId, data.jurisdiction, data.durationHours);
  });

// 4. Shift Scheduling & Roster Management
export const createShiftTemplateFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return shiftSchedulingEngine.createTemplate(data);
  });

export const createShiftRosterFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      department: string;
      startDate: string;
      endDate: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return shiftSchedulingEngine.createRoster(data);
  });

export const addRosterAssignmentFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      rosterId: string;
      employmentId: string;
      shiftTemplateId: string;
      shiftDate: string;
      roleCode: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return shiftSchedulingEngine.addAssignment(data);
  });

export const publishShiftRosterFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { rosterId: string; approvedBy: string }) => input)
  .handler(async ({ data }) => {
    return shiftSchedulingEngine.publishRoster(data.rosterId, data.approvedBy);
  });

export const requestShiftSwapFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return shiftSchedulingEngine.requestShiftSwap(data);
  });

export const approveShiftSwapFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { swapId: string; managerId: string }) => input)
  .handler(async ({ data }) => {
    return shiftSchedulingEngine.approveShiftSwapByManager(data.swapId, data.managerId);
  });

// 5. Constraint Optimizer
export const solveShiftRosterFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return constraintOptimizer.solveRoster(data);
  });

// 6. Time & Attendance
export const recordAttendancePunchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return attendanceTimesheetService.recordPunch(data);
  });

export const reconcileDailyTimesheetFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId: string;
      employmentId: string;
      workDate: string;
      scheduledHours?: number;
      approvedOvertimeHours?: number;
    }) => input
  )
  .handler(async ({ data }) => {
    return attendanceTimesheetService.reconcileDailyTimesheet(data);
  });

export const submitTimesheetCorrectionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return attendanceTimesheetService.submitCorrection(data);
  });

export const approveTimesheetCorrectionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      correctionId: string;
      approvedBy: string;
      reconciledRegularHours: number;
      reconciledOvertimeHours?: number;
    }) => input
  )
  .handler(async ({ data }) => {
    return attendanceTimesheetService.approveCorrection(data);
  });

export const approveTimesheetFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { employmentId: string; workDate: string; approvedBy: string }) => input)
  .handler(async ({ data }) => {
    return attendanceTimesheetService.approveTimesheet(
      data.employmentId,
      data.workDate,
      data.approvedBy
    );
  });

// 7. Leave Management
export const setLeaveEntitlementFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return leaveManagementService.setEntitlement(data);
  });

export const submitLeaveRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return leaveManagementService.submitLeaveRequest(data);
  });

export const approveLeaveRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { requestId: string; approvedBy: string }) => input)
  .handler(async ({ data }) => {
    return leaveManagementService.approveLeaveRequest(data.requestId, data.approvedBy);
  });

// 8. Payroll Preparation
export const createPayrollBatchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      legalEntityId: string;
      payPeriodStart: string;
      payPeriodEnd: string;
    }) => input
  )
  .handler(async ({ data }) => {
    return payrollPreparationService.createBatch(data);
  });

export const addPayrollLineFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return payrollPreparationService.addPayrollLine(data);
  });

export const approvePayrollBatchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { batchId: string; approvedBy: string }) => input)
  .handler(async ({ data }) => {
    return payrollPreparationService.approveBatch(data.batchId, data.approvedBy);
  });

export const exportPayrollBatchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { batchId: string; idempotencyKey: string }) => input)
  .handler(async ({ data }) => {
    return payrollPreparationService.exportBatch(data);
  });

// 9. Skills, Training & Safety
export const registerSkillDefinitionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return trainingSkillsRegistry.registerSkill(data);
  });

export const certifyEmployeeSkillFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return trainingSkillsRegistry.certifyEmployee(data);
  });

export const reportWorkplaceIncidentFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return workplaceSafetyService.reportIncident(data);
  });

export const listWorkplaceIncidentsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator(
    (input: {
      tenantId: string;
      propertyId?: string;
      requesterRole: any;
    }) => input
  )
  .handler(async ({ data }) => {
    return workplaceSafetyService.listIncidents(data);
  });

// 10. AI Workforce Supervisor
export const forecastStaffingDemandFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return aiWorkforceSupervisor.forecastStaffingDemand(data);
  });

// ==========================================
// PHASE 13 V2 ENTERPRISE SERVER FUNCTIONS
// ==========================================

// 11. Employee Trust Graph & Legal Employers
export const createLegalEmployerFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return employeeTrustGraphService.createLegalEmployer(data);
  });

export const createRelationshipVersionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return employeeTrustGraphService.createRelationshipVersion(data);
  });

export const registerAccommodationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return employeeTrustGraphService.registerAccommodation(data);
  });

// 12. Versioned Labor Policy Compiler
export const registerVersionedPolicyFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return laborPolicyCompiler.registerPolicyVersion(data);
  });

export const evaluateShiftProposalV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return laborPolicyCompiler.evaluateShiftProposal(data);
  });

// 13. Staffing Digital Twin 2.0
export const generateStaffingTwinSnapshotFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return staffingDigitalTwin.generateSnapshot(data);
  });

// 14. Advanced Roster Optimizer 2.0
export const runAdvancedRosterOptimizerFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return advancedRosterOptimizer.optimizeRoster(data);
  });

// 15. Shift Marketplace
export const createShiftMarketplaceRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return shiftMarketplaceService.createRequest(data);
  });

export const acceptShiftSwapOfferFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { requestId: string; acceptingEmployeeId: string }) => input)
  .handler(async ({ data }) => {
    return shiftMarketplaceService.acceptSwapOffer(data.requestId, data.acceptingEmployeeId);
  });

export const reviewShiftMarketplaceRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { requestId: string; managerUserId: string; approved: boolean; reason?: string }) => input)
  .handler(async ({ data }) => {
    return shiftMarketplaceService.reviewRequest(data.requestId, data.managerUserId, data.approved, data.reason);
  });

// 16. Cross-Property Workforce Exchange
export const createCrossPropertyReliefRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return crossPropertyExchangeService.createReliefRequest(data);
  });

export const approveCrossPropertyReliefRequestFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return crossPropertyExchangeService.approveReliefRequest(data);
  });

// 17. Attendance Integrity 2.0 & Disputes
export const recordAttendancePunchV2Fn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return attendanceIntegrityV2.recordPunch(data);
  });

export const submitTimesheetDisputeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return attendanceIntegrityV2.submitDispute(data);
  });

export const resolveTimesheetDisputeFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return attendanceIntegrityV2.resolveDispute(data);
  });

// 18. Payroll Reconciliation Network
export const createPayrollReconciliationBatchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return payrollReconciliationNetwork.createBatch(data);
  });

export const approvePayrollReconciliationBatchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { batchId: string; hrUserId: string; payrollUserId: string }) => input)
  .handler(async ({ data }) => {
    payrollReconciliationNetwork.validateBatch(data.batchId);
    payrollReconciliationNetwork.approveByHR(data.batchId, data.hrUserId);
    return payrollReconciliationNetwork.approveByPayroll(data.batchId, data.payrollUserId);
  });

export const exportPayrollReconciliationBatchFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { batchId: string; idempotencyKey: string }) => input)
  .handler(async ({ data }) => {
    return payrollReconciliationNetwork.exportBatch(data.batchId, data.idempotencyKey);
  });

// 19. Tips & Service Charges
export const createTipPoolFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return tipsServiceCharges.createTipPool(data);
  });

export const calculateTipDistributionFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return tipsServiceCharges.calculateTipDistribution(data);
  });

// 20. Labor Cost Scenario Lab
export const runLaborCostScenarioFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return laborCostScenarioLab.runScenarioSimulation(data);
  });

// 21. Career Skills Studio
export const registerCareerQualificationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return careerSkillsStudio.registerQualification(data);
  });

// 22. Confidential HR Cases
export const fileConfidentialHRCaseFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return confidentialHRCases.fileConfidentialCase(data);
  });

export const getConfidentialHRCaseDetailsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: { caseId: string; requestingPersonId: string }) => input)
  .handler(async ({ data }) => {
    return confidentialHRCases.getCaseDetails(data.caseId, data.requestingPersonId);
  });

// 23. AI Workforce Governance
export const generateAIRecommendationFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return aiWorkforceGovernance.generateRecommendation(data);
  });

export const submitEmployeeAIAppealFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .validator((input: any) => input)
  .handler(async ({ data }) => {
    return aiWorkforceGovernance.submitAppeal(data);
  });

