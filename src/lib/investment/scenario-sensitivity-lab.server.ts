/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Scenario & Sensitivity Lab
 *
 * Deterministic multi-scenario modeling (Base, Downside, Upside, Rate Shock),
 * 2-Dimensional sensitivity matrix (Cap Rate vs RevPAR), and Breakeven Occupancy.
 */

import { financialUnderwritingEngine, UnderwritingAssumptions, UnderwritingModelOutput } from './financial-underwriting-engine.server';

export interface ScenarioDefinition {
  scenarioName: 'BASE_CASE' | 'DOWNSIDE' | 'UPSIDE' | 'RATE_SHOCK' | 'SEVERE_RECESSION';
  occupancyDeltaPct: number; // e.g. -0.10 for -10% occupancy
  adrDeltaPct: number; // e.g. -0.05 for -5% ADR
  interestRateDeltaBps: number; // e.g. +150 for +150 bps interest rate hike
  exitCapRateDeltaBps: number; // e.g. +75 for +75 bps cap rate expansion
  operatingExpenseInflationDeltaPct: number; // e.g. +0.02 for +2% inflation
}

export interface ScenarioComparisonOutput {
  dealId: string;
  baseCase: UnderwritingModelOutput;
  scenarios: {
    name: string;
    leveragedIrr: number | 'NOT_CALCULABLE';
    equityMultiple: number;
    year1Dscr: number;
    npv: number;
    peakCapitalRequirement: number;
  }[];
  breakevenOccupancyPct: number; // Occupancy required for DSCR = 1.00x
  matrix2D: {
    rowRevParDeltaPcts: number[]; // e.g. [-0.15, -0.10, 0, 0.10, 0.15]
    colExitCapRates: number[]; // e.g. [0.065, 0.070, 0.075, 0.080, 0.085]
    irrGrid: (number | 'NOT_CALCULABLE')[][]; // rows x cols
    equityMultipleGrid: number[][]; // rows x cols
  };
  calculatedAt: string;
}

