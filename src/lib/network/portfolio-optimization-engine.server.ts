import crypto from 'node:crypto';

export type OptimizationOutcome = 'FEASIBLE' | 'INFEASIBLE' | 'UNBOUNDED';

export interface HardConstraintRule {
  id: string;
  name: string;
  category: 'LEGAL' | 'LABOR' | 'INVENTORY' | 'CONSENT' | 'BUDGET';
  predicate: (input: OptimizationProblemInput) => { satisfied: boolean; violationReason?: string };
}

export interface OptimizationProblemInput {
  networkId: string;
  scenarioType: string;
  sourcePropertyId: string;
  candidatePropertyIds: string[];
  demandUnits: number; // e.g. rooms needed or staff needed
  budgetLimitUSD: number;
  estimatedCostUSD: number;
  availableCapacityUnits: number;
  hasIntercompanyAgreement: boolean;
  workerHasRequiredQualifications?: boolean;
  workerRestHoursBetweenShifts?: number;
  guestConsentProvided?: boolean;
  transitDistanceKm?: number;
}

export interface OptimizationEvaluationResult {
  scenarioId: string;
  outcome: OptimizationOutcome;
  objectiveScore: number;
  selectedOption?: {
    destinationPropertyId: string;
    allocatedUnits: number;
    estimatedCostUSD: number;
    estimatedTransitMinutes: number;
    requiredApprovers: string[];
  };
  violatedHardConstraints: string[];
  tradeoffs: Record<string, number | string>;
  isProductionMutation: false; // INVARIANT: SIMULATION NEVER WRITES LIVE STATE
}

export class PortfolioOptimizationEngineService {
  private scenarios = new Map<string, OptimizationEvaluationResult>();

  private defaultHardConstraints: HardConstraintRule[] = [
    {
      id: 'HC_LEGAL_AGREEMENT',
      name: 'Intercompany Legal Agreement Required',
      category: 'LEGAL',
      predicate: (input) => ({
        satisfied: input.hasIntercompanyAgreement,
        violationReason: 'No active intercompany agreement between participating legal entities.',
      }),
    },
    {
      id: 'HC_INVENTORY_CAPACITY',
      name: 'Physical Capacity Available',
      category: 'INVENTORY',
      predicate: (input) => ({
        satisfied: input.availableCapacityUnits >= input.demandUnits,
        violationReason: `Requested capacity (${input.demandUnits}) exceeds available physical inventory (${input.availableCapacityUnits}).`,
      }),
    },
    {
      id: 'HC_BUDGET_CEILING',
      name: 'Financial Budget Ceiling',
      category: 'BUDGET',
      predicate: (input) => ({
        satisfied: input.estimatedCostUSD <= input.budgetLimitUSD,
        violationReason: `Estimated cost ($${input.estimatedCostUSD}) exceeds budget ceiling ($${input.budgetLimitUSD}).`,
      }),
    },
    {
      id: 'HC_WORKER_QUALIFICATION',
      name: 'Mandatory Worker Qualification',
      category: 'LABOR',
      predicate: (input) => ({
        satisfied: input.workerHasRequiredQualifications !== false,
        violationReason: 'Staff member lacks verified mandatory certification for role.',
      }),
    },
    {
      id: 'HC_REST_PERIOD',
      name: 'Statutory Rest Period (11 Hours)',
      category: 'LABOR',
      predicate: (input) => ({
        satisfied: input.workerRestHoursBetweenShifts === undefined || input.workerRestHoursBetweenShifts >= 11,
        violationReason: `Rest period between consecutive shifts (${input.workerRestHoursBetweenShifts ?? 0}h) violates 11-hour statutory rest rule.`,
      }),
    },
    {
      id: 'HC_GUEST_CONSENT',
      name: 'Guest Consent for Transfer',
      category: 'CONSENT',
      predicate: (input) => ({
        satisfied: input.guestConsentProvided !== false,
        violationReason: 'Guest re-accommodation requires verified guest consent.',
      }),
    },
  ];

  public solve(input: OptimizationProblemInput): OptimizationEvaluationResult {
    const scenarioId = `scen_${crypto.randomUUID()}`;
    const violations: string[] = [];

    // Evaluate Hard Constraints
    for (const hc of this.defaultHardConstraints) {
      const res = hc.predicate(input);
      if (!res.satisfied && res.violationReason) {
        violations.push(res.violationReason);
      }
    }

    if (violations.length > 0) {
      const result: OptimizationEvaluationResult = {
        scenarioId,
        outcome: 'INFEASIBLE',
        objectiveScore: 0,
        violatedHardConstraints: violations,
        tradeoffs: {
          feasibility: 'INFEASIBLE',
          primaryBlocker: violations[0],
        },
        isProductionMutation: false,
      };
      this.scenarios.set(scenarioId, result);
      return result;
    }

    // Solve Soft Objectives (Linear cost-transit tradeoff)
    const transitDist = input.transitDistanceKm || 5;
    const transitMin = Math.round(transitDist * 2.5);
    const score = Number((1000 - input.estimatedCostUSD - transitMin * 10).toFixed(2));

    const result: OptimizationEvaluationResult = {
      scenarioId,
      outcome: 'FEASIBLE',
      objectiveScore: score,
      selectedOption: {
        destinationPropertyId: input.candidatePropertyIds[0] || 'hotel_b',
        allocatedUnits: input.demandUnits,
        estimatedCostUSD: input.estimatedCostUSD,
        estimatedTransitMinutes: transitMin,
        requiredApprovers: ['SourceGeneralManager', 'ReceivingGeneralManager', 'FinanceDirector'],
      },
      violatedHardConstraints: [],
      tradeoffs: {
        costEfficiency: `$${input.estimatedCostUSD}`,
        transitTime: `${transitMin} mins`,
        serviceDisruptionMinutesSaved: input.demandUnits * 45,
      },
      isProductionMutation: false,
    };

    this.scenarios.set(scenarioId, result);
    return result;
  }

  public getScenario(id: string): OptimizationEvaluationResult | undefined {
    return this.scenarios.get(id);
  }

  public clearAll(): void {
    this.scenarios.clear();
  }
}

export const portfolioOptimizationEngine = new PortfolioOptimizationEngineService();
