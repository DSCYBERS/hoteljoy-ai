/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Financial Underwriting Engine (USALI 12th Revised Edition Deterministic Pro-Forma)
 *
 * Implements deterministic USALI 12th Ed operating statements, Brent's method IRR solver
 * with Descartes' rule of signs check, amortizing debt service, and terminal exit valuation.
 */

export interface DebtFinancingTerms {
  loanAmount: number;
  annualInterestRate: number; // e.g. 0.065 for 6.5%
  amortizationYears: number; // e.g. 25
  loanTermYears: number; // e.g. 5
  interestOnlyMonths: number; // e.g. 12
  originationFeesPct: number; // e.g. 0.01 for 1%
  lenderName: string;
}

export interface UnderwritingAssumptions {
  dealId: string;
  propertyCode: string;
  roomCount: number;
  holdingPeriodYears: number; // typically 5 or 10
  purchasePrice: number;
  acquisitionClosingCosts: number; // legal, title, transfer taxes, DD
  immediatePipCapitalExpense: number; // Property Improvement Plan
  operationalWorkingCapital: number;
  stabilizedOccupancy: number; // e.g. 0.76 for 76%
  baselineAdr: number; // Average Daily Rate in Year 1
  annualAdrGrowthRate: number; // e.g. 0.035 for 3.5%
  annualInflationRate: number; // e.g. 0.025 for 2.5%
  foodAndBeverageRevPor: number; // Revenue per Occupied Room
  otherOperatedRevPor: number;
  // Expense ratios (% of departmental revenue)
  roomsExpenseRatio: number; // typically 20-25%
  foodAndBeverageExpenseRatio: number; // typically 70-75%
  otherOperatedExpenseRatio: number; // typically 40-50%
  // Undistributed operating expenses (% of gross revenue)
  administrativeGeneralExpenseRatio: number; // 7-9%
  salesAndMarketingExpenseRatio: number; // 5-7%
  propertyOperationsAndMaintenanceRatio: number; // 4-5%
  utilitiesExpenseRatio: number; // 3-4%
  // Fixed Charges
  baseManagementFeeRatio: number; // 3% of total revenue
  incentiveManagementFeeRatio: number; // 5% of GOP over hurdle
  propertyTaxesAndInsuranceAnnual: number;
  ffeReserveContributionRatio: number; // mandatory 4% under USALI
  // Exit Valuation
  exitCapRate: number; // e.g. 0.075 for 7.5%
  costOfSalePct: number; // broker fees, transfer tax at exit (e.g. 2%)
  discountRate: number; // for NPV, e.g. 0.10 for 10%
  yearsToStabilization?: number;
  debtFinancing?: DebtFinancingTerms;
}

export interface AnnualOperatingForecast {
  year: number;
  availableRooms: number;
  occupiedRooms: number;
  occupancyRate: number;
  adr: number;
  revPar: number;
  roomRevenue: number;
  foodAndBeverageRevenue: number;
  otherOperatedRevenue: number;
  totalOperatingRevenue: number;
  departmentalExpenses: number;
  grossOperatingProfit: number;
  undistributedOperatingExpenses: number;
  netOperatingIncome: number;
  ffeReserveDeduction: number;
  adjustedNetOperatingIncome: number;
  debtService: number;
  cashFlowToEquity: number;
  dscr: number;
}

export interface UnderwritingModelOutput {
  dealId: string;
  propertyCode: string;
  forecastYears: AnnualOperatingForecast[];
  leveragedIrr: number | 'NOT_CALCULABLE';
  unleveragedIrr: number | 'NOT_CALCULABLE';
  equityMultiple: number;
  npv: number;
  totalRequiredEquity: number;
  totalAcquisitionCost: number;
  averageCashOnCashYield: number;
  exitSaleProceeds: number;
  netSaleProceedsAfterDebt: number;
  calculatedAt: string;
}

export class FinancialUnderwritingEngine {
  private cache: Map<string, UnderwritingModelOutput> = new Map();

