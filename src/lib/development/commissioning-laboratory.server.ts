/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Commissioning Laboratory & Physical Systems Testing OS
 *
 * Implements ASHRAE Guideline 0 / Standard 202 testing procedures, tolerance checks,
 * independent witness verification, and strict human certification boundaries (zero AI signoff).
 */

export interface CommissioningSystem {
  systemCode: string;
  name: string;
  category: 'LIFE_SAFETY' | 'ELECTRICAL' | 'HVAC' | 'VERTICAL_TRANSPORT' | 'TECHNOLOGY' | 'PLUMBING';
  isPrecheckComplete: boolean;
  status: 'PENDING_PRECHECK' | 'READY_FOR_TEST' | 'TESTING' | 'ACCEPTED' | 'FAILED';
}

export interface CommissioningTestRecord {
  testId: string;
  projectId: string;
  systemCode: string;
  testName: string;
  procedureVersion: string;
  measuredValues: Record<string, number | string>;
  acceptanceThresholds: Record<string, { min?: number; max?: number; expected?: string }>;
  result: 'PASSED' | 'FAILED' | 'RETEST_REQUIRED';
  witnessName: string;
  witnessRole: string;
  isAiCertified: boolean; // MUST ALWAYS BE FALSE
  failureReason?: string;
  executedAt: string;
}

export class CommissioningLaboratoryService {
  private systems = new Map<string, CommissioningSystem[]>(); // projectId -> systems
  private tests = new Map<string, CommissioningTestRecord[]>(); // projectId -> tests

  public registerSystem(projectId: string, system: CommissioningSystem): void {
    const list = this.systems.get(projectId) ?? [];
    list.push(system);
    this.systems.set(projectId, list);
  }

  public completePrecheck(projectId: string, systemCode: string): CommissioningSystem {
    const systems = this.systems.get(projectId) ?? [];
    const sys = systems.find((s) => s.systemCode === systemCode);
    if (!sys) throw new Error(`System ${systemCode} not found in project ${projectId}`);

    sys.isPrecheckComplete = true;
    sys.status = 'READY_FOR_TEST';
    return sys;
  }

  public executeTest(params: {
    projectId: string;
    systemCode: string;
    testName: string;
    procedureVersion: string;
    measuredValues: Record<string, number | string>;
    acceptanceThresholds: Record<string, { min?: number; max?: number; expected?: string }>;
    witnessName: string;
    witnessRole: string;
    isAiCertified?: boolean;
  }): CommissioningTestRecord {
    // CRITICAL LIFE-SAFETY GOVERNANCE: AI cannot certify physical commissioning!
    if (params.isAiCertified) {
      throw new Error('AI_CERTIFICATION_PROHIBITED: Physical equipment commissioning tests cannot be certified by AI or automated scripts. Qualified human witness required.');
    }

    const systems = this.systems.get(params.projectId) ?? [];
    const sys = systems.find((s) => s.systemCode === params.systemCode);
    if (!sys) throw new Error(`System ${params.systemCode} not registered in project ${params.projectId}`);

    if (!sys.isPrecheckComplete) {
      throw new Error(`MISSING_PRECHECK: System ${params.systemCode} precheck must be complete before running full commissioning test.`);
    }

    // Evaluate measured values against thresholds
    let hasFailed = false;
    let failureReason = '';

    for (const [key, thresh] of Object.entries(params.acceptanceThresholds)) {
      const actual = params.measuredValues[key];
      if (typeof actual === 'number') {
        if (thresh.min !== undefined && actual < thresh.min) {
          hasFailed = true;
          failureReason += `${key} (${actual}) was below minimum threshold (${thresh.min}). `;
        }
        if (thresh.max !== undefined && actual > thresh.max) {
          hasFailed = true;
          failureReason += `${key} (${actual}) exceeded maximum threshold (${thresh.max}). `;
        }
      } else if (thresh.expected !== undefined && actual !== thresh.expected) {
        hasFailed = true;
        failureReason += `${key} (${actual}) did not match expected string (${thresh.expected}). `;
      }
    }

    const testId = `com_${params.systemCode}_${Date.now()}`;
    const result: CommissioningTestRecord['result'] = hasFailed ? 'FAILED' : 'PASSED';

    const testRecord: CommissioningTestRecord = {
      testId,
      projectId: params.projectId,
      systemCode: params.systemCode,
      testName: params.testName,
      procedureVersion: params.procedureVersion,
      measuredValues: params.measuredValues,
      acceptanceThresholds: params.acceptanceThresholds,
      result,
      witnessName: params.witnessName,
      witnessRole: params.witnessRole,
      isAiCertified: false,
      failureReason: hasFailed ? failureReason.trim() : undefined,
      executedAt: new Date().toISOString(),
    };

    const projectTests = this.tests.get(params.projectId) ?? [];
    projectTests.push(testRecord);
    this.tests.set(params.projectId, projectTests);

    sys.status = hasFailed ? 'FAILED' : 'ACCEPTED';
    return testRecord;
  }

  public isSystemAccepted(projectId: string, systemCode: string): boolean {
    const tests = this.tests.get(projectId) ?? [];
    const sysTests = tests.filter((t) => t.systemCode === systemCode);
    if (sysTests.length === 0) return false;
    const latest = sysTests[sysTests.length - 1];
    return latest.result === 'PASSED';
  }

  public reset(): void {
    this.systems.clear();
    this.tests.clear();
  }
}

export const commissioningLaboratory = new CommissioningLaboratoryService();
