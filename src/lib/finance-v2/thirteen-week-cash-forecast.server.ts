/**
 * Phase 11 V2: 13-Week Rolling Cash Flow Forecast & Working Capital Engine
 * Deterministic Weekly Cash Forecasting with Confidence Layering
 */

export interface CashFlowWeekItem {
  weekNumber: number; // 1 to 13
  startDate: string; // YYYY-MM-DD
  endDate: string;
  
  // Inflows
  confirmedInflowsCents: number; // Guaranteed deposits, cleared funds
  scheduledInflowsCents: number; // Corporate Direct Bill invoices due, OTA payouts
  estimatedInflowsCents: number; // Projected transient pickup
  totalInflowsCents: number;

  // Outflows
  confirmedOutflowsCents: number; // Executed payroll, debt service, rent
  scheduledOutflowsCents: number; // Approved AP payment proposals due
  estimatedOutflowsCents: number; // Variable operating supplies
  totalOutflowsCents: number;

  // Net & Balances
  netCashFlowCents: number;
  openingCashCents: number;
  closingCashCents: number;
}

export interface ThirteenWeekCashForecast {
  id: string;
  tenantId: string;
  propertyId: string;
  forecastDate: string;
  startingCashCents: number;
  minimumReserveCents: number;
  weeks: CashFlowWeekItem[];
  minimumCashPointCents: number;
  minimumCashWeek: number;
  liquidityHeadroomCents: number;
  deficitAlert: boolean;
  createdAt: string;
}

export interface WorkingCapitalMetrics {
  dsoDays: number; // Days Sales Outstanding
  dpoDays: number; // Days Payable Outstanding
  dioDays: number; // Days Inventory Outstanding
  operatingCycleDays: number; // DSO + DIO
  cashConversionCycleDays: number; // DSO + DIO - DPO
  arAging: {
    currentCents: number;
    days1To30Cents: number;
    days31To60Cents: number;
    days61To90Cents: number;
    days91To120Cents: number;
    days120PlusCents: number;
    totalArCents: number;
  };
  ceclExpectedCreditLossCents: number;
  writeOffRecommendations: Array<{ accountId: string; delinquentDays: number; amountCents: number }>;
}

export class ThirteenWeekCashForecastEngine {
  private forecasts: Map<string, ThirteenWeekCashForecast> = new Map();

  public reset(): void {
    this.forecasts.clear();
  }

  /**
   * Generates a 13-week cash flow projection based on starting bank balance and weekly data streams.
   */
  public generateForecast(
    tenantId: string,
    propertyId: string,
    params: {
      forecastDate: string; // YYYY-MM-DD
      startingCashCents: number;
      minimumReserveCents: number;
      weeklyStreams: Array<{
        weekNumber: number;
        startDate: string;
        endDate: string;
        confirmedInflowsCents?: number;
        scheduledInflowsCents?: number;
        estimatedInflowsCents?: number;
        confirmedOutflowsCents?: number;
        scheduledOutflowsCents?: number;
        estimatedOutflowsCents?: number;
      }>;
    }
  ): ThirteenWeekCashForecast {
    const forecastId = `cff_${tenantId}_${propertyId}_${params.forecastDate}_${Date.now()}`;
    let runningCash = params.startingCashCents;
    let minCash = runningCash;
    let minWeek = 1;

    const weeks: CashFlowWeekItem[] = [];

    for (let i = 1; i <= 13; i++) {
      const stream = params.weeklyStreams.find(s => s.weekNumber === i) || {
        weekNumber: i,
        startDate: `2026-W${i}`,
        endDate: `2026-W${i}-end`,
        confirmedInflowsCents: 0,
        scheduledInflowsCents: 0,
        estimatedInflowsCents: 0,
        confirmedOutflowsCents: 0,
        scheduledOutflowsCents: 0,
        estimatedOutflowsCents: 0
      };

      const cIn = stream.confirmedInflowsCents ?? 0;
      const sIn = stream.scheduledInflowsCents ?? 0;
      const eIn = stream.estimatedInflowsCents ?? 0;
      const totIn = cIn + sIn + eIn;

      const cOut = stream.confirmedOutflowsCents ?? 0;
      const sOut = stream.scheduledOutflowsCents ?? 0;
      const eOut = stream.estimatedOutflowsCents ?? 0;
      const totOut = cOut + sOut + eOut;

      const net = totIn - totOut;
      const opening = runningCash;
      const closing = opening + net;
      runningCash = closing;

      if (closing < minCash) {
        minCash = closing;
        minWeek = i;
      }

      weeks.push({
        weekNumber: i,
        startDate: stream.startDate,
        endDate: stream.endDate,
        confirmedInflowsCents: cIn,
        scheduledInflowsCents: sIn,
        estimatedInflowsCents: eIn,
        totalInflowsCents: totIn,
        confirmedOutflowsCents: cOut,
        scheduledOutflowsCents: sOut,
        estimatedOutflowsCents: eOut,
        totalOutflowsCents: totOut,
        netCashFlowCents: net,
        openingCashCents: opening,
        closingCashCents: closing
      });
    }

    const liquidityHeadroomCents = minCash - params.minimumReserveCents;
    const deficitAlert = minCash < params.minimumReserveCents;

    const forecast: ThirteenWeekCashForecast = {
      id: forecastId,
      tenantId,
      propertyId,
      forecastDate: params.forecastDate,
      startingCashCents: params.startingCashCents,
      minimumReserveCents: params.minimumReserveCents,
      weeks,
      minimumCashPointCents: minCash,
      minimumCashWeek: minWeek,
      liquidityHeadroomCents,
      deficitAlert,
      createdAt: new Date().toISOString()
    };

    this.forecasts.set(forecastId, forecast);
    return forecast;
  }