export class ScenarioSensitivityLab {
  /**
   * Run comprehensive stress test suite across standard macroeconomic scenarios
   */
  public runScenarioSuite(
    dealId: string,
    baseAssumptions: UnderwritingAssumptions
  ): ScenarioComparisonOutput {
    // 1. Run Base Case
    const baseOutput = financialUnderwritingEngine.calculateModel(baseAssumptions);

    // 2. Standard Scenarios
    const scenarioDefinitions: ScenarioDefinition[] = [
      {
        scenarioName: 'UPSIDE',
        occupancyDeltaPct: 0.05,
        adrDeltaPct: 0.08,
        interestRateDeltaBps: -50,
        exitCapRateDeltaBps: -50,
        operatingExpenseInflationDeltaPct: 0,
      },
      {
        scenarioName: 'DOWNSIDE',
        occupancyDeltaPct: -0.08,
        adrDeltaPct: -0.06,
        interestRateDeltaBps: 100,
        exitCapRateDeltaBps: 75,
        operatingExpenseInflationDeltaPct: 0.03,
      },
      {
        scenarioName: 'RATE_SHOCK',
        occupancyDeltaPct: -0.02,
        adrDeltaPct: 0,
        interestRateDeltaBps: 250,
        exitCapRateDeltaBps: 100,
        operatingExpenseInflationDeltaPct: 0.02,
      },
      {
        scenarioName: 'SEVERE_RECESSION',
        occupancyDeltaPct: -0.18,
        adrDeltaPct: -0.15,
        interestRateDeltaBps: 150,
        exitCapRateDeltaBps: 150,
        operatingExpenseInflationDeltaPct: 0.04,
      },
    ];

    const scenariosResults = [
      {
        name: 'BASE_CASE',
        leveragedIrr: baseOutput.leveragedIrr,
        equityMultiple: baseOutput.equityMultiple,
        year1Dscr: baseOutput.forecastYears[0]?.dscr ?? 0,
        npv: baseOutput.npv,
        peakCapitalRequirement: baseOutput.totalRequiredEquity,
      },
    ];

    for (const sc of scenarioDefinitions) {
      const stressedAssumptions: UnderwritingAssumptions = {
        ...baseAssumptions,
        stabilizedOccupancy: Math.max(0.20, Math.min(0.95, baseAssumptions.stabilizedOccupancy + sc.occupancyDeltaPct)),
        baselineAdr: Math.round(baseAssumptions.baselineAdr * (1 + sc.adrDeltaPct)),
        debtFinancing: baseAssumptions.debtFinancing
          ? {
              ...baseAssumptions.debtFinancing,
              annualInterestRate: baseAssumptions.debtFinancing.annualInterestRate + sc.interestRateDeltaBps / 10000,
            }
          : undefined,
        exitCapRate: baseAssumptions.exitCapRate + sc.exitCapRateDeltaBps / 10000,
        annualInflationRate: baseAssumptions.annualInflationRate + sc.operatingExpenseInflationDeltaPct,
      };

      const out = financialUnderwritingEngine.calculateModel(stressedAssumptions);
      scenariosResults.push({
        name: sc.scenarioName,
        leveragedIrr: out.leveragedIrr,
        equityMultiple: out.equityMultiple,
        year1Dscr: out.forecastYears[0]?.dscr ?? 0,
        npv: out.npv,
        peakCapitalRequirement: out.totalRequiredEquity,
      });
    }

    // 3. Compute Breakeven Occupancy (where Year 1 NOI equals Annual Debt Service)
    const year1DebtService = baseOutput.forecastYears[0]?.debtService ?? 0;
    let breakevenOccupancy = 0.35; // baseline fallback
    if (year1DebtService > 0) {
      // Find occupancy that produces NOI >= debt service by iterating
      for (let occ = 0.10; occ <= 0.95; occ += 0.01) {
        const testAssumptions: UnderwritingAssumptions = {
          ...baseAssumptions,
          stabilizedOccupancy: occ,
          yearsToStabilization: 0,
        };
        const testOut = financialUnderwritingEngine.calculateModel(testAssumptions);
        const y1Noi = testOut.forecastYears[0]?.netOperatingIncome ?? 0;
        if (y1Noi >= year1DebtService) {
          breakevenOccupancy = Math.round(occ * 1000) / 1000;
          break;
        }
      }
    }

    // 4. Compute 2D Sensitivity Matrix: RevPAR delta (-15%, -10%, 0, +10%, +15%) vs Exit Cap Rate (-100bps, -50bps, base, +50bps, +100bps)
    const rowRevParDeltaPcts = [-0.15, -0.10, 0, 0.10, 0.15];
    const baseExitCap = baseAssumptions.exitCapRate;
    const colExitCapRates = [
      Math.max(0.04, Math.round((baseExitCap - 0.010) * 1000) / 1000),
      Math.max(0.045, Math.round((baseExitCap - 0.005) * 1000) / 1000),
      Math.round(baseExitCap * 1000) / 1000,
      Math.round((baseExitCap + 0.005) * 1000) / 1000,
      Math.round((baseExitCap + 0.010) * 1000) / 1000,
    ];

    const irrGrid: (number | 'NOT_CALCULABLE')[][] = [];
    const equityMultipleGrid: number[][] = [];

    for (const revDelta of rowRevParDeltaPcts) {
      const rowIrr: (number | 'NOT_CALCULABLE')[] = [];
      const rowEm: number[] = [];

      for (const capRate of colExitCapRates) {
        const gridAssumptions: UnderwritingAssumptions = {
          ...baseAssumptions,
          baselineAdr: Math.round(baseAssumptions.baselineAdr * (1 + revDelta)),
          exitCapRate: capRate,
        };
        const gridOut = financialUnderwritingEngine.calculateModel(gridAssumptions);
        rowIrr.push(gridOut.leveragedIrr);
        rowEm.push(gridOut.equityMultiple);
      }
      irrGrid.push(rowIrr);
      equityMultipleGrid.push(rowEm);
    }

    return {
      dealId,
      baseCase: baseOutput,
      scenarios: scenariosResults,
      breakevenOccupancyPct: breakevenOccupancy,
      matrix2D: {
        rowRevParDeltaPcts,
        colExitCapRates,
        irrGrid,
        equityMultipleGrid,
      },
      calculatedAt: new Date().toISOString(),
    };
  }
}

export const scenarioSensitivityLab = new ScenarioSensitivityLab();
