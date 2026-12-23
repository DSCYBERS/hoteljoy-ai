/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Valuation Engine (Direct Cap, DCF, Market Comps, Replacement Cost)
 *
 * CRITICAL REGULATORY BOUNDARY:
 * All internal valuations are strictly classified as INTERNAL_INDICATIVE_VALUATION.
 * Certified RICS Red Book or IFRS 13 appraisals require independent third-party surveyors.
 */

export interface ValuationParameters {
  dealId: string;
  propertyCode: string;
  asOfDate: string;
  currency: string;
  roomCount: number;
  // Direct Cap parameters
  stabilizedNoi: number;
  marketCapRate: number; // e.g. 0.075 for 7.5%
  // DCF parameters
  forecastCashFlows: number[]; // e.g., 10-year free cash flows
  exitNoi: number; // Year 11 stabilized NOI
  exitCapRate: number; // e.g. 0.080 for 8.0%
  discountRate: number; // WACC or hurdle rate, e.g. 0.10 for 10%
  // Market Comps parameters
  compPricePerKey?: number; // average peer sales price per room
  compEvEbitdaMultiple?: number; // average peer multiple
  ebitda?: number;
  // Replacement Cost parameters
  landValue?: number;
  reproductionCostPerRoom?: number;
  depreciationRate?: number; // e.g. 0.20 for 20% physical/functional obsolescence
  // Methodology weights (must sum to 1.0)
  weights?: {
    directCap: number;
    dcf: number;
    marketComps: number;
    replacementCost: number;
  };
}

export interface ValuationOutput {
  dealId: string;
  propertyCode: string;
  asOfDate: string;
  currency: string;
  valuationClassification: 'INTERNAL_INDICATIVE_VALUATION';
  certifiedAppraisal: false;
  disclaimer: string;
  directCapValue: number;
  dcfValue: number;
  marketCompsValue: number;
  replacementCostValue: number;
  reconciledIndicativeValue: number;
  indicativePricePerKey: number;
  valuationBand: {
    low: number;
    midpoint: number;
    high: number;
  };
  methodologyWeights: {
    directCap: number;
    dcf: number;
    marketComps: number;
    replacementCost: number;
  };
  calculatedAt: string;
}

export class ValuationEngine {
  private valuations: Map<string, ValuationOutput> = new Map();

  /**
   * Calculate Multi-Methodology Reconciled Indicative Valuation
   */
  public calculateValuation(params: ValuationParameters): ValuationOutput {
    if (params.roomCount <= 0) {
      throw new Error('Room count must be greater than zero for hotel valuation');
    }
    if (params.marketCapRate <= 0) {
      throw new Error('Market cap rate must be strictly positive');
    }
    if (params.exitCapRate <= 0) {
      throw new Error('Exit cap rate must be strictly positive');
    }
    if (params.discountRate <= 0) {
      throw new Error('Discount rate must be strictly positive');
    }

    // 1. Direct Capitalization
    const directCapValue = Math.round(params.stabilizedNoi / params.marketCapRate);

    // 2. Discounted Cash Flow (DCF)
    let pvOperatingCashFlows = 0;
    for (let t = 0; t < params.forecastCashFlows.length; t++) {
      const year = t + 1;
      pvOperatingCashFlows += params.forecastCashFlows[t] / Math.pow(1 + params.discountRate, year);
    }
    const terminalValue = params.exitNoi / params.exitCapRate;
    const pvTerminalValue = terminalValue / Math.pow(1 + params.discountRate, params.forecastCashFlows.length);
    const dcfValue = Math.round(pvOperatingCashFlows + pvTerminalValue);

    // 3. Market Comps Approach
    let marketCompsValue = 0;
    if (params.compPricePerKey && params.compPricePerKey > 0) {
      marketCompsValue = Math.round(params.compPricePerKey * params.roomCount);
    } else if (params.compEvEbitdaMultiple && params.ebitda) {
      marketCompsValue = Math.round(params.compEvEbitdaMultiple * params.ebitda);
    } else {
      marketCompsValue = directCapValue; // fallback to direct cap baseline
    }

    // 4. Replacement Cost Approach
    let replacementCostValue = 0;
    if (params.reproductionCostPerRoom && params.reproductionCostPerRoom > 0) {
      const grossStructure = params.reproductionCostPerRoom * params.roomCount;
      const physicalDepreciation = grossStructure * (params.depreciationRate ?? 0.15);
      const depreciatedStructure = grossStructure - physicalDepreciation;
      replacementCostValue = Math.round((params.landValue ?? 0) + depreciatedStructure);
    } else {
      replacementCostValue = directCapValue;
    }

    // Weights normalizer
    const defaultWeights = {
      directCap: 0.40,
      dcf: 0.40,
      marketComps: 0.15,
      replacementCost: 0.05,
    };
    const weights = params.weights ?? defaultWeights;
    const totalWeight = weights.directCap + weights.dcf + weights.marketComps + weights.replacementCost;
    const normDC = weights.directCap / totalWeight;
    const normDCF = weights.dcf / totalWeight;
    const normMC = weights.marketComps / totalWeight;
    const normRC = weights.replacementCost / totalWeight;

    const reconciledIndicativeValue = Math.round(
      directCapValue * normDC +
      dcfValue * normDCF +
      marketCompsValue * normMC +
      replacementCostValue * normRC
    );

    const indicativePricePerKey = Math.round(reconciledIndicativeValue / params.roomCount);

    const valuationBand = {
      low: Math.round(reconciledIndicativeValue * 0.93), // -7%
      midpoint: reconciledIndicativeValue,
      high: Math.round(reconciledIndicativeValue * 1.07), // +7%
    };

    const output: ValuationOutput = {
      dealId: params.dealId,
      propertyCode: params.propertyCode,
      asOfDate: params.asOfDate,
      currency: params.currency,
      valuationClassification: 'INTERNAL_INDICATIVE_VALUATION',
      certifiedAppraisal: false,
      disclaimer: 'INTERNAL_INDICATIVE_VALUATION: For internal decision-support only. Not an independent RICS Red Book or IFRS 13 certified appraisal.',
      directCapValue,
      dcfValue,
      marketCompsValue,
      replacementCostValue,
      reconciledIndicativeValue,
      indicativePricePerKey,
      valuationBand,
      methodologyWeights: {
        directCap: normDC,
        dcf: normDCF,
        marketComps: normMC,
        replacementCost: normRC,
      },
      calculatedAt: new Date().toISOString(),
    };

    this.valuations.set(params.dealId, output);
    return output;
  }

  public getValuation(dealId: string): ValuationOutput | undefined {
    return this.valuations.get(dealId);
  }

  public reset(): void {
    this.valuations.clear();
  }
}

export const valuationEngine = new ValuationEngine();