  public getForecast(forecastId: string): ThirteenWeekCashForecast | undefined {
    return this.forecasts.get(forecastId);
  }

  /**
   * Computes Working Capital KPIs and AR Aging with CECL credit loss calculation.
   */
  public computeWorkingCapital(params: {
    totalRevenueAnnualCents: number;
    costOfGoodsAnnualCents: number;
    averageArCents: number;
    averageApCents: number;
    averageInventoryCents: number;
    arAging: {
      currentCents: number;
      days1To30Cents: number;
      days31To60Cents: number;
      days61To90Cents: number;
      days91To120Cents: number;
      days120PlusCents: number;
    };
    lossMatrixBps?: {
      current: number;
      days1To30: number;
      days31To60: number;
      days61To90: number;
      days91To120: number;
      days120Plus: number;
    };
  }): WorkingCapitalMetrics {
    // Standard 365-day accounting year
    const dsoDays = params.totalRevenueAnnualCents > 0
      ? Math.round((params.averageArCents * 365) / params.totalRevenueAnnualCents)
      : 0;

    const dpoDays = params.costOfGoodsAnnualCents > 0
      ? Math.round((params.averageApCents * 365) / params.costOfGoodsAnnualCents)
      : 0;

    const dioDays = params.costOfGoodsAnnualCents > 0
      ? Math.round((params.averageInventoryCents * 365) / params.costOfGoodsAnnualCents)
      : 0;

    const operatingCycleDays = dsoDays + dioDays;
    const cashConversionCycleDays = operatingCycleDays - dpoDays;

    const totalArCents =
      params.arAging.currentCents +
      params.arAging.days1To30Cents +
      params.arAging.days31To60Cents +
      params.arAging.days61To90Cents +
      params.arAging.days91To120Cents +
      params.arAging.days120PlusCents;

    // CECL Loss Matrix
    const matrix = params.lossMatrixBps ?? {
      current: 50,      // 0.5%
      days1To30: 100,   // 1.0%
      days31To60: 250,  // 2.5%
      days61To90: 1000, // 10.0%
      days91To120: 2500,// 25.0%
      days120Plus: 6000 // 60.0%
    };

    const ceclLoss =
      Math.round((params.arAging.currentCents * matrix.current) / 10000) +
      Math.round((params.arAging.days1To30Cents * matrix.days1To30) / 10000) +
      Math.round((params.arAging.days31To60Cents * matrix.days31To60) / 10000) +
      Math.round((params.arAging.days61To90Cents * matrix.days61To90) / 10000) +
      Math.round((params.arAging.days91To120Cents * matrix.days91To120) / 10000) +
      Math.round((params.arAging.days120PlusCents * matrix.days120Plus) / 10000);

    const writeOffRecommendations: WorkingCapitalMetrics['writeOffRecommendations'] = [];
    if (params.arAging.days120PlusCents > 0) {
      writeOffRecommendations.push({
        accountId: 'DELINQUENT_CITY_LEDGER_OVER_180D',
        delinquentDays: 185,
        amountCents: params.arAging.days120PlusCents
      });
    }

    return {
      dsoDays,
      dpoDays,
      dioDays,
      operatingCycleDays,
      cashConversionCycleDays,
      arAging: {
        ...params.arAging,
        totalArCents
      },
      ceclExpectedCreditLossCents: ceclLoss,
      writeOffRecommendations
    };
  }
}

export const thirteenWeekCashForecastEngine = new ThirteenWeekCashForecastEngine();
