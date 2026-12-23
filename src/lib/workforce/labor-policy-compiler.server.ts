/**
 * Phase 13 V2: Versioned Labor Policy Engine & Deterministic Evaluator
 * Supports India Labour Codes (2025/2026), EU Working Time Directive & AI Act,
 * US FLSA, and ILO Convention 172.
 */

export interface VersionedWorkforcePolicy {
  id: string;
  tenantId: string;
  policyCode: string;
  jurisdiction: 'IN' | 'EU' | 'US_FLSA' | 'US_CA' | 'ILO_172' | 'GLOBAL';
  versionNumber: number;
  maxWeeklyHours: number; // e.g. 48.0
  minRestHoursBetweenShifts: number; // e.g. 12.0 in IN, 11.0 in EU
  maxConsecutiveDays: number; // e.g. 6
  overtimeMultiplier: number; // e.g. 2.0 in IN, 1.5 in US/EU
  effectiveFrom: string; // ISO
  effectiveTo?: string; // ISO
  allowMoonlighting: boolean; // false in India 2025/2026 Labour Codes
  nightShiftMaxHours?: number; // e.g. 8.0 in EU
  approvedBy?: string;
  createdAt: string;
}

export interface PolicyCheckResult {
  rule: string;
  result: 'PASS' | 'FAIL';
  reason?: string;
  isHardConstraint: boolean;
}

export interface PolicyEvaluationDecision {
  evaluationId: string;
  tenantId: string;
  employeeId: string;
  propertyId: string;
  proposedShiftId?: string;
  policyVersionId: string;
  decision: 'ALLOWED' | 'ALLOWED_WITH_REVIEW' | 'BLOCKED';
  checks: PolicyCheckResult[];
  nonWaivableHardViolations: string[];
  requiresHumanReview: boolean;
  publishable: boolean;
  evaluatedAt: string;
}

export class LaborPolicyCompilerService {
  private policyVersions: Map<string, VersionedWorkforcePolicy[]> = new Map(); // key: `${tenantId}:${policyCode}`
  private evaluations: Map<string, PolicyEvaluationDecision> = new Map();

  public reset(): void {
    this.policyVersions.clear();
    this.evaluations.clear();
  }

  public registerPolicyVersion(policy: VersionedWorkforcePolicy): void {
    const key = `${policy.tenantId}:${policy.policyCode}`;
    const list = this.policyVersions.get(key) || [];
    list.push(policy);
    list.sort((a, b) => a.versionNumber - b.versionNumber);
    this.policyVersions.set(key, list);
  }

  public getPolicyAt(tenantId: string, policyCode: string, timestamp: string): VersionedWorkforcePolicy | undefined {
    const key = `${tenantId}:${policyCode}`;
    const list = this.policyVersions.get(key) || [];
    const targetTime = new Date(timestamp).getTime();

    return list.find((p) => {
      const from = new Date(p.effectiveFrom).getTime();
      const to = p.effectiveTo ? new Date(p.effectiveTo).getTime() : Infinity;
      return targetTime >= from && targetTime < to;
    });
  }

