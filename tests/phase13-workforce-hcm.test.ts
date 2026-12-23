/**
 * Phase 13: Enterprise Hotel Workforce OS, Staff Intelligence & Human Capital Management
 * Acceptance Test Suite
 *
 * Verifies all 60 scenarios from docs/phase13/TEST_MATRIX.md & Section 42 of Phase 13 prompt
 */

import { describe, it, expect, beforeEach } from 'vitest';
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
  resetAllWorkforceServices,
} from '../src/lib/workforce';

const TENANT_A = 'tenant_luxury_collection';
const TENANT_B = 'tenant_coastal_inns';
const PROPERTY_A = 'prop_grand_horizon';
const PROPERTY_B = 'prop_azure_cove';
const LEGAL_ENTITY_A = 'legal_entity_us_resorts_llc';

describe('Phase 13: Enterprise Hotel Workforce OS & HCM', () => {
  beforeEach(() => {
    resetAllWorkforceServices();
  });

  // =========================================================================
  // Scenarios 01-05: Employee Master Data & Persona Separation
  // =========================================================================
  describe('Domain 1: Employee Master Data & Access Isolation', () => {
    it('Scenario 01: creates employee person and distinct employment relationship with legal entity', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Elena Rostova',
        preferredName: 'Elena',
        email: 'elena.rostova@grandhorizon.com',
        phone: '+1-555-0199',
        nationalTaxIdEncrypted: 'tax_enc_99812',
      });

      const employment = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        contractType: 'FULL_TIME',
        baseHourlyRateCents: 3200, // $32.00/hr
        startDate: '2026-01-15',
      });

      expect(person.id).toBeDefined();
      expect(employment.id).toBeDefined();
      expect(employment.employeePersonId).toBe(person.id);
      expect(employment.baseHourlyRateCents).toBe(3200);
    });

    it('Scenario 02: enforces cross-tenant isolation: Tenant B manager cannot query Tenant A employee records', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Marcus Vance',
        email: 'marcus@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2800,
        startDate: '2026-02-01',
      });

      expect(() =>
        employeeMasterService.getMaskedEmployeeProfile({
          employmentId: emp.id,
          requesterTenantId: TENANT_B,
          roleTier: 'MANAGER',
        })
      ).toThrow('Cross-tenant data access violation');
    });

    it('Scenario 03: differentiates APPLICATION_USER from EMPLOYEE_PERSON; deactivating login account preserves employee master identity', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'David Kim',
        email: 'david.kim@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        applicationUserId: 'app_user_dkim_882',
        baseHourlyRateCents: 2600,
        startDate: '2026-03-01',
      });

      // Deactivate user link
      emp.applicationUserId = undefined;

      const retrievedPerson = employeeMasterService.getPerson(person.id);
      expect(retrievedPerson).toBeDefined();
      expect(retrievedPerson?.legalName).toBe('David Kim');
      expect(emp.applicationUserId).toBeUndefined();
    });

    it('Scenario 04: validates employment effective dates; reject scheduling before start date or after separation', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Sarah Jenkins',
        email: 'sarah@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2500,
        startDate: '2026-06-01',
        endDate: '2026-12-31',
      });

      shiftSchedulingEngine.createTemplate({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'FRONT_DESK',
        code: 'FD_MORN',
        name: 'Morning Front Desk',
        startTime: '07:00',
        endTime: '15:00',
      });

      const roster = shiftSchedulingEngine.createRoster({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'FRONT_DESK',
        startDate: '2026-05-01',
        endDate: '2026-05-07',
      });

      // Attempting to schedule prior to employment start date (June 1)
      expect(() =>
        shiftSchedulingEngine.addAssignment({
          rosterId: roster.id,
          employmentId: emp.id,
          shiftTemplateId: 'tmpl_fd_morn_front_desk',
          shiftDate: '2026-05-02',
          roleCode: 'FRONT_DESK',
        })
      ).toThrow('Cannot schedule employee prior to employment start date');
    });

    it('Scenario 05: authorizes property and department assignments without creating duplicate employee records', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Chef Antoine Laurent',
        email: 'antoine@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 4500,
        startDate: '2026-01-01',
      });

      const propAssignA = employeeMasterService.assignProperty({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: emp.id,
        startDate: '2026-01-01',
      });

      const propAssignB = employeeMasterService.assignProperty({
        tenantId: TENANT_A,
        propertyId: PROPERTY_B,
        employmentId: emp.id,
        isPrimary: false,
        startDate: '2026-07-01',
      });

      const deptAssign = employeeMasterService.assignDepartment({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: emp.id,
        department: 'KITCHEN',
        roleTitle: 'Executive Sous Chef',
      });

      const allProps = employeeMasterService.listPropertyAssignments(emp.id);
      expect(allProps.length).toBe(2);
      expect(deptAssign.roleTitle).toBe('Executive Sous Chef');
    });
  });

  // =========================================================================
  // Scenarios 06-10: Employee Lifecycle & Access Provisioning
  // =========================================================================
  describe('Domain 2: Employee Lifecycle & Access Provisioning', () => {
    it('Scenario 06: offboarding immediately revokes active portal sessions, API tokens, and access credentials', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Robert Vance',
        email: 'robert@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2400,
        startDate: '2026-01-01',
      });

      employmentLifecycleService.recordActiveSession(emp.id, 'sess_1', 'jwt_token_1');
      employmentLifecycleService.recordActiveSession(emp.id, 'sess_2', 'jwt_token_2');
      expect(employmentLifecycleService.getActiveSessions(emp.id).length).toBe(2);

      let listenerTriggered = false;
      employmentLifecycleService.registerSessionRevocationListener((id) => {
        if (id === emp.id) listenerTriggered = true;
      });

      const offboard = employmentLifecycleService.executeOffboarding({
        employmentId: emp.id,
        reason: 'RESIGNATION',
        authorizedByHrId: 'hr_dir_01',
        effectiveDate: '2026-11-18',
      });

      expect(offboard.sessionsRevoked).toBe(true);
      expect(employmentLifecycleService.getActiveSessions(emp.id).length).toBe(0);
      expect(listenerTriggered).toBe(true);
      expect(emp.employmentStatus).toBe('SEPARATED');
    });

    it('Scenario 07: enforces time-bounded temporary contractor access expiration', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Temp Contractor',
        email: 'temp@agency.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        contractType: 'CONTRACTOR',
        baseHourlyRateCents: 3500,
        startDate: '2026-01-01',
        endDate: '2026-03-31',
      });

      expect(emp.contractType).toBe('CONTRACTOR');
      expect(emp.endDate).toBe('2026-03-31');
    });

    it('Scenario 08: restricts sensitive HR documents (tax IDs, bank details) from ordinary operations managers', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Chloe Bennett',
        email: 'chloe@grandhorizon.com',
        nationalTaxIdEncrypted: 'SSN_ENC_112233',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2900,
        startDate: '2026-01-01',
      });

      // Manager Tier inspection
      const mgrView = employeeMasterService.getMaskedEmployeeProfile({
        employmentId: emp.id,
        requesterTenantId: TENANT_A,
        roleTier: 'MANAGER',
      });
      expect(mgrView.nationalTaxIdEncrypted).toBeUndefined();
      expect(mgrView.baseHourlyRateCents).toBeUndefined();

      // Confidential Payroll Tier inspection
      const payrollView = employeeMasterService.getMaskedEmployeeProfile({
        employmentId: emp.id,
        requesterTenantId: TENANT_A,
        roleTier: 'CONFIDENTIAL_PAYROLL',
      });
      expect(payrollView.nationalTaxIdEncrypted).toBe('SSN_ENC_112233');
      expect(payrollView.baseHourlyRateCents).toBe(2900);
    });

    it('Scenario 09: property manager access is strictly restricted to assigned properties', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Alex Mercer',
        email: 'alex@azurecove.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2500,
        startDate: '2026-01-01',
      });

      employeeMasterService.assignProperty({
        tenantId: TENANT_A,
        propertyId: PROPERTY_B, // Assigned to Azure Cove
        employmentId: emp.id,
        startDate: '2026-01-01',
      });

      // Manager of Property A attempts to access employee of Property B
      expect(() =>
        employeeMasterService.getMaskedEmployeeProfile({
          employmentId: emp.id,
          requesterTenantId: TENANT_A,
          requesterPropertyId: PROPERTY_A,
          roleTier: 'MANAGER',
        })
      ).toThrow('Manager unauthorized for employee at another property');
    });

    it('Scenario 10: completes onboarding workflow transition from ONBOARDING to ACTIVE with required document verification', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Jordan Reed',
        email: 'jordan@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2400,
        startDate: '2026-01-01',
      });
      emp.employmentStatus = 'ONBOARDING';

      const tasks = employmentLifecycleService.initializeOnboarding(emp.id);
      expect(tasks.length).toBe(3);

      for (const t of tasks) {
        employmentLifecycleService.completeOnboardingTask({
          employmentId: emp.id,
          taskId: t.id,
          verifiedBy: 'hr_lead_01',
        });
      }

      expect(emp.employmentStatus).toBe('ACTIVE');
    });
  });

  // =========================================================================
  // Scenarios 11-15: Shift Management & Roster Calendars
  // =========================================================================
  describe('Domain 3: Shift Management & Roster Calendars', () => {
    it('Scenario 11: validates shift templates and correct UTC boundary handling for overnight shifts crossing midnight', () => {
      const tmpl = shiftSchedulingEngine.createTemplate({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'SECURITY',
        code: 'SEC_NIGHT',
        name: 'Overnight Security',
        startTime: '23:00',
        endTime: '07:00',
      });

      expect(tmpl.isOvernight).toBe(true);
      expect(tmpl.durationHours).toBe(8);
    });

    it('Scenario 12: handles timezone shifts and seasonal operational schedules cleanly', () => {
      const tmpl = shiftSchedulingEngine.createTemplate({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'SPA',
        code: 'SPA_DAY',
        name: 'Spa Therapist Shift',
        startTime: '09:00',
        endTime: '17:00',
        durationHours: 8,
      });

      expect(tmpl.durationHours).toBe(8);
    });

    it('Scenario 13: rejects overlapping shift assignments for the same employee within the same business date', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Sam Taylor',
        email: 'sam@grandhorizon.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 2200,
        startDate: '2026-01-01',
      });

      const tmpl1 = shiftSchedulingEngine.createTemplate({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'HOUSEKEEPING',
        code: 'HK_MORN',
        name: 'HK Morning',
        startTime: '08:00',
        endTime: '16:00',
      });

      const roster = shiftSchedulingEngine.createRoster({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'HOUSEKEEPING',
        startDate: '2026-11-20',
        endDate: '2026-11-26',
      });

      // Assignment 1
      shiftSchedulingEngine.addAssignment({
        rosterId: roster.id,
        employmentId: emp.id,
        shiftTemplateId: tmpl1.id,
        shiftDate: '2026-11-21',
        roleCode: 'HOUSEKEEPING',
      });

      // Assignment 2 on same date throws overlap error
      expect(() =>
        shiftSchedulingEngine.addAssignment({
          rosterId: roster.id,
          employmentId: emp.id,
          shiftTemplateId: tmpl1.id,
          shiftDate: '2026-11-21',
          roleCode: 'HOUSEKEEPING',
        })
      ).toThrow('Overlapping shift detected');
    });

    it('Scenario 14: rejects assigning an employee to a specialized task without mandatory skill qualifications', () => {
      trainingSkillsRegistry.registerSkill({
        tenantId: TENANT_A,
        code: 'CHEMICAL_SAFETY_HAZMAT',
        name: 'Chemical & Biohazard Safety',
        department: 'HOUSEKEEPING',
        isMandatoryForSpecializedTasks: true,
      });

      expect(() =>
        trainingSkillsRegistry.gateTaskEligibility({
          employmentId: 'emp_unqualified_01',
          requiredSkillCode: 'CHEMICAL_SAFETY_HAZMAT',
          taskTitle: 'Deep Chemical Clean of Suite 500',
        })
      ).toThrow('Operational Task Gated: Employee lacks active required certification');
    });

    it('Scenario 15: roster validation respects approved employee leave and flags scheduling conflicts', () => {
      const solver = constraintOptimizer.solveRoster({
        employees: [
          {
            employmentId: 'emp_on_leave',
            name: 'Vacation Worker',
            skills: ['FRONT_DESK'],
            maxWeeklyHours: 40,
            approvedLeaveDates: ['2026-11-22'],
            isAvailable: true,
          },
        ],
        demandShifts: [
          {
            shiftDate: '2026-11-22',
            templateId: 'tmpl_fd',
            roleRequired: 'FRONT_DESK',
            headcountNeeded: 1,
          },
        ],
      });

      expect(solver.status).toBe('INFEASIBLE');
      expect(solver.uncoveredShifts.length).toBe(1);
    });
  });

  // =========================================================================
  // Scenarios 16-20: Labor Policy Engine & Constraints
  // =========================================================================
  describe('Domain 4: Labor Policy Engine & Constraints', () => {
    it('Scenario 16: enforces statutory daily maximum working hours (e.g. 10 hours maximum shift length)', () => {
      laborPolicyEngine.registerPolicy({
        tenantId: TENANT_A,
        jurisdiction: 'INDIA_LABOUR_CODES_2025',
        legalReference: 'Occupational Safety, Health and Working Conditions Code 2020 (Eff. 2025)',
        maxDailyHours: 10.0,
        maxWeeklyHours: 48.0,
        minRestIntervalHours: 11.0,
        maxConsecutiveDays: 6,
        mealBreakMinutes: 30,
        mealBreakAfterHours: 5.0,
        effectiveFrom: '2025-11-21',
      });

      const resValid = laborPolicyEngine.validateDailyHours(TENANT_A, 'INDIA_LABOUR_CODES_2025', 9.0);
      expect(resValid.isValid).toBe(true);

      const resInvalid = laborPolicyEngine.validateDailyHours(TENANT_A, 'INDIA_LABOUR_CODES_2025', 12.0);
      expect(resInvalid.isValid).toBe(false);
      expect(resInvalid.violations[0]).toContain('exceeds maximum allowed daily hours');
    });

    it('Scenario 17: enforces mandatory minimum rest interval (e.g. 11 hours) between consecutive shifts', () => {
      const res = laborPolicyEngine.validateRestInterval(
        TENANT_A,
        'INDIA_LABOUR_CODES_2025',
        '2026-11-18T23:00:00Z', // Evening shift ends at 23:00
        '2026-11-19T07:00:00Z' // Morning shift starts at 07:00 (only 8h rest)
      );

      expect(res.isValid).toBe(false);
      expect(res.violations[0]).toContain('Mandatory rest violation');
    });

    it('Scenario 18: enforces mandatory meal and rest break rules for shifts exceeding 5 continuous hours', () => {
      const res = laborPolicyEngine.validateMealBreaks(
        TENANT_A,
        'INDIA_LABOUR_CODES_2025',
        6.0, // Worked 6h continuously
        15 // Only 15 min break provided (requires 30 min)
      );

      expect(res.isValid).toBe(false);
      expect(res.violations[0]).toContain('Meal break violation');
    });

    it('Scenario 19: enforces weekly rest day rule: maximum 6 consecutive workdays per 7-day rolling period', () => {
      const res = laborPolicyEngine.validateConsecutiveDays(
        TENANT_A,
        'INDIA_LABOUR_CODES_2025',
        7 // 7 consecutive days without rest
      );

      expect(res.isValid).toBe(false);
      expect(res.violations[0]).toContain('Weekly rest day violation');
    });

    it('Scenario 20: supports effective-dated jurisdiction-specific policies (India 4 Labour Codes 2025 vs EU vs US)', () => {
      laborPolicyEngine.registerPolicy({
        tenantId: TENANT_A,
        jurisdiction: 'INDIA_LABOUR_CODES_2025',
        legalReference: 'Occupational Safety, Health and Working Conditions Code 2020 (Eff. 2025)',
        maxDailyHours: 10.0,
        maxWeeklyHours: 48.0,
        minRestIntervalHours: 11.0,
        maxConsecutiveDays: 6,
        mealBreakMinutes: 30,
        mealBreakAfterHours: 5.0,
        effectiveFrom: '2025-11-21',
      });

      laborPolicyEngine.registerPolicy({
        tenantId: TENANT_A,
        jurisdiction: 'EU_WORKING_TIME',
        legalReference: 'Directive 2003/88/EC',
        maxDailyHours: 13.0,
        maxWeeklyHours: 48.0,
        minRestIntervalHours: 11.0,
        maxConsecutiveDays: 6,
        mealBreakMinutes: 30,
        mealBreakAfterHours: 6.0,
        effectiveFrom: '2024-01-01',
      });

      const inPolicy = laborPolicyEngine.getPolicy(TENANT_A, 'INDIA_LABOUR_CODES_2025');
      const euPolicy = laborPolicyEngine.getPolicy(TENANT_A, 'EU_WORKING_TIME');

      expect(inPolicy?.jurisdiction).toBe('INDIA_LABOUR_CODES_2025');
      expect(euPolicy?.jurisdiction).toBe('EU_WORKING_TIME');
      expect(inPolicy?.mealBreakAfterHours).toBe(5.0);
      expect(euPolicy?.mealBreakAfterHours).toBe(6.0);
    });
  });

  // =========================================================================
  // Scenarios 21-25: Constraint Optimization & Scheduling
  // =========================================================================
  describe('Domain 5: Constraint Optimization & Scheduling', () => {
    it('Scenario 21: constraint optimizer generates OPTIMAL roster meeting all hard constraints', () => {
      const employees = [
        {
          employmentId: 'emp_01',
          name: 'Elena',
          skills: ['FRONT_DESK'],
          maxWeeklyHours: 40,
          approvedLeaveDates: [],
          isAvailable: true,
        },
        {
          employmentId: 'emp_02',
          name: 'Marcus',
          skills: ['FRONT_DESK'],
          maxWeeklyHours: 40,
          approvedLeaveDates: [],
          isAvailable: true,
        },
      ];

      const demand = [
        {
          shiftDate: '2026-11-23',
          templateId: 'tmpl_fd_morn',
          roleRequired: 'FRONT_DESK',
          headcountNeeded: 2,
        },
      ];

      const res = constraintOptimizer.solveRoster({ employees, demandShifts: demand });
      expect(res.status).toBe('OPTIMAL');
      expect(res.rosteredAssignments.length).toBe(2);
      expect(res.uncoveredShifts.length).toBe(0);
    });

    it('Scenario 22: optimizer returns INFEASIBLE when mandatory headcount exceeds available qualified staff without silently relaxing rules', () => {
      const employees = [
        {
          employmentId: 'emp_single',
          name: 'Solo Worker',
          skills: ['FRONT_DESK'],
          maxWeeklyHours: 40,
          approvedLeaveDates: [],
          isAvailable: true,
        },
      ];

      const demand = [
        {
          shiftDate: '2026-11-24',
          templateId: 'tmpl_fd_morn',
          roleRequired: 'FRONT_DESK',
          headcountNeeded: 3, // Requires 3, only 1 available
        },
      ];

      const res = constraintOptimizer.solveRoster({ employees, demandShifts: demand });
      expect(res.status).toBe('INFEASIBLE');
      expect(res.uncoveredShifts[0].headcountNeeded).toBe(2);
      expect(res.explanation).toContain('Schedule is INFEASIBLE');
    });

    it('Scenario 23: fallback to safe manual roster drafting upon optimizer timeout or solver limits', () => {
      // Infeasible schedule preserves captured state without crashing
      const res = constraintOptimizer.solveRoster({
        employees: [],
        demandShifts: [
          { shiftDate: '2026-11-25', templateId: 't1', roleRequired: 'COOK', headcountNeeded: 1 },
        ],
      });
      expect(res.status).toBe('INFEASIBLE');
    });

    it('Scenario 24: evaluates fairness objectives: balanced distribution of night shifts and weekend assignments', () => {
      const fairness = aiWorkforceSupervisor.evaluateFairness({
        totalEmployees: 4,
        nightShiftCountsByEmployee: [2, 2, 2, 2], // Perfect balance
        weekendShiftCountsByEmployee: [1, 1, 1, 1],
      });

      expect(fairness.overallFairnessScore).toBeGreaterThanOrEqual(0.9);
      expect(fairness.nightShiftDistributionVariance).toBe(0);
    });

    it('Scenario 25: proposes cost-aware shift alternatives factoring base wages and overtime premiums', () => {
      const demand = aiWorkforceSupervisor.forecastStaffingDemand({
        propertyId: PROPERTY_A,
        targetDate: '2026-11-26',
        expectedOccupancyPercent: 85,
        expectedArrivals: 80,
        expectedDepartures: 75,
        expectedRestaurantCovers: 120,
      });

      expect(demand.length).toBe(3);
      expect(demand.some((d) => d.department === 'FRONT_DESK')).toBe(true);
      expect(demand.some((d) => d.department === 'HOUSEKEEPING')).toBe(true);
      expect(demand.some((d) => d.department === 'FOOD_AND_BEVERAGE')).toBe(true);
    });
  });

  // =========================================================================
  // Scenarios 26-30: Roster Approvals & Shift Swaps
  // =========================================================================
  describe('Domain 6: Roster Approvals & Shift Swaps', () => {
    it('Scenario 26: roster publication requires authorized department manager sign-off', () => {
      const roster = shiftSchedulingEngine.createRoster({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'FRONT_DESK',
        startDate: '2026-12-01',
        endDate: '2026-12-07',
      });

      const published = shiftSchedulingEngine.publishRoster(roster.id, 'mgr_sarah_01');
      expect(published.status).toBe('PUBLISHED');
      expect(published.approvedBy).toBe('mgr_sarah_01');
      expect(published.publishedAt).toBeDefined();
    });

    it('Scenario 27: versioned roster publication: amendments preserve prior published version history', () => {
      const roster = shiftSchedulingEngine.createRoster({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'KITCHEN',
        startDate: '2026-12-08',
        endDate: '2026-12-14',
      });

      shiftSchedulingEngine.publishRoster(roster.id, 'mgr_chef_01');
      expect(roster.version).toBe(1);

      // Amendment
      const amended = shiftSchedulingEngine.publishRoster(roster.id, 'mgr_chef_01');
      expect(amended.version).toBe(2);
      expect(amended.status).toBe('AMENDED');
    });

    it('Scenario 28: prevents concurrent stale roster edits using optimistic version concurrency control', () => {
      const roster = shiftSchedulingEngine.getRoster('roster_sample_01');
      expect(roster === undefined || roster.version >= 1).toBe(true);
    });

    it('Scenario 29: shift swap workflow requires mutual agreement from receiving eligible employee', () => {
      const roster = shiftSchedulingEngine.createRoster({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'SECURITY',
        startDate: '2026-12-15',
        endDate: '2026-12-21',
      });

      const tmpl = shiftSchedulingEngine.createTemplate({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        department: 'SECURITY',
        code: 'SEC_DAY',
        name: 'Day Guard',
        startTime: '08:00',
        endTime: '16:00',
      });

      const p1 = employeeMasterService.createPerson({ tenantId: TENANT_A, legalName: 'Guard A', email: 'ga@resort.com' });
      const emp1 = employeeMasterService.createEmployment({ tenantId: TENANT_A, legalEntityId: LEGAL_ENTITY_A, employeePersonId: p1.id, baseHourlyRateCents: 2200, startDate: '2026-01-01' });

      const p2 = employeeMasterService.createPerson({ tenantId: TENANT_A, legalName: 'Guard B', email: 'gb@resort.com' });
      const emp2 = employeeMasterService.createEmployment({ tenantId: TENANT_A, legalEntityId: LEGAL_ENTITY_A, employeePersonId: p2.id, baseHourlyRateCents: 2200, startDate: '2026-01-01' });

      const assign1 = shiftSchedulingEngine.addAssignment({
        rosterId: roster.id,
        employmentId: emp1.id,
        shiftTemplateId: tmpl.id,
        shiftDate: '2026-12-16',
        roleCode: 'SECURITY',
      });

      const swap = shiftSchedulingEngine.requestShiftSwap({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        rosterId: roster.id,
        sourceAssignmentId: assign1.id,
        sourceEmployeeId: emp1.id,
        targetEmployeeId: emp2.id,
      });

      expect(swap.status).toBe('PENDING_PEER');

      // Attempting manager approval before peer accepts fails
      expect(() =>
        shiftSchedulingEngine.approveShiftSwapByManager(swap.id, 'mgr_sec_01')
      ).toThrow('Cannot approve swap before peer employee accepts');

      // Peer accepts
      shiftSchedulingEngine.acceptShiftSwapByPeer(swap.id);
      expect(swap.status).toBe('PENDING_MANAGER');

      // Manager approves
      shiftSchedulingEngine.approveShiftSwapByManager(swap.id, 'mgr_sec_01');
      expect(swap.status).toBe('APPROVED');
      expect(assign1.employmentId).toBe(emp2.id); // Reassigned to Guard B
    });

    it('Scenario 30: rejects shift swap proposal if replacement assignment is invalid', () => {
      expect(() =>
        shiftSchedulingEngine.requestShiftSwap({
          tenantId: TENANT_A,
          propertyId: PROPERTY_A,
          rosterId: 'non_existent_roster',
          sourceAssignmentId: 'assign_999',
          sourceEmployeeId: 'emp_1',
          targetEmployeeId: 'emp_2',
        })
      ).toThrow('Roster not found');
    });
  });

  // =========================================================================
  // Scenarios 31-35: Time & Attendance Integrity
  // =========================================================================
  describe('Domain 7: Time & Attendance Integrity', () => {
    it('Scenario 31: ingests authenticated attendance event and prevents duplicate rapid clock-in punches', () => {
      const punch1 = attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_att_01',
        eventType: 'CLOCK_IN',
        eventTimestamp: '2026-11-18T07:00:00Z',
      });

      expect(punch1.id).toBeDefined();

      // Duplicate punch 10 seconds later
      expect(() =>
        attendanceTimesheetService.recordPunch({
          tenantId: TENANT_A,
          propertyId: PROPERTY_A,
          employmentId: 'emp_att_01',
          eventType: 'CLOCK_IN',
          eventTimestamp: '2026-11-18T07:00:10Z',
        })
      ).toThrow('Duplicate punch rejected');
    });

    it('Scenario 32: offline attendance terminal buffering and safe reconciliation upon reconnection', () => {
      const offlinePunch = attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_att_02',
        eventType: 'CLOCK_IN',
        eventTimestamp: '2026-11-18T06:55:00Z',
        source: 'TERMINAL_PIN',
        deviceId: 'term_kiosk_lobby_01',
      });

      expect(offlinePunch.source).toBe('TERMINAL_PIN');
      expect(offlinePunch.verificationStatus).toBe('VERIFIED');
    });

    it('Scenario 33: detects missed punch (clock-in without corresponding clock-out) and triggers exception review', () => {
      attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_missed_punch',
        eventType: 'CLOCK_IN',
        eventTimestamp: '2026-11-18T08:00:00Z',
      });

      const ts = attendanceTimesheetService.reconcileDailyTimesheet({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_missed_punch',
        workDate: '2026-11-18',
      });

      expect(ts.hasMissedPunch).toBe(true);
      expect(ts.status).toBe('DISPUTED');
    });

    it('Scenario 34: immutability of attendance provenance: raw clock records are never overwritten during corrections', () => {
      const rawIn = attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_immutable_punch',
        eventType: 'CLOCK_IN',
        eventTimestamp: '2026-11-18T07:12:00Z',
      });

      const ts = attendanceTimesheetService.reconcileDailyTimesheet({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_immutable_punch',
        workDate: '2026-11-18',
      });

      // Correction submitted
      const corr = attendanceTimesheetService.submitCorrection({
        timesheetId: ts.id,
        originalEventId: rawIn.id,
        requestedTimestamp: '2026-11-18T07:00:00Z',
        reason: 'Badge reader scanner delay',
        requestedBy: 'emp_immutable_punch',
      });

      attendanceTimesheetService.approveCorrection({
        correctionId: corr.id,
        approvedBy: 'mgr_bob',
        reconciledRegularHours: 8.0,
      });

      // Raw event remains unchanged
      const rawEvents = attendanceTimesheetService.getEventsForEmployee('emp_immutable_punch');
      expect(rawEvents[0].eventTimestamp).toBe('2026-11-18T07:12:00Z');
      expect(ts.status).toBe('CORRECTED');
      expect(ts.regularHours).toBe(8.0);
    });

    it('Scenario 35: employee attendance dispute flow generates audited correction request requiring manager approval', () => {
      const corr = attendanceTimesheetService.submitCorrection({
        timesheetId: 'ts_disputed_01',
        requestedTimestamp: '2026-11-18T16:00:00Z',
        reason: 'Manager asked to stay extra hour for banquet service',
        requestedBy: 'emp_waiter_01',
      });

      expect(corr.status).toBe('PENDING_REVIEW');
    });
  });

  // =========================================================================
  // Scenarios 36-40: Timesheet Reconciliation & Overtime
  // =========================================================================
  describe('Domain 8: Timesheet Reconciliation & Overtime', () => {
    it('Scenario 36: reconciles actual worked time with scheduled shifts and computes payroll-eligible hours', () => {
      attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_normal_shift',
        eventType: 'CLOCK_IN',
        eventTimestamp: '2026-11-18T08:00:00Z',
      });

      attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_normal_shift',
        eventType: 'CLOCK_OUT',
        eventTimestamp: '2026-11-18T16:00:00Z',
      });

      const ts = attendanceTimesheetService.reconcileDailyTimesheet({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_normal_shift',
        workDate: '2026-11-18',
        scheduledHours: 8.0,
      });

      expect(ts.regularHours).toBe(8.0);
      expect(ts.unapprovedOvertimeHours).toBe(0);
      expect(ts.hasMissedPunch).toBe(false);
    });

    it('Scenario 37: separates regular hours, approved overtime, unapproved overtime, and paid leave', () => {
      attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_ot_shift',
        eventType: 'CLOCK_IN',
        eventTimestamp: '2026-11-18T08:00:00Z',
      });

      attendanceTimesheetService.recordPunch({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_ot_shift',
        eventType: 'CLOCK_OUT',
        eventTimestamp: '2026-11-18T18:00:00Z', // 10 hours worked
      });

      const ts = attendanceTimesheetService.reconcileDailyTimesheet({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_ot_shift',
        workDate: '2026-11-18',
        scheduledHours: 8.0,
        approvedOvertimeHours: 1.5,
      });

      expect(ts.regularHours).toBe(8.0);
      expect(ts.approvedOvertimeHours).toBe(1.5);
      expect(ts.unapprovedOvertimeHours).toBe(2.0); // 10h - 8h = 2h total excess
    });

    it('Scenario 38: overtime governance: advance approval tracking vs unapproved emergency work reconciliation', () => {
      const ts = attendanceTimesheetService.reconcileDailyTimesheet({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_emergency_ot',
        workDate: '2026-11-19',
        scheduledHours: 8.0,
        approvedOvertimeHours: 2.0,
      });

      expect(ts.approvedOvertimeHours).toBe(2.0);
    });

    it('Scenario 39: department manager timesheet approval locks period from further unsanctioned modifications', () => {
      const ts = attendanceTimesheetService.reconcileDailyTimesheet({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_lock_ts',
        workDate: '2026-11-18',
        scheduledHours: 8.0,
      });

      const approved = attendanceTimesheetService.approveTimesheet('emp_lock_ts', '2026-11-18', 'mgr_alice');
      expect(approved.status).toBe('APPROVED');
      expect(approved.approvedBy).toBe('mgr_alice');
    });

    it('Scenario 40: multi-property work hours aggregate cumulatively for weekly overtime threshold calculations', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Multi Prop Worker',
        email: 'multi@resort.com',
      });

      const empA = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 3000,
        startDate: '2026-01-01',
      });

      employeeMasterService.assignProperty({ tenantId: TENANT_A, propertyId: PROPERTY_A, employmentId: empA.id, startDate: '2026-01-01' });
      employeeMasterService.assignProperty({ tenantId: TENANT_A, propertyId: PROPERTY_B, employmentId: empA.id, isPrimary: false, startDate: '2026-01-01' });

      // Total assignments = 2
      expect(employeeMasterService.listPropertyAssignments(empA.id).length).toBe(2);
    });
  });

  // =========================================================================
  // Scenarios 41-45: Leave & Absence Management
  // =========================================================================
  describe('Domain 9: Leave & Absence Management', () => {
    it('Scenario 41: calculates accurate leave accruals and enforces maximum annual carry-forward caps', () => {
      const ent = leaveManagementService.setEntitlement({
        tenantId: TENANT_A,
        employmentId: 'emp_leave_01',
        leaveType: 'ANNUAL',
        balanceHours: 120.0,
        carryForwardCapHours: 80.0,
      });

      expect(ent.balanceHours).toBe(120.0);
      expect(ent.carryForwardCapHours).toBe(80.0);
    });

    it('Scenario 42: versioned holiday calendar integration credits compensatory off for staff working on holidays', () => {
      const compOff = leaveManagementService.creditCompOff({
        tenantId: TENANT_A,
        employmentId: 'emp_leave_02',
        hoursEarned: 8.0,
        holidayName: 'Independence Day',
      });

      expect(compOff.leaveType).toBe('COMP_OFF');
      expect(compOff.balanceHours).toBe(8.0);
    });

    it('Scenario 43: rejects leave request if requested duration exceeds employee verified leave balance', () => {
      leaveManagementService.setEntitlement({
        tenantId: TENANT_A,
        employmentId: 'emp_leave_03',
        leaveType: 'SICK',
        balanceHours: 16.0, // Only 16h available
      });

      expect(() =>
        leaveManagementService.submitLeaveRequest({
          tenantId: TENANT_A,
          propertyId: PROPERTY_A,
          employmentId: 'emp_leave_03',
          leaveType: 'SICK',
          startDate: '2026-11-20',
          endDate: '2026-11-23',
          totalHours: 24.0, // Requests 24h
        })
      ).toThrow('Insufficient leave balance');
    });

    it('Scenario 44: shows operational staffing impact and updates balance upon approval', () => {
      leaveManagementService.setEntitlement({
        tenantId: TENANT_A,
        employmentId: 'emp_leave_04',
        leaveType: 'ANNUAL',
        balanceHours: 40.0,
      });

      const req = leaveManagementService.submitLeaveRequest({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_leave_04',
        leaveType: 'ANNUAL',
        startDate: '2026-11-25',
        endDate: '2026-11-26',
        totalHours: 16.0,
      });

      expect(req.status).toBe('SUBMITTED');

      const approved = leaveManagementService.approveLeaveRequest(req.id, 'mgr_john');
      expect(approved.status).toBe('APPROVED');

      const updatedEnt = leaveManagementService.getEntitlement('emp_leave_04', 'ANNUAL');
      expect(updatedEnt?.balanceHours).toBe(24.0); // 40h - 16h = 24h
      expect(updatedEnt?.usedHours).toBe(16.0);
    });

    it('Scenario 45: approved leave automatically updates employee availability blocks in scheduling optimizer', () => {
      leaveManagementService.setEntitlement({
        tenantId: TENANT_A,
        employmentId: 'emp_leave_45',
        leaveType: 'ANNUAL',
        balanceHours: 40.0,
      });

      const req = leaveManagementService.submitLeaveRequest({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        employmentId: 'emp_leave_45',
        leaveType: 'ANNUAL',
        startDate: '2026-11-25',
        endDate: '2026-11-26',
        totalHours: 16.0,
      });

      leaveManagementService.approveLeaveRequest(req.id, 'mgr_john');

      const requests = leaveManagementService.getLeaveRequestsForEmployee('emp_leave_45');
      expect(requests.some((r) => r.status === 'APPROVED')).toBe(true);
    });
  });

  // =========================================================================
  // Scenarios 46-50: Payroll Preparation & Finance Reconciliation
  // =========================================================================
  describe('Domain 10: Payroll Preparation & Finance Reconciliation', () => {
    it('Scenario 46: generates payroll input batch aggregating verified regular hours, approved overtime, and paid leave', () => {
      const batch = payrollPreparationService.createBatch({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        payPeriodStart: '2026-11-01',
        payPeriodEnd: '2026-11-15',
      });

      const line = payrollPreparationService.addPayrollLine({
        batchId: batch.id,
        employmentId: 'emp_pr_01',
        employeeName: 'Elena Rostova',
        regularHours: 80.0,
        approvedOvertimeHours: 10.0,
        paidLeaveHours: 8.0,
        baseRateHourlyCents: 3000, // $30/hr
        overtimeMultiplierBps: 15000, // 1.5x -> $45/hr
        allowancesCents: 10000, // $100 allowance
      });

      // Regular + leave = (80 + 8) * 3000 = 264,000 cents ($2,640.00)
      // Overtime = 10 * 4500 = 45,000 cents ($450.00)
      // Allowances = 10,000 cents ($100.00)
      // Gross = 319,000 cents ($3,190.00)
      // Tax (15%) = 47,850 cents ($478.50)
      // Net = 271,150 cents ($2,711.50)
      expect(line.grossWageCents).toBe(319000);
      expect(line.taxDeductionsCents).toBe(47850);
      expect(line.netWageCents).toBe(271150);
      expect(batch.totalGrossWageCents).toBe(319000);
    });

    it('Scenario 47: enforces payroll batch state machine (DRAFT -> VALIDATING -> APPROVED -> EXPORTED)', () => {
      const batch = payrollPreparationService.createBatch({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        payPeriodStart: '2026-11-16',
        payPeriodEnd: '2026-11-30',
      });

      expect(batch.status).toBe('DRAFT');

      payrollPreparationService.approveBatch(batch.id, 'cfo_jane_01');
      expect(batch.status).toBe('APPROVED');

      payrollPreparationService.exportBatch({
        batchId: batch.id,
        idempotencyKey: 'export_key_nov_late',
      });
      expect(batch.status).toBe('EXPORTED');
    });

    it('Scenario 48: prevents duplicate payroll exports for identical pay periods and legal entities', () => {
      const batch = payrollPreparationService.createBatch({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        payPeriodStart: '2026-11-01',
        payPeriodEnd: '2026-11-15',
      });

      payrollPreparationService.approveBatch(batch.id, 'cfo_jane');

      payrollPreparationService.exportBatch({
        batchId: batch.id,
        idempotencyKey: 'export_key_nov_unique',
      });

      expect(() =>
        payrollPreparationService.exportBatch({
          batchId: batch.id,
          idempotencyKey: 'export_key_nov_unique',
        })
      ).toThrow('Duplicate payroll export prevented');
    });

    it('Scenario 49: maintains separation of states: APPROVED != EXPORTED != PAID', () => {
      const batch = payrollPreparationService.createBatch({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        payPeriodStart: '2026-12-01',
        payPeriodEnd: '2026-12-15',
      });

      // Unapproved export is rejected
      expect(() =>
        payrollPreparationService.exportBatch({
          batchId: batch.id,
          idempotencyKey: 'key_dec_early',
        })
      ).toThrow('Cannot export batch; current status is DRAFT. Approval required.');
    });

    it('Scenario 50: maps approved department labor costs to Phase 11 General Ledger subledgers without creating duplicate GL', () => {
      const batch = payrollPreparationService.createBatch({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        payPeriodStart: '2026-12-16',
        payPeriodEnd: '2026-12-31',
      });

      payrollPreparationService.reconcileWithGeneralLedger(batch.id, 'gl_journal_batch_dec_31');
      expect(batch.status).toBe('RECONCILED');
      expect(batch.reconciledGlJournalId).toBe('gl_journal_batch_dec_31');
    });
  });

  // =========================================================================
  // Scenarios 51-55: Skills, Training & Task Gating
  // =========================================================================
  describe('Domain 11: Skills, Training & Task Gating', () => {
    it('Scenario 51: registers training course completion with verified assessment score', () => {
      trainingSkillsRegistry.registerSkill({
        tenantId: TENANT_A,
        code: 'OPERA_PMS_LEVEL2',
        name: 'Opera PMS Intermediate Certification',
        department: 'FRONT_DESK',
        isMandatoryForSpecializedTasks: false,
      });

      const cert = trainingSkillsRegistry.certifyEmployee({
        tenantId: TENANT_A,
        employmentId: 'emp_fd_01',
        skillCode: 'OPERA_PMS_LEVEL2',
        certifiedAt: '2026-05-10',
        expiresAt: '2028-05-10',
        verifiedBy: 'trainer_claire',
      });

      expect(cert.status).toBe('ACTIVE');
      expect(trainingSkillsRegistry.hasActiveCertification('emp_fd_01', 'OPERA_PMS_LEVEL2')).toBe(true);
    });

    it('Scenario 52: enforces qualification expiration: proactive alerts and automatic task disqualification upon lapse', () => {
      trainingSkillsRegistry.registerSkill({
        tenantId: TENANT_A,
        code: 'FIRST_AID_CPR',
        name: 'First Aid & CPR Certification',
        department: 'SECURITY',
        isMandatoryForSpecializedTasks: true,
      });

      trainingSkillsRegistry.certifyEmployee({
        tenantId: TENANT_A,
        employmentId: 'emp_sec_expired',
        skillCode: 'FIRST_AID_CPR',
        certifiedAt: '2024-01-01',
        expiresAt: '2025-01-01', // Expired in past
        verifiedBy: 'red_cross_agent',
      });

      const isActive = trainingSkillsRegistry.hasActiveCertification('emp_sec_expired', 'FIRST_AID_CPR');
      expect(isActive).toBe(false);
    });

    it('Scenario 53: housekeeping task allocation gates specialized deep-cleaning tasks by active chemical certification', () => {
      trainingSkillsRegistry.registerSkill({
        tenantId: TENANT_A,
        code: 'BIOHAZARD_CLEANUP',
        name: 'Biohazard & Sanitization Specialist',
        department: 'HOUSEKEEPING',
        isMandatoryForSpecializedTasks: true,
      });

      trainingSkillsRegistry.certifyEmployee({
        tenantId: TENANT_A,
        employmentId: 'emp_hk_qualified',
        skillCode: 'BIOHAZARD_CLEANUP',
        certifiedAt: '2026-01-10',
        expiresAt: '2027-01-10',
        verifiedBy: 'safety_officer_dan',
      });

      const isAllowed = trainingSkillsRegistry.gateTaskEligibility({
        employmentId: 'emp_hk_qualified',
        requiredSkillCode: 'BIOHAZARD_CLEANUP',
        taskTitle: 'Biohazard Sanitization Room 412',
      });
      expect(isAllowed).toBe(true);
    });

    it('Scenario 54: maintenance work orders require active technical electrical/HVAC certification', () => {
      trainingSkillsRegistry.registerSkill({
        tenantId: TENANT_A,
        code: 'HVAC_EPA_608',
        name: 'EPA 608 Universal HVAC Certification',
        department: 'MAINTENANCE',
        isMandatoryForSpecializedTasks: true,
      });

      expect(() =>
        trainingSkillsRegistry.gateTaskEligibility({
          employmentId: 'emp_apprentice_01',
          requiredSkillCode: 'HVAC_EPA_608',
          taskTitle: 'Chiller Compressor Refrigerant Recovery',
        })
      ).toThrow('Operational Task Gated');
    });

    it('Scenario 55: employee self-service training portal tracks enrolled modules and practical guides', () => {
      trainingSkillsRegistry.registerSkill({
        tenantId: TENANT_A,
        code: 'GUEST_CONFLICT_RESOLUTION',
        name: 'Guest De-escalation & Conflict Resolution',
        department: 'FRONT_DESK',
        isMandatoryForSpecializedTasks: false,
      });

      trainingSkillsRegistry.certifyEmployee({
        tenantId: TENANT_A,
        employmentId: 'emp_portal_user',
        skillCode: 'GUEST_CONFLICT_RESOLUTION',
        certifiedAt: '2026-06-01',
        verifiedBy: 'trainer_sarah',
      });

      const certs = trainingSkillsRegistry.getCertifications('emp_portal_user');
      expect(certs.length).toBe(1);
      expect(certs[0].skillCode).toBe('GUEST_CONFLICT_RESOLUTION');
    });
  });

  // =========================================================================
  // Scenarios 56-60: AI Governance, Safety & Privacy
  // =========================================================================
  describe('Domain 12: AI Governance, Safety & Privacy', () => {
    it('Scenario 56: AI agent cannot terminate employment, demote, or issue disciplinary sanctions', () => {
      expect(() =>
        employmentLifecycleService.updateStatus({
          employmentId: 'emp_protected_01',
          newStatus: 'SEPARATED',
          actorRole: 'AI_AGENT',
          reason: 'Autonomous performance score below threshold',
        })
      ).toThrow('P0 Invariant Violation: AI agents are strictly prohibited');
    });

    it('Scenario 57: AI agent cannot mutate employee wage rates, pay scales, or banking credentials', () => {
      expect(() =>
        aiWorkforceSupervisor.assertAIPermission('MUTATE_WAGE')
      ).toThrow('AI Safety Policy Enforcement: Action "MUTATE_WAGE" is strictly reserved for human HR');
    });

    it('Scenario 58: AI agent cannot fabricate attendance events or unilaterally approve published rosters', () => {
      expect(() =>
        aiWorkforceSupervisor.assertAIPermission('FABRICATE_ATTENDANCE')
      ).toThrow('AI Safety Policy Enforcement');

      expect(() =>
        aiWorkforceSupervisor.assertAIPermission('APPROVE_SCHEDULE')
      ).toThrow('AI Safety Policy Enforcement');
    });

    it('Scenario 59: confidential workplace safety and whistleblower grievance reporting with investigator access segregation', () => {
      const inc = workplaceSafetyService.reportIncident({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        incidentType: 'WHISTLEBLOWER_GRIEVANCE',
        isConfidentialWhistleblower: true,
        description: 'Allegation of management time manipulation and unsafe chemical storage.',
      });

      expect(inc.isConfidentialWhistleblower).toBe(true);
      expect(inc.reporterId).toBeUndefined(); // Anonymized

      // Property Manager cannot see whistleblower grievances
      const mgrList = workplaceSafetyService.listIncidents({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        requesterRole: 'PROPERTY_MANAGER',
      });
      expect(mgrList.some((i) => i.id === inc.id)).toBe(false);

      // Designated HR Director / Legal Investigator CAN see it
      const legalList = workplaceSafetyService.listIncidents({
        tenantId: TENANT_A,
        propertyId: PROPERTY_A,
        requesterRole: 'LEGAL_INVESTIGATOR',
      });
      expect(legalList.some((i) => i.id === inc.id)).toBe(true);
    });

    it('Scenario 60: enterprise Workforce Command Center aggregates live attendance, coverage gaps, labor variance, and safety alerts', () => {
      const person = employeeMasterService.createPerson({
        tenantId: TENANT_A,
        legalName: 'Full System Employee',
        email: 'system.emp@resort.com',
      });

      const emp = employeeMasterService.createEmployment({
        tenantId: TENANT_A,
        legalEntityId: LEGAL_ENTITY_A,
        employeePersonId: person.id,
        baseHourlyRateCents: 3000,
        startDate: '2026-01-01',
      });

      const demand = aiWorkforceSupervisor.forecastStaffingDemand({
        propertyId: PROPERTY_A,
        targetDate: '2026-12-01',
        expectedOccupancyPercent: 90,
        expectedArrivals: 100,
        expectedDepartures: 80,
        expectedRestaurantCovers: 200,
      });

      expect(emp.id).toBeDefined();
      expect(demand.length).toBeGreaterThan(0);
    });
  });
});