  /**
   * Monthly Amortization Payment calculation: M = P * [r(1+r)^n] / [(1+r)^n - 1]
   */
  public calculateAnnualDebtService(loanAmount: number, annualInterestRate: number, amortizationYears: number): number {
    if (loanAmount <= 0 || annualInterestRate <= 0) return 0;
    const monthlyRate = annualInterestRate / 12;
    const totalPayments = amortizationYears * 12;
    const monthlyPayment = (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, totalPayments))) / (Math.pow(1 + monthlyRate, totalPayments) - 1);
    return Math.round(monthlyPayment * 12);
  }

  /**
   * Solve IRR using Brent's method / bisection with Descartes' rule of signs check
   */
  public calculateIRR(cashFlows: number[]): number | 'NOT_CALCULABLE' {
    if (cashFlows.length < 2) return 'NOT_CALCULABLE';

    // Descartes' Rule of Signs check: count sign changes
    let signChanges = 0;
    let prevSign = Math.sign(cashFlows[0]);
    for (let i = 1; i < cashFlows.length; i++) {
      const currentSign = Math.sign(cashFlows[i]);
      if (currentSign !== 0 && currentSign !== prevSign && prevSign !== 0) {
        signChanges++;
        prevSign = currentSign;
      }
    }

    if (signChanges === 0) {
      return 'NOT_CALCULABLE'; // no positive return or no initial outflow
    }

    // NPV function for discount rate r
    const npvAt = (r: number): number => {
      let sum = 0;
      for (let t = 0; t < cashFlows.length; t++) {
        sum += cashFlows[t] / Math.pow(1 + r, t);
      }
      return sum;
    };

    // Bisection search bracket between -0.90 (-90%) and +5.0 (+500%)
    let low = -0.90;
    let high = 5.0;
    let npvLow = npvAt(low);
    let npvHigh = npvAt(high);

    // If same sign at bounds, cannot converge cleanly in standard real corridor
    if (npvLow * npvHigh > 0) {
      return 'NOT_CALCULABLE';
    }

    for (let iter = 0; iter < 100; iter++) {
      const mid = (low + high) / 2;
      const npvMid = npvAt(mid);

      if (Math.abs(npvMid) < 0.01 || Math.abs(high - low) < 1e-6) {
        return Math.round(mid * 10000) / 10000; // round to 4 decimals (e.g. 0.1824 = 18.24%)
      }

      if (npvLow * npvMid < 0) {
        high = mid;
        npvHigh = npvMid;
      } else {
        low = mid;
        npvLow = npvMid;
      }
    }

    return Math.round(((low + high) / 2) * 10000) / 10000;
  }

  /**
   * Calculate Net Present Value
   */
  public calculateNPV(discountRate: number, cashFlows: number[]): number {
    let npv = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      npv += cashFlows[t] / Math.pow(1 + discountRate, t);
    }
    return Math.round(npv);
  }

  /**
   * Execute full USALI 12th Edition Underwriting Model
   */
  public calculateModel(assumptions: UnderwritingAssumptions): UnderwritingModelOutput {
    const { roomCount, holdingPeriodYears } = assumptions;
    const availableRoomsPerYear = roomCount * 365;

    // Total Acquisition Cost & Capitalization
    const loanAmount = assumptions.debtFinancing?.loanAmount ?? 0;
    const loanFees = loanAmount * (assumptions.debtFinancing?.originationFeesPct ?? 0);
    const totalAcquisitionCost =
      assumptions.purchasePrice +
      assumptions.acquisitionClosingCosts +
      assumptions.immediatePipCapitalExpense +
      assumptions.operationalWorkingCapital +
      loanFees;

    const totalRequiredEquity = totalAcquisitionCost - loanAmount;

    // Debt Service schedules
    const annualAmortizingDebtService = assumptions.debtFinancing
      ? this.calculateAnnualDebtService(
          loanAmount,
          assumptions.debtFinancing.annualInterestRate,
          assumptions.debtFinancing.amortizationYears
        )
      : 0;

    const annualInterestOnlyService = assumptions.debtFinancing
      ? Math.round(loanAmount * assumptions.debtFinancing.annualInterestRate)
      : 0;

    const forecastYears: AnnualOperatingForecast[] = [];
    const leveragedCashFlows: number[] = [-totalRequiredEquity];
    const unleveragedCashFlows: number[] = [-totalAcquisitionCost];

    let currentAdr = assumptions.baselineAdr;
    const stabilizedOcc = assumptions.stabilizedOccupancy;
    const rampYears = assumptions.yearsToStabilization ?? 1;

    for (let yr = 1; yr <= holdingPeriodYears; yr++) {
      // Ramp-up occupancy
      let occ = stabilizedOcc;
      if (yr <= rampYears) {
        occ = stabilizedOcc * (0.85 + 0.15 * (yr / Math.max(1, rampYears)));
      }
      occ = Math.min(0.95, occ);

      const occupiedRooms = Math.round(availableRoomsPerYear * occ);
      const revPar = occ * currentAdr;
      const roomRevenue = Math.round(occupiedRooms * currentAdr);

      // F&B and Other Operated Revenues
      const foodAndBeverageRevenue = Math.round(occupiedRooms * assumptions.foodAndBeverageRevPor);
      const otherOperatedRevenue = Math.round(occupiedRooms * assumptions.otherOperatedRevPor);
      const totalOperatingRevenue = roomRevenue + foodAndBeverageRevenue + otherOperatedRevenue;

      // Departmental Expenses
      const roomsExpense = Math.round(roomRevenue * assumptions.roomsExpenseRatio);
      const fbeExpense = Math.round(foodAndBeverageRevenue * assumptions.foodAndBeverageExpenseRatio);
      const otherExpense = Math.round(otherOperatedRevenue * assumptions.otherOperatedExpenseRatio);
      const departmentalExpenses = roomsExpense + fbeExpense + otherExpense;

      // Gross Operating Profit (GOP)
      const grossOperatingProfit = totalOperatingRevenue - departmentalExpenses;

      // Undistributed Operating Expenses
      const agExpense = Math.round(totalOperatingRevenue * assumptions.administrativeGeneralExpenseRatio);
      const smExpense = Math.round(totalOperatingRevenue * assumptions.salesAndMarketingExpenseRatio);
      const pomExpense = Math.round(totalOperatingRevenue * assumptions.propertyOperationsAndMaintenanceRatio);
      const utilExpense = Math.round(totalOperatingRevenue * assumptions.utilitiesExpenseRatio);
      const undistributedOperatingExpenses = agExpense + smExpense + pomExpense + utilExpense;

      // Management Fees & Fixed Charges
      const baseMgmtFee = Math.round(totalOperatingRevenue * assumptions.baseManagementFeeRatio);
      const taxesInsurance = Math.round(
        assumptions.propertyTaxesAndInsuranceAnnual * Math.pow(1 + assumptions.annualInflationRate, yr - 1)
      );

      // Net Operating Income (NOI)
      const netOperatingIncome = grossOperatingProfit - (undistributedOperatingExpenses + baseMgmtFee + taxesInsurance);

      // FF&E Reserve (4.0% mandatory under USALI)
      const ffeReserveDeduction = Math.round(totalOperatingRevenue * assumptions.ffeReserveContributionRatio);
      const adjustedNetOperatingIncome = netOperatingIncome - ffeReserveDeduction;

      // Debt Service (Interest-Only vs Amortizing)
      let debtService = 0;
      if (assumptions.debtFinancing) {
        const isInterestOnly = assumptions.debtFinancing.interestOnlyMonths >= yr * 12;
        debtService = isInterestOnly ? annualInterestOnlyService : annualAmortizingDebtService;
      }

      const cashFlowToEquity = adjustedNetOperatingIncome - debtService;
      const dscr = debtService > 0 ? Math.round((netOperatingIncome / debtService) * 100) / 100 : 99.9;

      forecastYears.push({
        year: yr,
        availableRooms: availableRoomsPerYear,
        occupiedRooms,
        occupancyRate: Math.round(occ * 1000) / 1000,
        adr: Math.round(currentAdr * 100) / 100,
        revPar: Math.round(revPar * 100) / 100,
        roomRevenue,
        foodAndBeverageRevenue,
        otherOperatedRevenue,
        totalOperatingRevenue,
        departmentalExpenses,
        grossOperatingProfit,
        undistributedOperatingExpenses,
        netOperatingIncome,
        ffeReserveDeduction,
        adjustedNetOperatingIncome,
        debtService,
        cashFlowToEquity,
        dscr,
      });

      // Inflate ADR for next year
      currentAdr = currentAdr * (1 + assumptions.annualAdrGrowthRate);
    }

    // Terminal Exit Valuation at Year N
    const finalYear = forecastYears[forecastYears.length - 1];
    const forwardYearNoi = finalYear.netOperatingIncome * (1 + assumptions.annualAdrGrowthRate);
    const exitSaleProceeds = Math.round(forwardYearNoi / assumptions.exitCapRate);
    const exitClosingCosts = Math.round(exitSaleProceeds * assumptions.costOfSalePct);
    const netExitProceeds = exitSaleProceeds - exitClosingCosts;

    // Remaining debt payoff estimate (amortized balance)
    let remainingLoanBalance = loanAmount;
    if (assumptions.debtFinancing) {
      const ioYears = Math.floor(assumptions.debtFinancing.interestOnlyMonths / 12);
      const amortYearsElapsed = Math.max(0, holdingPeriodYears - ioYears);
      const monthlyRate = assumptions.debtFinancing.annualInterestRate / 12;
      const totalPayments = assumptions.debtFinancing.amortizationYears * 12;
      const paymentsMade = amortYearsElapsed * 12;
      if (paymentsMade > 0) {
        remainingLoanBalance = Math.round(
          (loanAmount * (Math.pow(1 + monthlyRate, totalPayments) - Math.pow(1 + monthlyRate, paymentsMade))) /
            (Math.pow(1 + monthlyRate, totalPayments) - 1)
        );
      }
    }

    const netSaleProceedsAfterDebt = Math.max(0, netExitProceeds - remainingLoanBalance);

    // Build return cash flow streams
    for (let yr = 0; yr < forecastYears.length; yr++) {
      const isLastYear = yr === forecastYears.length - 1;
      const opEquity = forecastYears[yr].cashFlowToEquity;
      const opUnlevered = forecastYears[yr].adjustedNetOperatingIncome;

      if (isLastYear) {
        leveragedCashFlows.push(opEquity + netSaleProceedsAfterDebt);
        unleveragedCashFlows.push(opUnlevered + netExitProceeds);
      } else {
        leveragedCashFlows.push(opEquity);
        unleveragedCashFlows.push(opUnlevered);
      }
    }

    // Solve Return Metrics
    const leveragedIrr = this.calculateIRR(leveragedCashFlows);
    const unleveragedIrr = this.calculateIRR(unleveragedCashFlows);
    const npv = this.calculateNPV(assumptions.discountRate, leveragedCashFlows);

    const totalEquityDistributions = leveragedCashFlows.slice(1).reduce((s, c) => s + c, 0);
    const equityMultiple = totalRequiredEquity > 0 ? Math.round((totalEquityDistributions / totalRequiredEquity) * 100) / 100 : 0;

    const totalCashYield = forecastYears.reduce(
      (s, y) => s + (totalRequiredEquity > 0 ? y.cashFlowToEquity / totalRequiredEquity : 0),
      0
    );
    const averageCashOnCashYield = Math.round((totalCashYield / forecastYears.length) * 1000) / 1000;

    const output: UnderwritingModelOutput = {
      dealId: assumptions.dealId,
      propertyCode: assumptions.propertyCode,
      forecastYears,
      leveragedIrr,
      unleveragedIrr,
      equityMultiple,
      npv,
      totalRequiredEquity,
      totalAcquisitionCost,
      averageCashOnCashYield,
      exitSaleProceeds,
      netSaleProceedsAfterDebt,
      calculatedAt: new Date().toISOString(),
    };

    this.cache.set(assumptions.dealId, output);
    return output;
  }

  public getModel(dealId: string): UnderwritingModelOutput | undefined {
    return this.cache.get(dealId);
  }

  public reset(): void {
    this.cache.clear();
  }

  public clearAll(): void {
    this.reset();
  }
}

export const financialUnderwritingEngine = new FinancialUnderwritingEngine();
