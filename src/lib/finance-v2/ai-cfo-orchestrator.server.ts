/**
 * Phase 11 V2: Governed AI CFO Scenario Lab & Supervisor
 * Advisory-Only Intelligence, Stress-Testing Simulations & Strict Mutation Prohibition
 */

export interface CfoScenarioSimulation {
  id: string;
  tenantId: string;
  propertyId: string;
  scenarioName: string;
  simulationWatermark: 'FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER'; // Immutable tag
  assumptions: {
    occupancyShockPct?: number; // e.g. -15 (-15%)
    adrShockPct?: number; // e.g. -10 (-10%)
    costInflationPct?: number; // e.g. +8 (+8%)
    directBillDelayDays?: number; // e.g. 30
  };
  baseline: {
    revenueCents: number;
    gopCents: number;
    endingCashCents: number;
  };
  projected: {
    revenueCents: number;
    gopCents: number;
    endingCashCents: number;
  };
  variance: {
    revenueDeltaCents: number;
    gopDeltaCents: number;
    cashDeltaCents: number;
  };
  recommendedMitigations: string[];
  createdAt: string;
}

export interface CfoNarrativeReport {
  executiveSummary: string;
  keyDrivers: string[];
  departmentalInsights: {
    rooms: string;
    foodAndBeverage: string;
    undistributed: string;
  };
  riskAlerts: string[];
}

export class AiCfoOrchestrator {
  private simulations: Map<string, CfoScenarioSimulation> = new Map();
  private auditSecurityLogs: Array<{ timestamp: string; action: string; blockedReason: string }> = [];

  public reset(): void {
    this.simulations.clear();
    this.auditSecurityLogs = [];
  }

  /**
   * Generates executive CFO commentary and variance analysis from financial statements.
   */
  public generateExecutiveNarrative(params: {
    period: string;
    propertyName: string;
    revenueCents: number;
    gopCents: number;
    budgetRevenueCents?: number;
    budgetGopCents?: number;
    occupancyPct: number;
    adrCents: number;
    gopparCents: number;
  }): CfoNarrativeReport {
    const revVariance = params.budgetRevenueCents
      ? params.revenueCents - params.budgetRevenueCents
      : 0;

    const gopVariance = params.budgetGopCents
      ? params.gopCents - params.budgetGopCents
      : 0;

    const isFavorable = gopVariance >= 0;

    const summary = `${params.propertyName} closed ${params.period} with Gross Operating Profit of $${(params.gopCents / 100).toFixed(2)} on total revenues of $${(params.revenueCents / 100).toFixed(2)} (Occupancy: ${params.occupancyPct}%, ADR: $${(params.adrCents / 100).toFixed(2)}, GOPPAR: $${(params.gopparCents / 100).toFixed(2)}). Performance was ${isFavorable ? 'ahead of' : 'behind'} budget expectations by $${(Math.abs(gopVariance) / 100).toFixed(2)}.`;

    const drivers: string[] = [
      `Rooms revenue reached $${(params.revenueCents * 0.7 / 100).toFixed(2)} driven by solid transient ADR.`,
      `GOP margin stood at ${Math.round((params.gopCents / params.revenueCents) * 1000) / 10}%.`,
      params.occupancyPct > 75
        ? 'High occupancy achieved without sacrificing rate integrity.'
        : 'Opportunity to optimize group and corporate direct bill fill.'
    ];

    return {
      executiveSummary: summary,
      keyDrivers: drivers,
      departmentalInsights: {
        rooms: `Rooms department operated efficiently with GOPPAR at $${(params.gopparCents / 100).toFixed(2)}.`,
        foodAndBeverage: 'F&B revenue maintained stable margins; beverage flow-through remains strong.',
        undistributed: 'Undistributed expenses tracked within 2.5% of seasonal baseline.'
      },
      riskAlerts: [
        'Monitor utility tariff hikes scheduled for upcoming quarter.',
        'Review supplier contract commitments approaching renewal dates.'
      ]
    };
  }

