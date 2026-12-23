/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Asset Management Tracker (Post-Closing Underwritten vs Actuals Variance)
 *
 * Compares operating actuals (RevPAR, GOP, NOI, DSCR) against original investment
 * underwriting models and raises early warning covenant breach triggers.
 */

export interface PeriodOperatingActuals {
  periodMonth: string; // e.g. "2026-03"
  roomCount: number;
  availableRooms: number;
  soldRooms: number;
  actualAdr: number;
  actualTotalRevenue: number;
  actualDepartmentalExpenses: number;
  actualUndistributedExpenses: number;
  actualManagementFees: number;
  actualFixedCharges: number;
  actualDebtService: number;
}

export interface OperatingVarianceAnalysis {
  dealId: string;
  propertyCode: string;
  periodMonth: string;
  // Underwritten expectations
  underwrittenRevPar: number;
  underwrittenNoi: number;
  underwrittenDscr: number;
  // Actuals
  actualOccupancyPct: number;
  actualAdr: number;
  actualRevPar: number;
  actualGop: number;
  actualNoi: number;
  actualDscr: number;
  // Variances
  revParVariancePct: number;
  noiVariancePct: number;
  dscrVariancePct: number;
  // Covenant monitoring
  dscrCovenantThreshold: number; // e.g. 1.25x
  isCovenantBreached: boolean;
  covenantHeadroom: number;
  warningFlags: string[];
  recordedAt: string;
}

export class AssetManagementTracker {
  private records: Map<string, OperatingVarianceAnalysis[]> = new Map(); // dealId -> monthly analyses

  public recordPeriodActuals(params: {
    dealId: string;
    propertyCode: string;
    actuals: PeriodOperatingActuals;
    underwrittenRevPar: number;
    underwrittenNoi: number;
    underwrittenDscr: number;
    dscrCovenantThreshold?: number; // defaults to 1.25x
  }): OperatingVarianceAnalysis {
    const { actuals } = params;
    const actualOccupancyPct = actuals.availableRooms > 0
      ? Math.round((actuals.soldRooms / actuals.availableRooms) * 1000) / 1000
      : 0;

    const actualRevPar = Math.round(actualOccupancyPct * actuals.actualAdr * 100) / 100;
    const actualGop = actuals.actualTotalRevenue - (actuals.actualDepartmentalExpenses + actuals.actualUndistributedExpenses);
    const actualNoi = actualGop - (actuals.actualManagementFees + actuals.actualFixedCharges);
    const actualDscr = actuals.actualDebtService > 0
      ? Math.round((actualNoi / actuals.actualDebtService) * 100) / 100
      : 99.9;

    const revParVariancePct = params.underwrittenRevPar > 0
      ? Math.round(((actualRevPar - params.underwrittenRevPar) / params.underwrittenRevPar) * 1000) / 1000
      : 0;

    const noiVariancePct = params.underwrittenNoi > 0
      ? Math.round(((actualNoi - params.underwrittenNoi) / params.underwrittenNoi) * 1000) / 1000
      : 0;

    const dscrVariancePct = params.underwrittenDscr > 0
      ? Math.round(((actualDscr - params.underwrittenDscr) / params.underwrittenDscr) * 1000) / 1000
      : 0;

    const covenantThreshold = params.dscrCovenantThreshold ?? 1.25;
    const isCovenantBreached = actualDscr < covenantThreshold;
    const covenantHeadroom = Math.round((actualDscr - covenantThreshold) * 100) / 100;

    const warningFlags: string[] = [];
    if (isCovenantBreached) {
      warningFlags.push(`CRITICAL: DSCR of ${actualDscr}x is below lender covenant threshold of ${covenantThreshold}x`);
    } else if (covenantHeadroom < 0.10) {
      warningFlags.push(`WARNING: Tight covenant headroom (${covenantHeadroom}x cushion over ${covenantThreshold}x threshold)`);
    }

    if (revParVariancePct < -0.10) {
      warningFlags.push(`RevPAR underperforming underwritten benchmark by ${(Math.abs(revParVariancePct) * 100).toFixed(1)}%`);
    }

    if (noiVariancePct < -0.12) {
      warningFlags.push(`NOI underperforming underwritten benchmark by ${(Math.abs(noiVariancePct) * 100).toFixed(1)}%`);
    }

    const analysis: OperatingVarianceAnalysis = {
      dealId: params.dealId,
      propertyCode: params.propertyCode,
      periodMonth: actuals.periodMonth,
      underwrittenRevPar: params.underwrittenRevPar,
      underwrittenNoi: params.underwrittenNoi,
      underwrittenDscr: params.underwrittenDscr,
      actualOccupancyPct,
      actualAdr: actuals.actualAdr,
      actualRevPar,
      actualGop,
      actualNoi,
      actualDscr,
      revParVariancePct,
      noiVariancePct,
      dscrVariancePct,
      dscrCovenantThreshold: covenantThreshold,
      isCovenantBreached,
      covenantHeadroom,
      warningFlags,
      recordedAt: new Date().toISOString(),
    };

    const existing = this.records.get(params.dealId) ?? [];
    existing.push(analysis);
    this.records.set(params.dealId, existing);

    return analysis;
  }

  public getDealHistory(dealId: string): OperatingVarianceAnalysis[] {
    return this.records.get(dealId) ?? [];
  }

  public reset(): void {
    this.records.clear();
  }
}

export const assetManagementTracker = new AssetManagementTracker();
