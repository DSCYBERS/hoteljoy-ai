/**
 * Phase 17: Revenue Operations & Forecasting Intelligence
 * Enforces rigorous SaaS accounting distinctions between Pipeline, Contracted ARR, Billed, and Cash Collected.
 */

export interface RevenueOperationsSnapshot {
  pipelineValueMinor: number;
  weightedPipelineMinor: number;
  contractedMrrMinor: number;
  contractedArrMinor: number;
  billedRevenueMinor: number;
  cashCollectedMinor: number;
  hotelOperatingRevenueMinor: number; // Completely separate GMV
  activeOpportunitiesCount: number;
  closedWonCount: number;
}

export interface CACRetentionAnalysis {
  cohortName: string;
  totalSalesMarketingSpendMinor: number;
  customersAcquired: number;
  cacPerCustomerMinor: number;
  averageContractedArrMinor: number;
  grossMarginPct: number;
  paybackMonths: number;
  netRevenueRetentionPct: number;
}

export class RevenueOperationsEngine {
  public computeCommercialSnapshot(opportunities: Array<{
    stage: string;
    arrMinor: number;
    billedMinor?: number;
    cashCollectedMinor?: number;
    hotelGmvMinor?: number;
  }>): RevenueOperationsSnapshot {
    let pipelineValueMinor = 0;
    let weightedPipelineMinor = 0;
    let contractedArrMinor = 0;
    let billedRevenueMinor = 0;
    let cashCollectedMinor = 0;
    let hotelOperatingRevenueMinor = 0;
    let activeOpportunitiesCount = 0;
    let closedWonCount = 0;

    const stageWeights: Record<string, number> = {
      NEW: 0.10,
      QUALIFYING: 0.20,
      QUALIFIED: 0.30,
      DISCOVERY_COMPLETED: 0.40,
      DEMO_COMPLETED: 0.50,
      SOLUTION_REVIEW: 0.60,
      PROPOSAL_SENT: 0.70,
      NEGOTIATION: 0.80,
      CONTRACT_PENDING: 0.90,
      CLOSED_WON: 1.00,
    };

    for (const opp of opportunities) {
      if (opp.stage === 'CLOSED_WON') {
        closedWonCount++;
        contractedArrMinor += opp.arrMinor;
        billedRevenueMinor += opp.billedMinor ?? 0;
        cashCollectedMinor += opp.cashCollectedMinor ?? 0;
        hotelOperatingRevenueMinor += opp.hotelGmvMinor ?? 0;
      } else if (opp.stage !== 'CLOSED_LOST') {
        activeOpportunitiesCount++;
        pipelineValueMinor += opp.arrMinor;
        const weight = stageWeights[opp.stage] ?? 0.20;
        weightedPipelineMinor += Math.round(opp.arrMinor * weight);
      }
    }

    return {
      pipelineValueMinor,
      weightedPipelineMinor,
      contractedMrrMinor: Math.round(contractedArrMinor / 12),
      contractedArrMinor,
      billedRevenueMinor,
      cashCollectedMinor,
      hotelOperatingRevenueMinor,
      activeOpportunitiesCount,
      closedWonCount,
    };
  }

  public calculateCACAndRetention(params: {
    cohortName: string;
    totalSalesMarketingSpendMinor: number;
    customersAcquired: number;
    totalContractedArrMinor: number;
    grossMarginPct: number; // e.g. 80.0 for 80%
    beginningArrMinor: number;
    expansionArrMinor: number;
    churnedArrMinor: number;
  }): CACRetentionAnalysis {
    if (params.customersAcquired <= 0) {
      throw new Error('Customers acquired must be greater than zero for CAC calculation');
    }

    const cacPerCustomerMinor = Math.round(
      params.totalSalesMarketingSpendMinor / params.customersAcquired
    );
    const averageArr = Math.round(
      params.totalContractedArrMinor / params.customersAcquired
    );
    const annualGrossProfit = averageArr * (params.grossMarginPct / 100);
    const monthlyGrossProfit = annualGrossProfit / 12;
    const paybackMonths = monthlyGrossProfit > 0 ? Math.round((cacPerCustomerMinor / monthlyGrossProfit) * 10) / 10 : 0;

    const nrr = params.beginningArrMinor > 0
      ? Math.round(((params.beginningArrMinor + params.expansionArrMinor - params.churnedArrMinor) / params.beginningArrMinor) * 1000) / 10
      : 100;

    return {
      cohortName: params.cohortName,
      totalSalesMarketingSpendMinor: params.totalSalesMarketingSpendMinor,
      customersAcquired: params.customersAcquired,
      cacPerCustomerMinor,
      averageContractedArrMinor: averageArr,
      grossMarginPct: params.grossMarginPct,
      paybackMonths,
      netRevenueRetentionPct: nrr,
    };
  }
}

export const revenueOperationsEngine = new RevenueOperationsEngine();
