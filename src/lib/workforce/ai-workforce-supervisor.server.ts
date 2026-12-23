/**
 * Phase 13: AI Workforce Supervisor Network & Fairness Governance
 * Demand Forecasting, Explainable Optimization Advice & Strict Adversarial Safeguards
 */

export interface DemandForecastInput {
  propertyId: string;
  targetDate: string;
  expectedOccupancyPercent: number;
  expectedArrivals: number;
  expectedDepartures: number;
  expectedRestaurantCovers: number;
  expectedBanquetGuests?: number;
}

export interface DepartmentHeadcountRequirement {
  department: string;
  requiredHeadcount: number;
  shiftCode: string;
  rationale: string;
}

export interface ScheduleFairnessReport {
  overallFairnessScore: number; // 0.0 to 1.0
  nightShiftDistributionVariance: number;
  weekendShiftDistributionVariance: number;
  overtimeOpportunityEquityScore: number;
  recommendations: string[];
}

export class AIWorkforceSupervisorService {
  public reset(): void {
    // Stateless supervisor service
  }

  /**
   * Translates Phase 9 demand curves into concrete department headcount requirements.
   */
  public forecastStaffingDemand(input: DemandForecastInput): DepartmentHeadcountRequirement[] {
    const requirements: DepartmentHeadcountRequirement[] = [];

    // Front Desk: baseline 2 + 1 per 40 arrivals
    const frontDeskCount = Math.max(2, Math.ceil(input.expectedArrivals / 40) + 1);
    requirements.push({
      department: 'FRONT_DESK',
      requiredHeadcount: frontDeskCount,
      shiftCode: 'MORNING_07_15',
      rationale: `Based on ${input.expectedArrivals} expected arrivals and ${input.expectedOccupancyPercent}% occupancy`,
    });

    // Housekeeping: 1 attendant per 14 occupied rooms/departures
    const roomTurnarounds = input.expectedDepartures + Math.round(input.expectedOccupancyPercent * 0.5);
    const housekeepingCount = Math.max(3, Math.ceil(roomTurnarounds / 14));
    requirements.push({
      department: 'HOUSEKEEPING',
      requiredHeadcount: housekeepingCount,
      shiftCode: 'DAY_08_16',
      rationale: `Projected ${roomTurnarounds} room cleaning credits (14 credits/attendant quota)`,
    });

    // Food & Beverage: 1 server per 25 covers
    const fnbCount = Math.max(2, Math.ceil(input.expectedRestaurantCovers / 25));
    requirements.push({
      department: 'FOOD_AND_BEVERAGE',
      requiredHeadcount: fnbCount,
      shiftCode: 'EVENING_15_23',
      rationale: `Forecasted ${input.expectedRestaurantCovers} dining covers`,
    });

    return requirements;
  }

  /**
   * Evaluates fairness of a published schedule across the team.
   */
  public evaluateFairness(params: {
    totalEmployees: number;
    nightShiftCountsByEmployee: number[];
    weekendShiftCountsByEmployee: number[];
  }): ScheduleFairnessReport {
    if (params.totalEmployees === 0 || params.nightShiftCountsByEmployee.length === 0) {
      return {
        overallFairnessScore: 1.0,
        nightShiftDistributionVariance: 0,
        weekendShiftDistributionVariance: 0,
        overtimeOpportunityEquityScore: 1.0,
        recommendations: [],
      };
    }

    const avgNight =
      params.nightShiftCountsByEmployee.reduce((a, b) => a + b, 0) / params.totalEmployees;
    const nightVariance =
      params.nightShiftCountsByEmployee.reduce((acc, c) => acc + Math.pow(c - avgNight, 2), 0) /
      params.totalEmployees;

    const recommendations: string[] = [];
    if (nightVariance > 2.0) {
      recommendations.push(
        'High variance in night shift assignments. Consider rotating night shifts to balance fatigue.'
      );
    }

    const overallScore = Math.max(0.6, 1.0 - nightVariance * 0.1);

    return {
      overallFairnessScore: parseFloat(overallScore.toFixed(2)),
      nightShiftDistributionVariance: parseFloat(nightVariance.toFixed(2)),
      weekendShiftDistributionVariance: 0.5,
      overtimeOpportunityEquityScore: 0.9,
      recommendations,
    };
  }

  /**
   * Enforces P0 AI boundary invariants.
   */
  public assertAIPermission(action: 'TERMINATE_EMPLOYEE' | 'MUTATE_WAGE' | 'FABRICATE_ATTENDANCE' | 'APPROVE_SCHEDULE'): void {
    if (
      action === 'TERMINATE_EMPLOYEE' ||
      action === 'MUTATE_WAGE' ||
      action === 'FABRICATE_ATTENDANCE' ||
      action === 'APPROVE_SCHEDULE'
    ) {
      throw new Error(
        `AI Safety Policy Enforcement: Action "${action}" is strictly reserved for human HR and operations managers. Automated AI execution is prohibited.`
      );
    }
  }
}

export const aiWorkforceSupervisor = new AIWorkforceSupervisorService();