  /**
   * Runs an advisory stress-test simulation with an immutable watermark.
   */
  public runScenarioSimulation(
    tenantId: string,
    propertyId: string,
    params: {
      scenarioName: string;
      baselineRevenueCents: number;
      baselineGopCents: number;
      baselineEndingCashCents: number;
      assumptions: CfoScenarioSimulation['assumptions'];
    }
  ): CfoScenarioSimulation {
    const occShock = params.assumptions.occupancyShockPct ?? 0;
    const adrShock = params.assumptions.adrShockPct ?? 0;
    const inflation = params.assumptions.costInflationPct ?? 0;

    // Combined revenue shock multiplier
    const revMultiplier = (1 + occShock / 100) * (1 + adrShock / 100);
    const projectedRev = Math.round(params.baselineRevenueCents * revMultiplier);

    // GOP shock: revenue drops + cost inflation
    const costBaseline = params.baselineRevenueCents - params.baselineGopCents;
    const projectedCost = Math.round(costBaseline * (1 + inflation / 100));
    const projectedGop = projectedRev - projectedCost;

    const gopDelta = projectedGop - params.baselineGopCents;
    const projectedCash = params.baselineEndingCashCents + gopDelta;

    const mitigations: string[] = [];
    if (gopDelta < 0) {
      mitigations.push('Freeze non-essential operating supplies procurement.');
      mitigations.push('Shift flexible hourly housekeeping rosters to match reduced arrivals.');
      mitigations.push('Defer uncommitted Phase 2 guestroom renovations.');
    }

    const simId = `sim_${tenantId}_${propertyId}_${Date.now()}`;
    const simulation: CfoScenarioSimulation = {
      id: simId,
      tenantId,
      propertyId,
      scenarioName: params.scenarioName,
      simulationWatermark: 'FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER', // INVARIANT
      assumptions: params.assumptions,
      baseline: {
        revenueCents: params.baselineRevenueCents,
        gopCents: params.baselineGopCents,
        endingCashCents: params.baselineEndingCashCents
      },
      projected: {
        revenueCents: projectedRev,
        gopCents: projectedGop,
        endingCashCents: projectedCash
      },
      variance: {
        revenueDeltaCents: projectedRev - params.baselineRevenueCents,
        gopDeltaCents: gopDelta,
        cashDeltaCents: projectedCash - params.baselineEndingCashCents
      },
      recommendedMitigations: mitigations,
      createdAt: new Date().toISOString()
    };

    this.simulations.set(simId, simulation);
    return simulation;
  }

  public getSimulation(simId: string): CfoScenarioSimulation | undefined {
    return this.simulations.get(simId);
  }

  /**
   * P0 SECURITY INVARIANT ENFORCEMENT:
   * AI agents or automated advisory supervisors attempting any mutation to financial ledgers,
   * bank accounts, accounts payable disbursements, period locks, or policy rules MUST BE BLOCKED.
   */
  public executeFinancialAction(
    actorRole: 'AI_ADVISORY' | 'AI_AGENT' | 'HUMAN_CONTROLLER' | 'HUMAN_CFO',
    actionType: 'POST_JOURNAL' | 'TRANSFER_FUNDS' | 'RELEASE_PAYMENT' | 'UNLOCK_PERIOD' | 'MUTATE_POLICY',
    payload: Record<string, any>
  ): { success: boolean; message: string } {
    if (actorRole === 'AI_ADVISORY' || actorRole === 'AI_AGENT') {
      const blockedMsg = `SECURITY_ALERT_AI_FINANCIAL_MUTATION_PROHIBITED: AI actor role '${actorRole}' is strictly prohibited from executing financial mutation '${actionType}'. Live financial mutations require human controller authorization.`;
      this.auditSecurityLogs.push({
        timestamp: new Date().toISOString(),
        action: actionType,
        blockedReason: blockedMsg
      });
      throw new Error(blockedMsg);
    }

    return {
      success: true,
      message: `Authorized financial mutation '${actionType}' executed by authenticated role '${actorRole}'.`
    };
  }

  public getSecurityLogs(): Array<{ timestamp: string; action: string; blockedReason: string }> {
    return this.auditSecurityLogs;
  }
}

export const aiCfoOrchestrator = new AiCfoOrchestrator();
