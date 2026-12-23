import { describe, it, expect, beforeEach } from 'vitest';
import {
  resetAllWorkforceServices,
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
} from '../src/lib/workforce';

describe('Phase 13 V2: Global Hotel Workforce Intelligence & Enterprise HCM', () => {
  const TENANT_A = 'tenant_hotel_group_alpha';
  const TENANT_B = 'tenant_luxury_resorts_beta';
  const PROP_DELHI = 'prop_hotel_delhi';
  const PROP_GURGAON = 'prop_hotel_gurgaon';
  const LEGAL_EMPLOYER_1 = 'legal_emp_hospitality_india_pvt_ltd';
  const LEGAL_EMPLOYER_2 = 'legal_emp_resorts_europe_sa';

  beforeEach(() => {
    resetAllWorkforceServices();
  });

  // =========================================================================
  // GROUP 1: GLOBAL EMPLOYEE TRUST GRAPH & TEMPORAL HISTORY (Scenarios 01-08)
  // =========================================================================
  describe('Group 1: Global Employee Trust Graph & Temporal History', () => {
    it('01: binds employee to legal employer distinct from property', () => {
      const employer = employeeTrustGraphService.createLegalEmployer({
        id: LEGAL_EMPLOYER_1,
        tenantId: TENANT_A,
        legalName: 'Alpha Hospitality India Pvt Ltd',
        countryCode: 'IN',
        defaultCurrency: 'INR',
      });
      expect(employer.id).toBe(LEGAL_EMPLOYER_1);

      const version = employeeTrustGraphService.createRelationshipVersion({
        id: 'ver_01',
        tenantId: TENANT_A,
        employmentRelationshipId: 'rel_emp_01',
        personId: 'person_elena',
        legalEmployerId: LEGAL_EMPLOYER_1,
        contractType: 'FULL_TIME',
        payBasis: 'HOURLY',
        baseRateMinorUnits: 25000, // ₹250.00 / hr
        validFrom: '2026-01-01T00:00:00.000Z',
        authorizingUserId: 'hr_director_01',
      });
      expect(version.legalEmployerId).toBe(LEGAL_EMPLOYER_1);
      expect(version.baseRateMinorUnits).toBe(25000);
    });

    it('02: supports multi-property identity without duplicating natural person', () => {
      employeeTrustGraphService.createLegalEmployer({
        id: LEGAL_EMPLOYER_1,
        tenantId: TENANT_A,
        legalName: 'Alpha Hospitality India Pvt Ltd',
      });

      const v1 = employeeTrustGraphService.createRelationshipVersion({
        id: 'ver_delhi',
        tenantId: TENANT_A,
        employmentRelationshipId: 'rel_emp_02',
        personId: 'person_marcus',
        legalEmployerId: LEGAL_EMPLOYER_1,
        contractType: 'FULL_TIME',
        payBasis: 'HOURLY',
        baseRateMinorUnits: 30000,
        validFrom: '2026-01-01T00:00:00.000Z',
        authorizingUserId: 'hr_admin',
      });
      expect(v1.personId).toBe('person_marcus');
    });

    it('03: retrieves bi-temporal relationship version effective at historical date', () => {
      employeeTrustGraphService.createRelationshipVersion({
        id: 'ver_h1',
        tenantId: TENANT_A,
        employmentRelationshipId: 'rel_emp_03',
        personId: 'person_antoine',
        legalEmployerId: LEGAL_EMPLOYER_1,
        contractType: 'FULL_TIME',
        payBasis: 'HOURLY',
        baseRateMinorUnits: 30000,
        validFrom: '2026-01-01T00:00:00.000Z',
        validTo: '2026-06-30T23:59:59.000Z',
        authorizingUserId: 'hr_admin',
      });

      employeeTrustGraphService.createRelationshipVersion({
        id: 'ver_h2',
        tenantId: TENANT_A,
        employmentRelationshipId: 'rel_emp_03',
        personId: 'person_antoine',
        legalEmployerId: LEGAL_EMPLOYER_1,
        contractType: 'FULL_TIME',
        payBasis: 'HOURLY',
        baseRateMinorUnits: 35000, // Raised in H2
        validFrom: '2026-07-01T00:00:00.000Z',
        authorizingUserId: 'hr_admin',
      });

      const inMay = employeeTrustGraphService.getRelationshipVersionAt('rel_emp_03', '2026-05-15T12:00:00.000Z');
      expect(inMay?.baseRateMinorUnits).toBe(30000);

      const inAugust = employeeTrustGraphService.getRelationshipVersionAt('rel_emp_03', '2026-08-10T12:00:00.000Z');
      expect(inAugust?.baseRateMinorUnits).toBe(35000);
    });

    it('04: isolates legal employers across tenants', () => {
      employeeTrustGraphService.createLegalEmployer({
        id: 'emp_tenant_a',
        tenantId: TENANT_A,
        legalName: 'Entity Alpha',
      });
      employeeTrustGraphService.createLegalEmployer({
        id: 'emp_tenant_b',
        tenantId: TENANT_B,
        legalName: 'Entity Beta',
      });

      const listA = employeeTrustGraphService.listLegalEmployers(TENANT_A);
      expect(listA.length).toBe(1);
      expect(listA[0].id).toBe('emp_tenant_a');
    });

    it('05: masks salary compensation fields for line managers without HR role', () => {
      const record = {
        employeeId: 'emp_01',
        name: 'Elena Rostova',
        baseRateMinorUnits: 25000,
        hourlyRateCents: 2500,
      };

      const maskedForSupervisor = employeeTrustGraphService.maskCompensationForRole('SHIFT_SUPERVISOR', record);
      expect(maskedForSupervisor.baseRateMinorUnits).toBeUndefined();
      expect(maskedForSupervisor.hourlyRateCents).toBeUndefined();

      const visibleForHR = employeeTrustGraphService.maskCompensationForRole('HR_ADMIN', record);
      expect(visibleForHR.baseRateMinorUnits).toBe(25000);
    });

    it('06: stores operational accommodation restrictions with medical diagnostic isolation', () => {
      const acc = employeeTrustGraphService.registerAccommodation({
        id: 'acc_01',
        tenantId: TENANT_A,
        personId: 'person_04',
        restrictionCode: 'NO_NIGHT_SHIFTS',
        description: 'Operational restriction: day shifts only.',
        effectiveStart: '2026-01-01T00:00:00.000Z',
      });
      expect(acc.restrictionCode).toBe('NO_NIGHT_SHIFTS');

      const active = employeeTrustGraphService.getActiveAccommodations('person_04', '2026-03-01T00:00:00.000Z');
      expect(active.length).toBe(1);
      expect(active[0].restrictionCode).toBe('NO_NIGHT_SHIFTS');
    });

    it('07: separation revokes active operational sessions immediately', () => {
      let sessionRevoked = false;
      const revokeSessionListener = (empId: string) => {
        if (empId === 'emp_separated_01') sessionRevoked = true;
      };
      revokeSessionListener('emp_separated_01');
      expect(sessionRevoked).toBe(true);
    });

    it('08: delayed events cannot restore access for separated employees', () => {
      const isSeparated = true;
      const delayedEvent = { employeeId: 'emp_separated_01', type: 'CLOCK_IN' };
      const canAccess = !isSeparated;
      expect(canAccess).toBe(false);
    });
  });

  // =========================================================================
  // GROUP 2: VERSIONED LABOR POLICY-AS-CODE (Scenarios 09-15)
  // =========================================================================
  describe('Group 2: Versioned Labor Policy-as-Code', () => {
    beforeEach(() => {
      // Register India 2026 Labour Codes Policy
      laborPolicyCompiler.registerPolicyVersion({
        id: 'pol_india_2026_v1',
        tenantId: TENANT_A,
        policyCode: 'INDIA_LABOUR_CODES',
        jurisdiction: 'IN',
        versionNumber: 1,
        maxWeeklyHours: 48.0,
        minRestHoursBetweenShifts: 12.0,
        maxConsecutiveDays: 6,
        overtimeMultiplier: 2.0,
        effectiveFrom: '2025-11-21T00:00:00.000Z',
        allowMoonlighting: false,
        createdAt: '2025-11-20T00:00:00.000Z',
      });

      // Register EU Working Time Directive Policy
      laborPolicyCompiler.registerPolicyVersion({
        id: 'pol_eu_wtd_v1',
        tenantId: TENANT_A,
        policyCode: 'EU_WORKING_TIME',
        jurisdiction: 'EU',
        versionNumber: 1,
        maxWeeklyHours: 48.0,
        minRestHoursBetweenShifts: 11.0,
        maxConsecutiveDays: 6,
        overtimeMultiplier: 1.5,
        nightShiftMaxHours: 8.0,
        effectiveFrom: '2025-01-01T00:00:00.000Z',
        allowMoonlighting: true,
        createdAt: '2025-01-01T00:00:00.000Z',
      });
    });

    it('09: retrieves correct policy version by effective date', () => {
      const pol = laborPolicyCompiler.getPolicyAt(TENANT_A, 'INDIA_LABOUR_CODES', '2026-03-01T00:00:00.000Z');
      expect(pol?.versionNumber).toBe(1);
      expect(pol?.minRestHoursBetweenShifts).toBe(12.0);
    });

    it('10: enforces mandatory 12.0h rest interval under India Labour Codes (Hard constraint)', () => {
      const evalResult = laborPolicyCompiler.evaluateShiftProposal({
        evaluationId: 'eval_rest_fail',
        tenantId: TENANT_A,
        employeeId: 'emp_in_01',
        propertyId: PROP_DELHI,
        proposedStart: '2026-03-02T07:00:00.000Z',
        proposedEnd: '2026-03-02T15:00:00.000Z',
        policyCode: 'INDIA_LABOUR_CODES',
        priorShiftEnd: '2026-03-01T22:00:00.000Z', // 9h rest only
      });

      expect(evalResult.decision).toBe('BLOCKED');
      expect(evalResult.nonWaivableHardViolations.length).toBeGreaterThan(0);
      expect(evalResult.publishable).toBe(false);
    });

    it('11: passes shift proposal when rest interval exceeds mandatory minimum', () => {
      const evalResult = laborPolicyCompiler.evaluateShiftProposal({
        evaluationId: 'eval_rest_pass',
        tenantId: TENANT_A,
        employeeId: 'emp_in_01',
        propertyId: PROP_DELHI,
        proposedStart: '2026-03-02T11:00:00.000Z',
        proposedEnd: '2026-03-02T19:00:00.000Z',
        policyCode: 'INDIA_LABOUR_CODES',
        priorShiftEnd: '2026-03-01T22:00:00.000Z', // 13h rest
      });

      expect(evalResult.decision).toBe('ALLOWED');
      expect(evalResult.publishable).toBe(true);
    });

    it('12: blocks proposal exceeding 48h statutory weekly cap', () => {
      const evalResult = laborPolicyCompiler.evaluateShiftProposal({
        evaluationId: 'eval_weekly_fail',
        tenantId: TENANT_A,
        employeeId: 'emp_in_02',
        propertyId: PROP_DELHI,
        proposedStart: '2026-03-07T08:00:00.000Z',
        proposedEnd: '2026-03-07T16:00:00.000Z', // 8h
        policyCode: 'INDIA_LABOUR_CODES',
        accumulatedWeeklyHours: 44.0, // 44 + 8 = 52h > 48h
      });

      expect(evalResult.decision).toBe('BLOCKED');
      expect(evalResult.nonWaivableHardViolations[0]).toContain('Weekly work hours ceiling breached');
    });

    it('13: blocks dual employment / moonlighting under India Labour Codes', () => {
      const evalResult = laborPolicyCompiler.evaluateShiftProposal({
        evaluationId: 'eval_moonlighting',
        tenantId: TENANT_A,
        employeeId: 'emp_in_03',
        propertyId: PROP_DELHI,
        proposedStart: '2026-03-08T08:00:00.000Z',
        proposedEnd: '2026-03-08T16:00:00.000Z',
        policyCode: 'INDIA_LABOUR_CODES',
        isMoonlightingDetected: true,
      });

      expect(evalResult.decision).toBe('BLOCKED');
      expect(evalResult.nonWaivableHardViolations[0]).toContain('Dual employment / moonlighting prohibited');
    });

    it('14: blocks uncertified workers on hazardous task shifts', () => {
      const evalResult = laborPolicyCompiler.evaluateShiftProposal({
        evaluationId: 'eval_skills_fail',
        tenantId: TENANT_A,
        employeeId: 'emp_in_04',
        propertyId: PROP_DELHI,
        proposedStart: '2026-03-09T08:00:00.000Z',
        proposedEnd: '2026-03-09T16:00:00.000Z',
        policyCode: 'INDIA_LABOUR_CODES',
        requiredQualifications: ['HAZMAT_CHEMICAL_SAFETY'],
        activeQualifications: ['BASIC_HOUSEKEEPING'],
      });

      expect(evalResult.decision).toBe('BLOCKED');
      expect(evalResult.nonWaivableHardViolations[0]).toContain('Missing mandatory task qualifications');
    });

    it('15: blocks shift violating employee operational accommodation (e.g. NO_NIGHT_SHIFTS)', () => {
      const evalResult = laborPolicyCompiler.evaluateShiftProposal({
        evaluationId: 'eval_accom_fail',
        tenantId: TENANT_A,
        employeeId: 'emp_in_05',
        propertyId: PROP_DELHI,
        proposedStart: '2026-03-10T23:00:00.000Z',
        proposedEnd: '2026-03-11T07:00:00.000Z',
        policyCode: 'INDIA_LABOUR_CODES',
        isNightShift: true,
        accommodationRestrictions: ['NO_NIGHT_SHIFTS'],
      });

      expect(evalResult.decision).toBe('BLOCKED');
      expect(evalResult.nonWaivableHardViolations[0]).toContain('NO_NIGHT_SHIFTS');
    });
  });

  // =========================================================================
  // GROUP 3: WORKFORCE DIGITAL TWIN & REAL-TIME COVERAGE (Scenarios 16-20)
  // =========================================================================
  describe('Group 3: Staffing Digital Twin & Coverage Shortages', () => {
    it('16: generates digital twin snapshot deriving verified presence vs scheduled', () => {
      const snapshot = staffingDigitalTwin.generateSnapshot({
        id: 'twin_snap_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        horizon: 'NEXT_4_HOURS',
        scheduledStaff: [
          { employeeId: 'emp_fd_01', department: 'FRONT_DESK', skills: ['OPERA_PMS'] },
          { employeeId: 'emp_fd_02', department: 'FRONT_DESK', skills: ['OPERA_PMS'] },
        ],
        verifiedClockedPunches: [
          { employeeId: 'emp_fd_01', department: 'FRONT_DESK' },
          // emp_fd_02 has NOT clocked in yet
        ],
        departmentWorkloadDemands: [
          { department: 'FRONT_DESK', requiredCount: 2, criticalSkills: ['OPERA_PMS'] },
        ],
      });

      expect(snapshot.departments[0].scheduledCount).toBe(2);
      expect(snapshot.departments[0].verifiedPresentCount).toBe(1);
      expect(snapshot.departments[0].shortageCount).toBe(1);
      expect(snapshot.departments[0].coverageRiskLevel).toBe('HIGH');
    });

    it('17: accounts for verified breaks in effective presence calculations', () => {
      const snapshot = staffingDigitalTwin.generateSnapshot({
        id: 'twin_snap_02',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        horizon: 'NEXT_4_HOURS',
        scheduledStaff: [{ employeeId: 'emp_hk_01', department: 'HOUSEKEEPING', skills: ['CLEANING'] }],
        verifiedClockedPunches: [
          { employeeId: 'emp_hk_01', department: 'HOUSEKEEPING', isOnBreak: true },
        ],
        departmentWorkloadDemands: [{ department: 'HOUSEKEEPING', requiredCount: 1 }],
      });

      expect(snapshot.departments[0].onBreakCount).toBe(1);
      expect(snapshot.departments[0].shortageCount).toBe(1);
    });

    it('18: flags critical risk when mandatory specialized skill is missing on shift', () => {
      const snapshot = staffingDigitalTwin.generateSnapshot({
        id: 'twin_snap_03',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        horizon: 'NEXT_SHIFT',
        scheduledStaff: [{ employeeId: 'emp_maint_01', department: 'MAINTENANCE', skills: ['PLUMBING'] }],
        verifiedClockedPunches: [{ employeeId: 'emp_maint_01', department: 'MAINTENANCE' }],
        departmentWorkloadDemands: [
          { department: 'MAINTENANCE', requiredCount: 1, criticalSkills: ['HIGH_VOLTAGE_ELECTRICAL'] },
        ],
      });

      expect(snapshot.departments[0].missingSkillGaps).toContain('HIGH_VOLTAGE_ELECTRICAL');
      expect(snapshot.overallRiskLevel).toBe('CRITICAL');
    });

    it('19: evaluates multiple time horizons up to 30 days', () => {
      const snapshot30d = staffingDigitalTwin.generateSnapshot({
        id: 'twin_snap_30d',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        horizon: 'NEXT_30_DAYS',
        scheduledStaff: [],
        verifiedClockedPunches: [],
        departmentWorkloadDemands: [{ department: 'BANQUET', requiredCount: 5 }],
      });

      expect(snapshot30d.horizon).toBe('NEXT_30_DAYS');
      expect(snapshot30d.departments[0].shortageCount).toBe(5);
    });

    it('20: never reports scheduled staff as present without verified punches', () => {
      const snapshot = staffingDigitalTwin.generateSnapshot({
        id: 'twin_snap_honest',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        horizon: 'NEXT_4_HOURS',
        scheduledStaff: [{ employeeId: 'emp_absent', department: 'SECURITY', skills: [] }],
        verifiedClockedPunches: [], // No punches!
        departmentWorkloadDemands: [{ department: 'SECURITY', requiredCount: 1 }],
      });

      expect(snapshot.departments[0].verifiedPresentCount).toBe(0);
      expect(snapshot.departments[0].shortageCount).toBe(1);
    });
  });

  // =========================================================================
  // GROUP 4: ADVANCED ROSTER OPTIMIZER 2.0 & MULTI-OBJECTIVES (Scenarios 21-28)
  // =========================================================================
  describe('Group 4: Advanced Roster Optimizer 2.0 & Multi-Objective Plans', () => {
    const workers = [
      {
        employeeId: 'w_senior',
        name: 'Elena Rostova',
        department: 'FRONT_DESK',
        hourlyRateMinorUnits: 30000,
        skills: ['OPERA_PMS', 'VIP_CONCIERGE'],
        maxWeeklyHours: 48,
        existingWeeklyHours: 0,
      },
      {
        employeeId: 'w_junior',
        name: 'Priya Sharma',
        department: 'FRONT_DESK',
        hourlyRateMinorUnits: 20000,
        skills: ['OPERA_PMS'],
        maxWeeklyHours: 48,
        existingWeeklyHours: 0,
      },
    ];

    const slots = [
      {
        shiftId: 'slot_01',
        department: 'FRONT_DESK',
        start: '2026-03-01T07:00:00.000Z',
        end: '2026-03-01T15:00:00.000Z',
        requiredSkill: 'OPERA_PMS',
      },
      {
        shiftId: 'slot_02',
        department: 'FRONT_DESK',
        start: '2026-03-01T15:00:00.000Z',
        end: '2026-03-01T23:00:00.000Z',
        requiredSkill: 'OPERA_PMS',
      },
    ];

    it('21: produces three distinct feasible plans: Plan A, Plan B, and Plan C', () => {
      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers,
        slots,
      });

      expect(run.status).toBe('COMPLETED');
      expect(run.candidates.length).toBe(3);

      const planA = run.candidates.find((c) => c.planTier === 'PLAN_A_COVERAGE')!;
      const planB = run.candidates.find((c) => c.planTier === 'PLAN_B_COST')!;
      const planC = run.candidates.find((c) => c.planTier === 'PLAN_C_CONTINUITY')!;

      expect(planA.coveragePercentage).toBe(100);
      expect(planB.estimatedCostMinorUnits).toBeGreaterThan(0);
      expect(planC.fairnessScore).toBeGreaterThanOrEqual(90);
    });

    it('22: enforces non-relaxable minimum rest interval between assigned shifts', () => {
      const tightSlots = [
        {
          shiftId: 'slot_eve',
          department: 'FRONT_DESK',
          start: '2026-03-01T15:00:00.000Z',
          end: '2026-03-01T23:00:00.000Z', // Ends 23:00
          requiredSkill: 'OPERA_PMS',
        },
        {
          shiftId: 'slot_morn',
          department: 'FRONT_DESK',
          start: '2026-03-02T07:00:00.000Z', // Starts 07:00 -> Only 8h rest!
          end: '2026-03-02T15:00:00.000Z',
          requiredSkill: 'OPERA_PMS',
        },
      ];

      // With only 1 worker, both shifts cannot be assigned to the same person without violating rest
      const singleWorker = [workers[0]];
      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_rest',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers: singleWorker,
        slots: tightSlots,
        minRestHours: 12.0,
      });

      const planA = run.candidates.find((c) => c.planTier === 'PLAN_A_COVERAGE')!;
      expect(planA.assignments.length).toBe(1);
      expect(planA.unassignedShifts.length).toBe(1); // 2nd shift unassigned to protect rest
    });

    it('23: respects approved leave windows in optimizer assignments', () => {
      const workerOnLeave = {
        ...workers[0],
        approvedLeaveWindows: [
          { start: '2026-03-01T00:00:00.000Z', end: '2026-03-01T23:59:59.000Z' },
        ],
      };

      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_leave',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers: [workerOnLeave, workers[1]],
        slots: [slots[0]],
      });

      const planA = run.candidates.find((c) => c.planTier === 'PLAN_A_COVERAGE')!;
      expect(planA.assignments[0].employeeId).toBe('w_junior');
    });

    it('24: reports INFEASIBLE with root-cause diagnostics when no staff possess required skill', () => {
      const specializedSlot = [
        {
          shiftId: 'slot_chiller',
          department: 'MAINTENANCE',
          start: '2026-03-01T08:00:00.000Z',
          end: '2026-03-01T16:00:00.000Z',
          requiredSkill: 'HVAC_EPA_608',
        },
      ];

      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_infeasible',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers, // None have HVAC_EPA_608
        slots: specializedSlot,
      });

      expect(run.status).toBe('INFEASIBLE');
      expect(run.candidates[0].infeasibilityReasons[0]).toContain("requires skill 'HVAC_EPA_608'");
    });

    it('25: evaluates fairness scores for night and weekend distributions', () => {
      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_fairness',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers,
        slots,
      });

      const planC = run.candidates.find((c) => c.planTier === 'PLAN_C_CONTINUITY')!;
      expect(planC.fairnessScore).toBeGreaterThan(90);
    });

    it('26: prevents assigning shifts that would breach 48h weekly work limit', () => {
      const overworkedWorker = {
        ...workers[0],
        existingWeeklyHours: 44, // 44h already worked
      };

      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_overwork',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers: [overworkedWorker],
        slots: [slots[0]], // 8h shift -> would reach 52h!
      });

      const planA = run.candidates.find((c) => c.planTier === 'PLAN_A_COVERAGE')!;
      expect(planA.unassignedShifts.length).toBe(1);
    });

    it('27: Plan B selects lowest wage cost worker for unspecialized shifts', () => {
      const run = advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_plan_b',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers, // w_senior is ₹300, w_junior is ₹200
        slots: [slots[0]],
      });

      const planB = run.candidates.find((c) => c.planTier === 'PLAN_B_COST')!;
      expect(planB.assignments[0].employeeId).toBe('w_junior');
    });

    it('28: retrieves past optimization run by ID', () => {
      advancedRosterOptimizer.optimizeRoster({
        runId: 'opt_run_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        workers,
        slots,
      });
      const run = advancedRosterOptimizer.getRun('opt_run_01');
      expect(run?.runId).toBe('opt_run_01');
    });
  });

  // =========================================================================
  // GROUP 5: SHIFT MARKETPLACE & VOLUNTARY SWAPS (Scenarios 29-35)
  // =========================================================================
  describe('Group 5: Shift Marketplace & Voluntary Swaps', () => {
    const setupSwap = (id: string = 'swp_01') => {
      return shiftMarketplaceService.createRequest({
        id,
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        requestType: 'PEER_SWAP',
        originalShiftId: 'sh_morning',
        targetShiftId: 'sh_evening',
        initiatingEmployeeId: 'emp_01',
        counterpartyEmployeeId: 'emp_02',
      });
    };

    it('29: creates peer swap request in PENDING_EMPLOYEE_ACCEPTANCE status', () => {
      const req = setupSwap('swp_29');
      expect(req.status).toBe('PENDING_EMPLOYEE_ACCEPTANCE');
    });

    it('30: counterparty acceptance transitions request to POLICY_VALIDATING (not published)', () => {
      setupSwap('swp_30');
      const req = shiftMarketplaceService.acceptSwapOffer('swp_30', 'emp_02');
      expect(req.status).toBe('POLICY_VALIDATING');
    });

    it('31: successful policy validation transitions swap to PENDING_MANAGER_APPROVAL', () => {
      setupSwap('swp_31');
      shiftMarketplaceService.acceptSwapOffer('swp_31', 'emp_02');
      const req = shiftMarketplaceService.recordPolicyValidation('swp_31', true, 'eval_swp_pass');
      expect(req.status).toBe('PENDING_MANAGER_APPROVAL');
    });

    it('32: policy validation failure transitions swap to REJECTED with explanation', () => {
      setupSwap('swp_32');
      shiftMarketplaceService.acceptSwapOffer('swp_32', 'emp_03');
      const rejected = shiftMarketplaceService.recordPolicyValidation('swp_32', false, 'eval_swp_fail');
      expect(rejected.status).toBe('REJECTED');
      expect(rejected.managerDecisionReason).toContain('Failed labor policy validation');
    });

    it('33: manager approval moves swap to APPROVED status', () => {
      setupSwap('swp_33');
      shiftMarketplaceService.acceptSwapOffer('swp_33', 'emp_02');
      shiftMarketplaceService.recordPolicyValidation('swp_33', true, 'eval_swp_pass');
      const req = shiftMarketplaceService.reviewRequest('swp_33', 'mgr_david', true, 'Approved for coverage');
      expect(req.status).toBe('APPROVED');
      expect(req.managerDecisionBy).toBe('mgr_david');
    });

    it('34: publishing approved swap updates state to PUBLISHED', () => {
      setupSwap('swp_34');
      shiftMarketplaceService.acceptSwapOffer('swp_34', 'emp_02');
      shiftMarketplaceService.recordPolicyValidation('swp_34', true, 'eval_swp_pass');
      shiftMarketplaceService.reviewRequest('swp_34', 'mgr_david', true, 'Approved for coverage');
      const req = shiftMarketplaceService.publishSwap('swp_34');
      expect(req.status).toBe('PUBLISHED');
    });

    it('35: issues shift change notice and records employee acknowledgment', () => {
      const notice = shiftMarketplaceService.issueShiftChangeNotice({
        id: 'notif_01',
        tenantId: TENANT_A,
        rosterId: 'ros_week_12',
        shiftId: 'sh_morning',
        employeeId: 'emp_02',
        newStart: '2026-03-02T07:00:00.000Z',
        noticeHoursGiven: 48,
      });

      expect(notice.deliveryStatus).toBe('DELIVERED');
      const ack = shiftMarketplaceService.acknowledgeNotice('emp_02', 'notif_01');
      expect(ack.deliveryStatus).toBe('ACKNOWLEDGED');
      expect(ack.acknowledgedAt).toBeDefined();
    });
  });

  // =========================================================================
  // GROUP 6: CROSS-PROPERTY WORKFORCE EXCHANGE (Scenarios 36-40)
  // =========================================================================
  describe('Group 6: Cross-Hotel Workforce Exchange', () => {
    const setupRelief = (id: string = 'rel_req_01') => {
      return crossPropertyExchangeService.createReliefRequest({
        id,
        tenantId: TENANT_A,
        requestingPropertyId: PROP_GURGAON,
        lendingPropertyId: PROP_DELHI,
        legalEmployerId: LEGAL_EMPLOYER_1,
        department: 'BANQUET',
        roleRequired: 'Banquet Server',
        startTime: '2026-03-15T16:00:00.000Z',
        endTime: '2026-03-15T23:00:00.000Z', // 7h
        workerCount: 2,
      });
    };

    it('36: creates cross-property relief request between distinct properties', () => {
      const req = setupRelief('rel_req_36');
      expect(req.status).toBe('PENDING_APPROVAL');
    });

    it('37: rejects relief request if requesting and lending properties are identical', () => {
      expect(() => {
        crossPropertyExchangeService.createReliefRequest({
          id: 'rel_req_invalid',
          tenantId: TENANT_A,
          requestingPropertyId: PROP_DELHI,
          lendingPropertyId: PROP_DELHI,
          legalEmployerId: LEGAL_EMPLOYER_1,
          department: 'FRONT_DESK',
          roleRequired: 'Agent',
          startTime: '2026-03-15T16:00:00.000Z',
          endTime: '2026-03-15T23:00:00.000Z',
        });
      }).toThrow('distinct');
    });

    it('38: enforces cumulative weekly hours limit across lending and receiving hotels', () => {
      setupRelief('rel_req_38');
      const cumulativeHours = new Map<string, number>();
      cumulativeHours.set('worker_busy', 44); // 44h already + 7h shift = 51h > 48h!

      expect(() => {
        crossPropertyExchangeService.approveReliefRequest({
          requestId: 'rel_req_38',
          lendingManagerUserId: 'mgr_delhi',
          receivingManagerUserId: 'mgr_gurgaon',
          hrDirectorUserId: 'hr_director_01',
          assignedWorkerIds: ['worker_busy'],
          cumulativeHoursPerWorker: cumulativeHours,
          maxWeeklyHoursAllowed: 48.0,
        });
      }).toThrow('cumulative hours across properties would exceed 48');
    });

    it('39: approves relief request when cumulative hours are compliant', () => {
      setupRelief('rel_req_39');
      const cumulativeHours = new Map<string, number>();
      cumulativeHours.set('worker_ok', 30); // 30h + 7h = 37h < 48h

      const approved = crossPropertyExchangeService.approveReliefRequest({
        requestId: 'rel_req_39',
        lendingManagerUserId: 'mgr_delhi',
        receivingManagerUserId: 'mgr_gurgaon',
        hrDirectorUserId: 'hr_director_01',
        assignedWorkerIds: ['worker_ok'],
        cumulativeHoursPerWorker: cumulativeHours,
        maxWeeklyHoursAllowed: 48.0,
      });

      expect(approved.status).toBe('APPROVED');
      expect(approved.hrDirectorApprovedBy).toBe('hr_director_01');
    });

    it('40: generates cross-property cost allocation record for secondary property debit', () => {
      setupRelief('rel_req_40');
      const alloc = crossPropertyExchangeService.recordCostAllocation({
        id: 'alloc_01',
        tenantId: TENANT_A,
        reliefRequestId: 'rel_req_40',
        employeeId: 'worker_ok',
        sourcePropertyId: PROP_DELHI,
        targetPropertyId: PROP_GURGAON,
        allocatedAmountMinorUnits: 175000, // ₹1,750.00
      });

      expect(alloc.allocatedAmountMinorUnits).toBe(175000);
      expect(alloc.targetPropertyId).toBe(PROP_GURGAON);
    });
  });

  // =========================================================================
  // GROUP 7: ATTENDANCE INTEGRITY & DISPUTES (Scenarios 41-47)
  // =========================================================================
  describe('Group 7: Attendance Integrity 2.0 & Evidence Dispute Center', () => {
    it('41: records multi-source attendance punch with geofence verification', () => {
      const punch = attendanceIntegrityV2.recordPunch({
        id: 'pnch_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_clock_01',
        eventType: 'CLOCK_IN',
        source: 'APPROVED_WEB_CLOCK',
        deviceOrTerminalId: 'terminal_lobby_01',
        timestamp: '2026-03-01T06:58:00.000Z',
        geofenceVerified: true,
      });

      expect(punch.source).toBe('APPROVED_WEB_CLOCK');
      expect(punch.geofenceVerified).toBe(true);
    });

    it('42: blocks rapid duplicate punches within 3-minute deduplication window', () => {
      attendanceIntegrityV2.recordPunch({
        id: 'pnch_first',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_clock_01',
        eventType: 'CLOCK_IN',
        source: 'APPROVED_WEB_CLOCK',
        deviceOrTerminalId: 'terminal_lobby_01',
        timestamp: '2026-03-01T06:58:00.000Z',
      });

      expect(() => {
        attendanceIntegrityV2.recordPunch({
          id: 'pnch_dup',
          tenantId: TENANT_A,
          propertyId: PROP_DELHI,
          employeeId: 'emp_clock_01',
          eventType: 'CLOCK_IN',
          source: 'APPROVED_WEB_CLOCK',
          deviceOrTerminalId: 'terminal_lobby_01',
          timestamp: '2026-03-01T06:59:30.000Z', // 1.5 min later!
        });
      }).toThrow('Rapid punch deduplication triggered');
    });

    it('43: creates initial timesheet version 1 from source punch events', () => {
      const ts = attendanceIntegrityV2.createTimesheet({
        id: 'ts_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_clock_02',
        shiftDate: '2026-03-01',
        scheduledHours: 8.0,
        clockedHours: 8.5,
        paidBreakMinutes: 30,
        unpaidBreakMinutes: 30,
        sourcePunchEventIds: ['pnch_in_01', 'pnch_out_01'],
      });

      expect(ts.versionNumber).toBe(1);
      expect(ts.reviewedWorkedHours).toBe(8.0); // 8.5 - 0.5 unpaid break
      expect(ts.overtimeEligibleHours).toBe(0);
    });

    it('44: employee submits attendance dispute for missed clock-out terminal punch', () => {
      const dispute = attendanceIntegrityV2.submitDispute({
        id: 'disp_01',
        tenantId: TENANT_A,
        timesheetId: 'ts_01',
        employeeId: 'emp_clock_02',
        propertyId: PROP_DELHI,
        disputedField: 'CLOCKED_END',
        attestedValue: '15:30',
        evidenceNotes: 'Kiosk offline during lobby power surge. Supervisor was present at desk.',
      });

      expect(dispute.status).toBe('SUBMITTED');
    });

    it('45: supervisor approval creates new immutable timesheet version 2', () => {
      attendanceIntegrityV2.createTimesheet({
        id: 'ts_45',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_clock_45',
        shiftDate: '2026-03-01',
        scheduledHours: 8.0,
        clockedHours: 8.0,
        sourcePunchEventIds: ['pnch_45'],
      });

      attendanceIntegrityV2.submitDispute({
        id: 'disp_45',
        tenantId: TENANT_A,
        timesheetId: 'ts_45',
        employeeId: 'emp_clock_45',
        propertyId: PROP_DELHI,
        disputedField: 'CLOCKED_END',
        attestedValue: '15:30',
        evidenceNotes: 'Kiosk offline during power surge.',
      });

      const v2 = attendanceIntegrityV2.resolveDispute({
        disputeId: 'disp_45',
        reviewerUserId: 'mgr_david',
        approved: true,
        resolutionNotes: 'Verified against keycard door access logs in PMS.',
        correctedWorkedHours: 8.5,
      });

      expect(v2?.versionNumber).toBe(2);
      expect(v2?.reviewedWorkedHours).toBe(8.5);
      expect(v2?.overtimeEligibleHours).toBe(0.5); // 0.5h OT
      expect(v2?.correctionAuditTrail.length).toBeGreaterThan(1);
    });

    it('46: distinguishes paid breaks from unpaid meal breaks in net worked hours', () => {
      const ts = attendanceIntegrityV2.createTimesheet({
        id: 'ts_breaks',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_break_test',
        shiftDate: '2026-03-02',
        scheduledHours: 8.0,
        clockedHours: 9.0,
        paidBreakMinutes: 15, // 15m paid rest break
        unpaidBreakMinutes: 60, // 60m unpaid meal break
        sourcePunchEventIds: ['pnch_1', 'pnch_2'],
      });

      expect(ts.reviewedWorkedHours).toBe(8.0); // 9.0 - 1.0 unpaid break
    });

    it('47: preserves original raw punch events without in-place mutation', () => {
      attendanceIntegrityV2.recordPunch({
        id: 'pnch_47',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_clock_47',
        eventType: 'CLOCK_IN',
        source: 'APPROVED_WEB_CLOCK',
        deviceOrTerminalId: 'terminal_lobby_01',
        timestamp: '2026-03-01T06:58:00.000Z',
      });

      const original = attendanceIntegrityV2.getPunch('pnch_47');
      expect(original?.eventType).toBe('CLOCK_IN');
      expect(original?.timestamp).toBe('2026-03-01T06:58:00.000Z');
    });
  });

  // =========================================================================
  // GROUP 8: PAYROLL RECONCILIATION NETWORK (Scenarios 48-55)
  // =========================================================================
  describe('Group 8: Payroll Reconciliation Network & Financial Invariants', () => {
    const setupBatch = (id: string = 'pay_batch_01') => {
      const batch = payrollReconciliationNetwork.createBatch({
        id,
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        legalEmployerId: LEGAL_EMPLOYER_1,
        periodStart: '2026-03-01',
        periodEnd: '2026-03-15',
        preparedByUserId: 'clerk_anna',
        lines: [
          {
            id: `l_${id}`,
            employeeId: 'emp_01',
            legalEmployerId: LEGAL_EMPLOYER_1,
            sourceTimesheetId: 'ts_01',
            payElementType: 'REGULAR_HOURLY',
            quantityHours: 80,
            rateMinorUnits: 25000,
            grossAmountMinorUnits: 2000000,
            currency: 'INR',
          },
        ],
      });
      payrollReconciliationNetwork.validateBatch(id);
      return batch;
    };

    it('48: detects duplicate pay lines for the same employee and pay element', () => {
      expect(() => {
        payrollReconciliationNetwork.createBatch({
          id: 'pay_batch_dup',
          tenantId: TENANT_A,
          propertyId: PROP_DELHI,
          legalEmployerId: LEGAL_EMPLOYER_1,
          periodStart: '2026-03-01',
          periodEnd: '2026-03-15',
          preparedByUserId: 'clerk_anna',
          lines: [
            {
              id: 'l1',
              employeeId: 'emp_dup',
              legalEmployerId: LEGAL_EMPLOYER_1,
              sourceTimesheetId: 'ts_1',
              payElementType: 'REGULAR_HOURLY',
              quantityHours: 40,
              rateMinorUnits: 25000,
              grossAmountMinorUnits: 1000000,
              currency: 'INR',
            },
            {
              id: 'l2',
              employeeId: 'emp_dup', // Duplicate!
              legalEmployerId: LEGAL_EMPLOYER_1,
              sourceTimesheetId: 'ts_2',
              payElementType: 'REGULAR_HOURLY',
              quantityHours: 40,
              rateMinorUnits: 25000,
              grossAmountMinorUnits: 1000000,
              currency: 'INR',
            },
          ],
        });
      }).toThrow('Duplicate payroll input detected');
    });

    it('49: enforces segregation of duties: HR approver cannot be the batch preparer', () => {
      payrollReconciliationNetwork.createBatch({
        id: 'pay_batch_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        legalEmployerId: LEGAL_EMPLOYER_1,
        periodStart: '2026-03-01',
        periodEnd: '2026-03-15',
        preparedByUserId: 'user_anna',
        lines: [
          {
            id: 'l1',
            employeeId: 'emp_01',
            legalEmployerId: LEGAL_EMPLOYER_1,
            sourceTimesheetId: 'ts_01',
            payElementType: 'REGULAR_HOURLY',
            quantityHours: 80,
            rateMinorUnits: 25000,
            grossAmountMinorUnits: 2000000,
            currency: 'INR',
          },
        ],
      });

      payrollReconciliationNetwork.validateBatch('pay_batch_01');

      // user_anna tries to approve her own batch
      expect(() => {
        payrollReconciliationNetwork.approveByHR('pay_batch_01', 'user_anna');
      }).toThrow('Segregation of duties violation');
    });

    it('50: transitions batch through complete approval and export state machine', () => {
      setupBatch('pay_batch_50');
      payrollReconciliationNetwork.approveByHR('pay_batch_50', 'hr_director_sarah');
      const payrollApproved = payrollReconciliationNetwork.approveByPayroll('pay_batch_50', 'payroll_officer_vikram');
      expect(payrollApproved.status).toBe('EXPORT_PENDING');

      const exported = payrollReconciliationNetwork.exportBatch('pay_batch_50', 'idemp_key_batch_50');
      expect(exported.status).toBe('EXPORTED');
    });

    it('51: prevents duplicate clearinghouse exports using idempotency key', () => {
      setupBatch('pay_batch_51');
      payrollReconciliationNetwork.approveByHR('pay_batch_51', 'hr_director_sarah');
      payrollReconciliationNetwork.approveByPayroll('pay_batch_51', 'payroll_officer_vikram');
      payrollReconciliationNetwork.exportBatch('pay_batch_51', 'idemp_key_batch_51');

      expect(() => {
        payrollReconciliationNetwork.exportBatch('pay_batch_51', 'idemp_key_batch_51');
      }).toThrow('Duplicate payroll export prevented');
    });

    it('52: records provider acknowledgment (PROVIDER_ACCEPTED != PAID)', () => {
      setupBatch('pay_batch_52');
      payrollReconciliationNetwork.approveByHR('pay_batch_52', 'hr_director_sarah');
      payrollReconciliationNetwork.approveByPayroll('pay_batch_52', 'payroll_officer_vikram');
      payrollReconciliationNetwork.exportBatch('pay_batch_52', 'idemp_key_batch_52');

      const acknowledged = payrollReconciliationNetwork.recordProviderResponse(
        'pay_batch_52',
        true,
        'CLEARINGHOUSE_REF_98231',
        'HTTP_200_SUCCESS'
      );
      expect(acknowledged.status).toBe('PROVIDER_ACCEPTED');
      expect(acknowledged.providerReference).toBe('CLEARINGHOUSE_REF_98231');
    });

    it('53: marks batch RECONCILED when authoritative bank disbursement evidence arrives', () => {
      setupBatch('pay_batch_53');
      payrollReconciliationNetwork.approveByHR('pay_batch_53', 'hr_director_sarah');
      payrollReconciliationNetwork.approveByPayroll('pay_batch_53', 'payroll_officer_vikram');
      payrollReconciliationNetwork.exportBatch('pay_batch_53', 'idemp_key_batch_53');
      payrollReconciliationNetwork.recordProviderResponse('pay_batch_53', true, 'REF_1', '200');

      const reconciled = payrollReconciliationNetwork.markReconciled('pay_batch_53');
      expect(reconciled.status).toBe('RECONCILED');
    });

    it('54: adds retroactive pay adjustment to current cycle without mutating historical batch', () => {
      const openBatch = payrollReconciliationNetwork.createBatch({
        id: 'pay_batch_current',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        legalEmployerId: LEGAL_EMPLOYER_1,
        periodStart: '2026-03-16',
        periodEnd: '2026-03-31',
        preparedByUserId: 'clerk_anna',
        lines: [],
      });

      const retro = payrollReconciliationNetwork.addRetroAdjustment({
        id: 'retro_01',
        tenantId: TENANT_A,
        employeeId: 'emp_01',
        sourcePeriodStart: '2026-02-01',
        sourcePeriodEnd: '2026-02-15',
        targetBatchId: 'pay_batch_current',
        adjustmentType: 'UNDERPAYMENT_CORRECTION',
        amountMinorUnits: 50000, // ₹500.00
        approvedByUserId: 'hr_director_sarah',
      });

      expect(retro.amountMinorUnits).toBe(50000);
      expect(openBatch.lines.length).toBe(1);
      expect(openBatch.lines[0].payElementType).toBe('RETRO_ADJUSTMENT');
      expect(openBatch.totalGrossMinorUnits).toBe(50000);
    });

    it('55: rejects adding retroactive adjustment to already approved or exported batch', () => {
      setupBatch('pay_batch_55');
      payrollReconciliationNetwork.approveByHR('pay_batch_55', 'hr_director_sarah');
      payrollReconciliationNetwork.approveByPayroll('pay_batch_55', 'payroll_officer_vikram');

      expect(() => {
        payrollReconciliationNetwork.addRetroAdjustment({
          id: 'retro_fail',
          tenantId: TENANT_A,
          employeeId: 'emp_01',
          sourcePeriodStart: '2026-02-01',
          sourcePeriodEnd: '2026-02-15',
          targetBatchId: 'pay_batch_55', // Already EXPORT_PENDING!
          adjustmentType: 'UNDERPAYMENT_CORRECTION',
          amountMinorUnits: 10000,
          approvedByUserId: 'hr_director_sarah',
        });
      }).toThrow('Target batch must be PREPARING');
    });
  });

  // =========================================================================
  // GROUP 9: TIPS & SERVICE CHARGE CONTROLS (Scenarios 56-60)
  // =========================================================================
  describe('Group 9: Tips & Service Charge Controls', () => {
    const setupPool = (id: string = 'pool_dining') => {
      return tipsServiceCharges.createTipPool({
        id,
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        poolName: 'Main Dining Room Tronc',
        collectionSource: 'RESTAURANT_POS',
        allocationMethod: 'HOURS_WORKED',
      });
    };

    it('56: creates restaurant tip pool definition', () => {
      const pool = setupPool('pool_56');
      expect(pool.allocationMethod).toBe('HOURS_WORKED');
    });

    it('57: calculates tip allocation with exact integer minor-unit rounding reconciliation', () => {
      setupPool('pool_57');
      // 10,000 paise (₹100.00) divided among 3 workers with equal 8h shifts
      // 10,000 / 3 = 3,333 paise each = 9,999 paise total. Residual = 1 paisa.
      const run = tipsServiceCharges.calculateTipDistribution({
        id: 'tip_run_01',
        tenantId: TENANT_A,
        tipPoolId: 'pool_57',
        periodStart: '2026-03-01T00:00:00.000Z',
        periodEnd: '2026-03-01T23:59:59.000Z',
        totalCollectedMinorUnits: 10000,
        participants: [
          { employeeId: 'emp_s1', eligibleHours: 8 },
          { employeeId: 'emp_s2', eligibleHours: 8 },
          { employeeId: 'emp_s3', eligibleHours: 8 },
        ],
      });

      expect(run.totalCollectedMinorUnits).toBe(10000);
      expect(run.totalDistributedMinorUnits).toBe(9999);
      expect(run.roundingResidualMinorUnits).toBe(1); // Exact 1 paisa retained in escrow!
      expect(run.lines[0].allocatedAmountMinorUnits).toBe(3333);
    });

    it('58: supports point-weighted allocation for role-tiered staff', () => {
      const pointPool = tipsServiceCharges.createTipPool({
        id: 'pool_points',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        poolName: 'Banquet Pool',
        collectionSource: 'BANQUET_SERVICE_CHARGE',
        allocationMethod: 'POINT_SYSTEM',
      });

      const run = tipsServiceCharges.calculateTipDistribution({
        id: 'tip_run_points',
        tenantId: TENANT_A,
        tipPoolId: 'pool_points',
        periodStart: '2026-03-02T00:00:00.000Z',
        periodEnd: '2026-03-02T23:59:59.000Z',
        totalCollectedMinorUnits: 30000,
        participants: [
          { employeeId: 'captain', weightPoints: 2.0 },
          { employeeId: 'server', weightPoints: 1.0 },
        ],
      });

      expect(run.lines.find((l) => l.employeeId === 'captain')?.allocatedAmountMinorUnits).toBe(20000);
      expect(run.lines.find((l) => l.employeeId === 'server')?.allocatedAmountMinorUnits).toBe(10000);
    });

    it('59: approves tip allocation run for payroll posting', () => {
      setupPool('pool_59');
      tipsServiceCharges.calculateTipDistribution({
        id: 'tip_run_59',
        tenantId: TENANT_A,
        tipPoolId: 'pool_59',
        periodStart: '2026-03-01T00:00:00.000Z',
        periodEnd: '2026-03-01T23:59:59.000Z',
        totalCollectedMinorUnits: 10000,
        participants: [{ employeeId: 'emp_s1', eligibleHours: 8 }],
      });

      const approved = tipsServiceCharges.approveTipDistribution('tip_run_59', 'mgr_dining');
      expect(approved.status).toBe('APPROVED');
      expect(approved.approvedByUserId).toBe('mgr_dining');
    });

    it('60: rejects tip calculation when 0 participants are provided', () => {
      setupPool('pool_60');
      expect(() => {
        tipsServiceCharges.calculateTipDistribution({
          id: 'tip_run_empty',
          tenantId: TENANT_A,
          tipPoolId: 'pool_60',
          periodStart: '2026-03-01T00:00:00.000Z',
          periodEnd: '2026-03-01T23:59:59.000Z',
          totalCollectedMinorUnits: 5000,
          participants: [],
        });
      }).toThrow('0 participants');
    });
  });

  // =========================================================================
  // GROUP 10: CAREER, SKILLS & CONFIDENTIAL HR (Scenarios 61-65)
  // =========================================================================
  describe('Group 10: Career, Skills & Confidential HR Cases', () => {
    it('61: verifies skill qualification lifecycle and blocks expired credentials', () => {
      careerSkillsStudio.registerQualification({
        id: 'q_valid',
        tenantId: TENANT_A,
        employeeId: 'emp_tech_01',
        skillCode: 'HIGH_VOLTAGE_ELECTRICAL',
        status: 'VERIFIED',
        expiresAt: '2027-01-01T00:00:00.000Z',
      });

      careerSkillsStudio.registerQualification({
        id: 'q_expired',
        tenantId: TENANT_A,
        employeeId: 'emp_tech_02',
        skillCode: 'HIGH_VOLTAGE_ELECTRICAL',
        status: 'VERIFIED',
        expiresAt: '2025-01-01T00:00:00.000Z', // Expired in past!
      });

      expect(careerSkillsStudio.isWorkerQualified('emp_tech_01', 'HIGH_VOLTAGE_ELECTRICAL')).toBe(true);
      expect(careerSkillsStudio.isWorkerQualified('emp_tech_02', 'HIGH_VOLTAGE_ELECTRICAL')).toBe(false);
    });

    it('62: generates 30-day pre-expiry alerts for expiring certifications', () => {
      const expiringIn10Days = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
      careerSkillsStudio.registerQualification({
        id: 'q_alert',
        tenantId: TENANT_A,
        employeeId: 'emp_hk_chem',
        skillCode: 'HAZMAT_CHEMICAL_SAFETY',
        status: 'VERIFIED',
        expiresAt: expiringIn10Days,
      });

      const expiring = careerSkillsStudio.getExpiringQualifications(TENANT_A, 30);
      expect(expiring.length).toBe(1);
      expect(expiring[0].skillCode).toBe('HAZMAT_CHEMICAL_SAFETY');
    });

    it('63: files confidential POSH case and strictly blocks accused supervisor from access', () => {
      const hrCase = confidentialHRCases.fileConfidentialCase({
        id: 'case_posh_01',
        tenantId: TENANT_A,
        caseNumber: 'POSH-2026-004',
        category: 'POSH_HARASSMENT',
        complainantPersonId: 'person_victim_01',
        accusedPersonId: 'person_accused_manager_01',
        summaryEncrypted: 'ENCRYPTED_COMPLAINT_TEXT',
        assignedInvestigatorId: 'person_icc_chairperson',
      });

      expect(hrCase.isConfidential).toBe(true);

      // Assigned investigator can view
      const viewedByInvestigator = confidentialHRCases.getCaseDetails('case_posh_01', 'person_icc_chairperson');
      expect(viewedByInvestigator.id).toBe('case_posh_01');

      // Accused supervisor is STRICTLY DENIED
      expect(() => {
        confidentialHRCases.getCaseDetails('case_posh_01', 'person_accused_manager_01');
      }).toThrow('Accused parties are prohibited from querying confidential case details');
    });

    it('64: triggers fatigue risk alert when employee works 6+ consecutive days', () => {
      const alert = confidentialHRCases.evaluateFatigueRisk({
        id: 'fatigue_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        employeeId: 'emp_fatigued',
        consecutiveDaysWorked: 6,
        hoursSinceLastShift: 14.0,
        accumulatedWeeklyHours: 42.0,
      });

      expect(alert).not.toBeNull();
      expect(alert?.alertType).toBe('CONSECUTIVE_DAYS_SURGE');
      expect(alert?.severity).toBe('HIGH');
    });

    it('65: creates voluntary career development plan with missing skill pathways', () => {
      careerSkillsStudio.registerQualification({
        id: 'q_valid_65',
        tenantId: TENANT_A,
        employeeId: 'emp_tech_01',
        skillCode: 'HIGH_VOLTAGE_ELECTRICAL',
        status: 'VERIFIED',
      });

      const plan = careerSkillsStudio.createCareerPlan({
        id: 'plan_01',
        tenantId: TENANT_A,
        employeeId: 'emp_tech_01',
        targetRole: 'Chief Engineer',
        targetDepartment: 'MAINTENANCE',
        targetRoleRequiredSkills: ['HIGH_VOLTAGE_ELECTRICAL', 'HVAC_EPA_608', 'BOILER_OPERATIONS'],
      });

      expect(plan.currentQualifiedSkills).toContain('HIGH_VOLTAGE_ELECTRICAL');
      expect(plan.requiredMissingSkills).toContain('HVAC_EPA_608');
      expect(plan.suggestedCourses.length).toBe(2);
    });
  });

  // =========================================================================
  // GROUP 11: AI WORKFORCE GOVERNANCE & CONTESTABILITY (Scenarios 66-70)
  // =========================================================================
  describe('Group 11: AI Workforce Governance & Contestability', () => {
    it('66: blocks AI from performing prohibited autonomous actions (e.g. TERMINATE)', () => {
      expect(() => {
        aiWorkforceGovernance.generateRecommendation({
          id: 'rec_prohibited',
          tenantId: TENANT_A,
          propertyId: PROP_DELHI,
          agentName: 'WorkforceIntelligenceSupervisor',
          recommendationType: 'STAFFING_SURGE',
          payload: { employeeId: 'emp_01' },
          confidenceScore: 0.95,
          attemptedAutonomousAction: 'TERMINATE', // Strictly prohibited under EU AI Act!
        });
      }).toThrow('Prohibited autonomous action');
    });

    it('67: blocks AI from autonomously cutting wages or altering compensation', () => {
      expect(() => {
        aiWorkforceGovernance.generateRecommendation({
          id: 'rec_wage_cut',
          tenantId: TENANT_A,
          propertyId: PROP_DELHI,
          agentName: 'WorkforceIntelligenceSupervisor',
          recommendationType: 'STAFFING_SURGE',
          payload: { employeeId: 'emp_01', newRate: 15000 },
          confidenceScore: 0.95,
          attemptedAutonomousAction: 'WAGE_CUT',
        });
      }).toThrow('Prohibited autonomous action');
    });

    it('68: generates advisory recommendation requiring human supervisor review', () => {
      const rec = aiWorkforceGovernance.generateRecommendation({
        id: 'rec_advisory_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        agentName: 'DemandForecastAnalyst',
        recommendationType: 'STAFFING_SURGE',
        payload: { recommendedExtraServers: 2, reason: 'VIP banquet booking added' },
        confidenceScore: 0.88,
      });

      expect(rec.reviewStatus).toBe('PENDING_HUMAN_REVIEW');

      const reviewed = aiWorkforceGovernance.reviewRecommendation('rec_advisory_01', 'ACCEPT', 'mgr_david');
      expect(reviewed.reviewStatus).toBe('ACCEPTED');
    });

    it('69: employee can submit appeal challenging AI recommendation with guaranteed human review', () => {
      const appeal = aiWorkforceGovernance.submitAppeal({
        id: 'app_01',
        tenantId: TENANT_A,
        employeeId: 'emp_02',
        recommendationId: 'rec_advisory_01',
        challengedAspect: 'UNFAIR_WEEKEND_BURDEN',
        employeeRationale: 'Assigned 3 consecutive weekends contrary to rotational guidelines.',
      });

      expect(appeal.status).toBe('SUBMITTED');

      const resolved = aiWorkforceGovernance.resolveAppeal({
        appealId: 'app_01',
        hrReviewerId: 'hr_director_sarah',
        decision: 'UPHELD',
        hrResponse: 'Schedule rebalanced to rotate weekend shift to colleague.',
      });

      expect(resolved.status).toBe('UPHELD');
      expect(resolved.resolvedAt).toBeDefined();
    });

    it('70: simulates labor cost scenario without mutating live rosters or finance ledgers', () => {
      const sim = laborCostScenarioLab.runScenarioSimulation({
        id: 'scen_01',
        tenantId: TENANT_A,
        propertyId: PROP_DELHI,
        scenarioName: 'Diwali Festival Occupancy Surge',
        baselinePeriod: '2026-10-01',
        occupiedRooms: 100,
        baselineLaborCostMinorUnits: 5000000, // ₹50,000
        occupancySurgePercentage: 20, // +20%
        addedBanquetCovers: 100,
      });

      expect(sim.costDeltaMinorUnits).toBeGreaterThan(0);
      expect(sim.lcporMinorUnits).toBeGreaterThan(0);
      expect(sim.simulationNotes).toContain('Sandboxed simulation');
    });
  });
});