  public evaluateShiftProposal(params: {
    evaluationId: string;
    tenantId: string;
    employeeId: string;
    propertyId: string;
    proposedShiftId?: string;
    proposedStart: string;
    proposedEnd: string;
    policyCode: string;
    priorShiftEnd?: string;
    accumulatedWeeklyHours?: number;
    consecutiveDaysWorked?: number;
    activeQualifications?: string[];
    requiredQualifications?: string[];
    isMoonlightingDetected?: boolean;
    accommodationRestrictions?: string[];
    isNightShift?: boolean;
  }): PolicyEvaluationDecision {
    const policy = this.getPolicyAt(params.tenantId, params.policyCode, params.proposedStart);
    const checks: PolicyCheckResult[] = [];
    const nonWaivableHardViolations: string[] = [];

    if (!policy) {
      return {
        evaluationId: params.evaluationId,
        tenantId: params.tenantId,
        employeeId: params.employeeId,
        propertyId: params.propertyId,
        proposedShiftId: params.proposedShiftId,
        policyVersionId: 'NONE',
        decision: 'BLOCKED',
        checks: [
          {
            rule: 'POLICY_EXISTENCE',
            result: 'FAIL',
            reason: `No active policy version found for code '${params.policyCode}' at timestamp ${params.proposedStart}`,
            isHardConstraint: true,
          },
        ],
        nonWaivableHardViolations: ['NO_ACTIVE_POLICY'],
        requiresHumanReview: true,
        publishable: false,
        evaluatedAt: new Date().toISOString(),
      };
    }

    const shiftDurationHours =
      (new Date(params.proposedEnd).getTime() - new Date(params.proposedStart).getTime()) / (1000 * 60 * 60);

    // 1. Mandatory Rest Period Check (Hard constraint)
    if (params.priorShiftEnd) {
      const restHours =
        (new Date(params.proposedStart).getTime() - new Date(params.priorShiftEnd).getTime()) / (1000 * 60 * 60);
      if (restHours < policy.minRestHoursBetweenShifts) {
        const reason = `Insufficient rest interval: ${restHours.toFixed(1)}h provided, policy requires ${policy.minRestHoursBetweenShifts.toFixed(1)}h`;
        checks.push({ rule: 'MINIMUM_REST', result: 'FAIL', reason, isHardConstraint: true });
        nonWaivableHardViolations.push(reason);
      } else {
        checks.push({ rule: 'MINIMUM_REST', result: 'PASS', isHardConstraint: true });
      }
    } else {
      checks.push({ rule: 'MINIMUM_REST', result: 'PASS', isHardConstraint: true });
    }

    // 2. Weekly Working Hours Cap (Hard constraint)
    const projectedWeeklyHours = (params.accumulatedWeeklyHours || 0) + shiftDurationHours;
    if (projectedWeeklyHours > policy.maxWeeklyHours) {
      const reason = `Weekly work hours ceiling breached: ${projectedWeeklyHours.toFixed(1)}h exceeds ${policy.maxWeeklyHours}h statutory cap`;
      checks.push({ rule: 'MAX_WEEKLY_HOURS', result: 'FAIL', reason, isHardConstraint: true });
      nonWaivableHardViolations.push(reason);
    } else {
      checks.push({ rule: 'MAX_WEEKLY_HOURS', result: 'PASS', isHardConstraint: true });
    }

    // 3. Consecutive Working Days Cap
    const days = params.consecutiveDaysWorked || 0;
    if (days >= policy.maxConsecutiveDays) {
      const reason = `Consecutive working days limit reached: ${days} days worked, max allowed is ${policy.maxConsecutiveDays}`;
      checks.push({ rule: 'MAX_CONSECUTIVE_DAYS', result: 'FAIL', reason, isHardConstraint: true });
      nonWaivableHardViolations.push(reason);
    } else {
      checks.push({ rule: 'MAX_CONSECUTIVE_DAYS', result: 'PASS', isHardConstraint: true });
    }

    // 4. Moonlighting Prohibition (India Labour Codes)
    if (!policy.allowMoonlighting && params.isMoonlightingDetected) {
      const reason = `Dual employment / moonlighting prohibited under applicable jurisdiction rules (${policy.jurisdiction})`;
      checks.push({ rule: 'DUAL_EMPLOYMENT_PROHIBITION', result: 'FAIL', reason, isHardConstraint: true });
      nonWaivableHardViolations.push(reason);
    }

    // 5. Qualification / Certification Gating
    if (params.requiredQualifications && params.requiredQualifications.length > 0) {
      const active = new Set(params.activeQualifications || []);
      const missing = params.requiredQualifications.filter((q) => !active.has(q));
      if (missing.length > 0) {
        const reason = `Missing mandatory task qualifications: ${missing.join(', ')}`;
        checks.push({ rule: 'ROLE_QUALIFICATION', result: 'FAIL', reason, isHardConstraint: true });
        nonWaivableHardViolations.push(reason);
      } else {
        checks.push({ rule: 'ROLE_QUALIFICATION', result: 'PASS', isHardConstraint: true });
      }
    }

    // 6. Night Shift Duration Cap (EU Working Time Directive)
    if (params.isNightShift && policy.nightShiftMaxHours && shiftDurationHours > policy.nightShiftMaxHours) {
      const reason = `Night shift duration (${shiftDurationHours.toFixed(1)}h) exceeds statutory limit (${policy.nightShiftMaxHours}h)`;
      checks.push({ rule: 'NIGHT_WORK_LIMIT', result: 'FAIL', reason, isHardConstraint: true });
      nonWaivableHardViolations.push(reason);
    }

    // 7. Operational Accommodations (e.g. NO_NIGHT_SHIFTS)
    if (params.accommodationRestrictions && params.accommodationRestrictions.length > 0) {
      if (params.isNightShift && params.accommodationRestrictions.includes('NO_NIGHT_SHIFTS')) {
        const reason = `Shift violates operational accommodation restriction: NO_NIGHT_SHIFTS`;
        checks.push({ rule: 'ACCOMMODATION_RESTRICTION', result: 'FAIL', reason, isHardConstraint: true });
        nonWaivableHardViolations.push(reason);
      }
    }

    const decision: 'ALLOWED' | 'BLOCKED' = nonWaivableHardViolations.length > 0 ? 'BLOCKED' : 'ALLOWED';

    const result: PolicyEvaluationDecision = {
      evaluationId: params.evaluationId,
      tenantId: params.tenantId,
      employeeId: params.employeeId,
      propertyId: params.propertyId,
      proposedShiftId: params.proposedShiftId,
      policyVersionId: policy.id,
      decision,
      checks,
      nonWaivableHardViolations,
      requiresHumanReview: decision === 'BLOCKED',
      publishable: decision === 'ALLOWED',
      evaluatedAt: new Date().toISOString(),
    };

    this.evaluations.set(params.evaluationId, result);
    return result;
  }

  public getEvaluation(evaluationId: string): PolicyEvaluationDecision | undefined {
    return this.evaluations.get(evaluationId);
  }
}

export const laborPolicyCompiler = new LaborPolicyCompilerService();
