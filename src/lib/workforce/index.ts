/**
 * Phase 13 & Phase 13 V2: Enterprise Hotel Workforce Operating System & HCM
 * Domain Service Exports & Test State Management
 */

import { employeeMasterService } from './employee-master.server';
import { employmentLifecycleService } from './employment-lifecycle.server';
import { laborPolicyEngine } from './labor-policy-engine.server';
import { shiftSchedulingEngine } from './shift-scheduling-engine.server';
import { constraintOptimizer } from './constraint-optimizer.server';
import { attendanceTimesheetService } from './attendance-timesheet.server';
import { leaveManagementService } from './leave-management.server';
import { payrollPreparationService } from './payroll-preparation.server';
import { trainingSkillsRegistry } from './training-skills-registry.server';
import { workplaceSafetyService } from './workplace-safety.server';
import { aiWorkforceSupervisor } from './ai-workforce-supervisor.server';

// Phase 13 V2 Enterprise Services
import { employeeTrustGraphService } from './employee-trust-graph.server';
import { laborPolicyCompiler } from './labor-policy-compiler.server';
import { staffingDigitalTwin } from './staffing-digital-twin.server';
import { advancedRosterOptimizer } from './advanced-roster-optimizer.server';
import { shiftMarketplaceService } from './shift-marketplace.server';
import { crossPropertyExchangeService } from './cross-property-exchange.server';
import { attendanceIntegrityV2 } from './attendance-integrity-v2.server';
import { payrollReconciliationNetwork } from './payroll-reconciliation-network.server';
import { tipsServiceCharges } from './tips-service-charges.server';
import { laborCostScenarioLab } from './labor-cost-scenario-lab.server';
import { careerSkillsStudio } from './career-skills-studio.server';
import { confidentialHRCases } from './confidential-hr-cases.server';
import { aiWorkforceGovernance } from './ai-workforce-governance.server';

export * from './employee-master.server';
export * from './employment-lifecycle.server';
export * from './labor-policy-engine.server';
export * from './shift-scheduling-engine.server';
export * from './constraint-optimizer.server';
export * from './attendance-timesheet.server';
export * from './leave-management.server';
export * from './payroll-preparation.server';
export * from './training-skills-registry.server';
export * from './workplace-safety.server';
export * from './ai-workforce-supervisor.server';

export type { PayrollBatchStatus, PayrollInputLine } from './payroll-preparation.server';

// Export V2 modules
export * from './employee-trust-graph.server';
export * from './labor-policy-compiler.server';
export * from './staffing-digital-twin.server';
export * from './advanced-roster-optimizer.server';
export * from './shift-marketplace.server';
export * from './cross-property-exchange.server';
export * from './attendance-integrity-v2.server';
export * from './payroll-reconciliation-network.server';
export * from './tips-service-charges.server';
export * from './labor-cost-scenario-lab.server';
export * from './career-skills-studio.server';
export * from './confidential-hr-cases.server';
export * from './ai-workforce-governance.server';

/**
 * Resets all Phase 13 & Phase 13 V2 in-memory workforce service instances for isolated test executions.
 */
export function resetAllWorkforceServices(): void {
  // Phase 13 V1 resets
  employeeMasterService.reset();
  employmentLifecycleService.reset();
  laborPolicyEngine.reset();
  shiftSchedulingEngine.reset();
  constraintOptimizer.reset();
  attendanceTimesheetService.reset();
  leaveManagementService.reset();
  payrollPreparationService.reset();
  trainingSkillsRegistry.reset();
  workplaceSafetyService.reset();
  aiWorkforceSupervisor.reset();

  // Phase 13 V2 resets
  employeeTrustGraphService.reset();
  laborPolicyCompiler.reset();
  staffingDigitalTwin.reset();
  advancedRosterOptimizer.reset();
  shiftMarketplaceService.reset();
  crossPropertyExchangeService.reset();
  attendanceIntegrityV2.reset();
  payrollReconciliationNetwork.reset();
  tipsServiceCharges.reset();
  laborCostScenarioLab.reset();
  careerSkillsStudio.reset();
  confidentialHRCases.reset();
  aiWorkforceGovernance.reset();

  // Wire up lifecycle listeners (e.g. offboarding revokes sessions)
  employmentLifecycleService.registerSessionRevocationListener((empId) => {
    // Revoke any pending shifts or assignments
  });
}
