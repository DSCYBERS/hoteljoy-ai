/**
 * Phase 13: Labor Policy Engine (Policy-as-Code)
 * Effective-Dated Regional Statutory Rules, India 4 Labour Codes 2025 & Working-Time Limits
 */

export interface WorkforcePolicy {
  id: string;
  tenantId: string;
  jurisdiction: 'INDIA_LABOUR_CODES_2025' | 'EU_WORKING_TIME' | 'US_FLSA' | 'GLOBAL_HOSPITALITY_ILO172';
  legalReference: string;
  maxDailyHours: number;
  maxWeeklyHours: number;
  minRestIntervalHours: number;
  maxConsecutiveDays: number;
  mealBreakMinutes: number;
  mealBreakAfterHours: number;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveTo?: string;
  createdAt: string;
}

export interface PolicyValidationResult {
  isValid: boolean;
  violations: string[];
}

export class LaborPolicyEngineService {
  private policies: Map<string, WorkforcePolicy> = new Map();

  public reset(): void {
    this.policies.clear();
  }

  /**
   * Registers or updates an effective-dated workforce policy.
   */
  public registerPolicy(policy: Omit<WorkforcePolicy, 'id' | 'createdAt'>): WorkforcePolicy {
    const id = `pol_${policy.jurisdiction.toLowerCase()}_${policy.effectiveFrom}`;
    const fullPolicy: WorkforcePolicy = {
      ...policy,
      id,
      createdAt: new Date().toISOString(),
    };
    this.policies.set(`${policy.tenantId}:${policy.jurisdiction}`, fullPolicy);
    return fullPolicy;
  }

  public getPolicy(tenantId: string, jurisdiction: string): WorkforcePolicy | undefined {
    return this.policies.get(`${tenantId}:${jurisdiction}`);
  }

  /**
   * Validates a single shift length against the statutory daily limit.
   */
  public validateDailyHours(
    tenantId: string,
    jurisdiction: string,
    durationHours: number
  ): PolicyValidationResult {
    const policy = this.getPolicy(tenantId, jurisdiction);
    const maxDaily = policy?.maxDailyHours ?? 10.0;
    const violations: string[] = [];

    if (durationHours > maxDaily) {
      violations.push(
        `Statutory violation: Shift duration (${durationHours}h) exceeds maximum allowed daily hours (${maxDaily}h) under ${jurisdiction}`
      );
    }

    return {
      isValid: violations.length === 0,
      violations,
    };
  }

  /**
   * Validates rest interval between two consecutive shifts.
   */
  public validateRestInterval(
    tenantId: string,
    jurisdiction: string,
    previousShiftEndTime: string,
    nextShiftStartTime: string
  ): PolicyValidationResult {
    const policy = this.getPolicy(tenantId, jurisdiction);
    const minRest = policy?.minRestIntervalHours ?? 11.0;
    const violations: string[] = [];

    const prevEnd = new Date(previousShiftEndTime).getTime();
    const nextStart = new Date(nextShiftStartTime).getTime();
    const restHours = (nextStart - prevEnd) / (1000 * 3600);

    if (restHours < minRest) {
      violations.push(
        `Mandatory rest violation: Rest interval between shifts is ${restHours.toFixed(
          1
        )}h, which is less than statutory minimum (${minRest}h)`
      );
    }

    return {
      isValid: violations.length === 0,
      violations,
    };
  }

  /**
   * Validates consecutive working days (maximum 6 days without rest day).
   */
  public validateConsecutiveDays(
    tenantId: string,
    jurisdiction: string,
    consecutiveDaysWorked: number
  ): PolicyValidationResult {
    const policy = this.getPolicy(tenantId, jurisdiction);
    const maxDays = policy?.maxConsecutiveDays ?? 6;
    const violations: string[] = [];

    if (consecutiveDaysWorked > maxDays) {
      violations.push(
        `Weekly rest day violation: Employee scheduled for ${consecutiveDaysWorked} consecutive days; statutory limit is ${maxDays} days`
      );
    }

    return {
      isValid: violations.length === 0,
      violations,
    };
  }

  /**
   * Validates cumulative weekly working hours.
   */
  public validateWeeklyHours(
    tenantId: string,
    jurisdiction: string,
    cumulativeWeeklyHours: number
  ): PolicyValidationResult {
    const policy = this.getPolicy(tenantId, jurisdiction);
    const maxWeekly = policy?.maxWeeklyHours ?? 48.0;
    const violations: string[] = [];

    if (cumulativeWeeklyHours > maxWeekly) {
      violations.push(
        `Weekly work hours violation: Cumulative weekly hours (${cumulativeWeeklyHours}h) exceed statutory threshold (${maxWeekly}h)`
      );
    }

    return {
      isValid: violations.length === 0,
      violations,
    };
  }

  /**
   * Validates mandatory meal and rest breaks.
   */
  public validateMealBreaks(
    tenantId: string,
    jurisdiction: string,
    continuousHoursWorked: number,
    breakMinutesProvided: number
  ): PolicyValidationResult {
    const policy = this.getPolicy(tenantId, jurisdiction);
    const triggerHours = policy?.mealBreakAfterHours ?? 5.0;
    const minBreak = policy?.mealBreakMinutes ?? 30;
    const violations: string[] = [];

    if (continuousHoursWorked >= triggerHours && breakMinutesProvided < minBreak) {
      violations.push(
        `Meal break violation: ${breakMinutesProvided}m break provided after ${continuousHoursWorked}h continuous work; statutory minimum is ${minBreak}m after ${triggerHours}h`
      );
    }

    return {
      isValid: violations.length === 0,
      violations,
    };
  }
}

export const laborPolicyEngine = new LaborPolicyEngineService();
