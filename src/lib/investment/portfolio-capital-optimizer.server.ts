/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Portfolio Capital Optimizer
 *
 * Constrained capital allocation across competing hotel acquisition and PIP projects.
 * CRITICAL FINANCIAL INVARIANT:
 * Restricted cash (guest deposits, tax/insurance escrow, DSRA) and uncommitted debt
 * facilities are strictly excluded from available investment equity.
 */

export interface CapitalPool {
  poolId: string;
  poolName: string;
  totalCashOnBalanceSheet: number;
  restrictedGuestDeposits: number;
  restrictedTaxInsuranceEscrow: number;
  restrictedDebtServiceReserve: number; // DSRA
  committedCapexReserve: number;
  uncommittedCreditFacilities: number; // Must NOT be treated as available equity
  committedDryPowderEquity: number;
  calculatedAvailableDiscretionaryEquity: number;
}

export interface CandidateDeal {
  dealId: string;
  dealName: string;
  market: string;
  assetClass: 'LUXURY' | 'UPSCALE' | 'MIDSCALE' | 'ECONOMY';
  requiredEquity: number;
  underwrittenIrr: number; // e.g. 0.185 for 18.5%
  underwrittenNpv: number;
  hurdleRate: number; // e.g. 0.12 for 12%
  riskScore: number; // 1 (lowest risk) to 10 (highest risk)
}

export interface AllocationResult {
  poolId: string;
  availableEquity: number;
  totalAllocatedEquity: number;
  remainingUnallocatedEquity: number;
  fundedDeals: {
    dealId: string;
    dealName: string;
    allocatedEquity: number;
    underwrittenIrr: number;
    underwrittenNpv: number;
    allocationStatus: 'FULL' | 'REJECTED_INSUFFICIENT_FUNDS' | 'BELOW_HURDLE';
  }[];
  portfolioWeightedIrr: number;
  totalPortfolioNpv: number;
  portfolioRiskAverage: number;
  optimizedAt: string;
}

export class PortfolioCapitalOptimizer {
  /**
   * Verify and compute true discretionary equity, enforcing restricted cash invariants
   */
  public computeDiscretionaryEquity(pool: Omit<CapitalPool, 'calculatedAvailableDiscretionaryEquity'>): CapitalPool {
    const totalRestricted =
      pool.restrictedGuestDeposits +
      pool.restrictedTaxInsuranceEscrow +
      pool.restrictedDebtServiceReserve +
      pool.committedCapexReserve;

    const netUnrestrictedCash = Math.max(0, pool.totalCashOnBalanceSheet - totalRestricted);
    const calculatedAvailableDiscretionaryEquity = netUnrestrictedCash + pool.committedDryPowderEquity;

    return {
      ...pool,
      calculatedAvailableDiscretionaryEquity,
    };
  }

  /**
   * Optimize capital allocation across candidate deals subject to equity constraint and hurdle rate
   */
  public optimizeAllocation(
    poolInput: Omit<CapitalPool, 'calculatedAvailableDiscretionaryEquity'>,
    candidateDeals: CandidateDeal[],
    maxMarketConcentrationPct: number = 0.50
  ): AllocationResult {
    const verifiedPool = this.computeDiscretionaryEquity(poolInput);
    const budget = verifiedPool.calculatedAvailableDiscretionaryEquity;

    // Filter deals meeting hurdle rate
    const qualifiedDeals = candidateDeals.map((d) => ({
      ...d,
      isAboveHurdle: d.underwrittenIrr >= d.hurdleRate,
    }));

    // Sort qualified deals by efficiency: NPV per required equity dollar (or IRR)
    qualifiedDeals.sort((a, b) => {
      if (a.isAboveHurdle && !b.isAboveHurdle) return -1;
      if (!a.isAboveHurdle && b.isAboveHurdle) return 1;
      const efficiencyA = a.underwrittenNpv / Math.max(1, a.requiredEquity);
      const efficiencyB = b.underwrittenNpv / Math.max(1, b.requiredEquity);
      return efficiencyB - efficiencyA;
    });

    let remainingEquity = budget;
    const fundedDeals: AllocationResult['fundedDeals'] = [];
    let totalPortfolioNpv = 0;
    let weightedIrrSum = 0;
    let totalRiskWeight = 0;
    const marketInvested: Record<string, number> = {};

    for (const deal of qualifiedDeals) {
      if (!deal.isAboveHurdle) {
        fundedDeals.push({
          dealId: deal.dealId,
          dealName: deal.dealName,
          allocatedEquity: 0,
          underwrittenIrr: deal.underwrittenIrr,
          underwrittenNpv: deal.underwrittenNpv,
          allocationStatus: 'BELOW_HURDLE',
        });
        continue;
      }

      // Check market concentration
      const currentMarketTotal = marketInvested[deal.market] ?? 0;
      if ((currentMarketTotal + deal.requiredEquity) / budget > maxMarketConcentrationPct) {
        fundedDeals.push({
          dealId: deal.dealId,
          dealName: deal.dealName,
          allocatedEquity: 0,
          underwrittenIrr: deal.underwrittenIrr,
          underwrittenNpv: deal.underwrittenNpv,
          allocationStatus: 'REJECTED_INSUFFICIENT_FUNDS', // concentration limit hit
        });
        continue;
      }

      if (remainingEquity >= deal.requiredEquity) {
        remainingEquity -= deal.requiredEquity;
        marketInvested[deal.market] = (marketInvested[deal.market] ?? 0) + deal.requiredEquity;

        fundedDeals.push({
          dealId: deal.dealId,
          dealName: deal.dealName,
          allocatedEquity: deal.requiredEquity,
          underwrittenIrr: deal.underwrittenIrr,
          underwrittenNpv: deal.underwrittenNpv,
          allocationStatus: 'FULL',
        });

        totalPortfolioNpv += deal.underwrittenNpv;
        weightedIrrSum += deal.underwrittenIrr * deal.requiredEquity;
        totalRiskWeight += deal.riskScore * deal.requiredEquity;
      } else {
        fundedDeals.push({
          dealId: deal.dealId,
          dealName: deal.dealName,
          allocatedEquity: 0,
          underwrittenIrr: deal.underwrittenIrr,
          underwrittenNpv: deal.underwrittenNpv,
          allocationStatus: 'REJECTED_INSUFFICIENT_FUNDS',
        });
      }
    }

    const totalAllocated = budget - remainingEquity;
    const portfolioWeightedIrr = totalAllocated > 0 ? Math.round((weightedIrrSum / totalAllocated) * 10000) / 10000 : 0;
    const portfolioRiskAverage = totalAllocated > 0 ? Math.round((totalRiskWeight / totalAllocated) * 10) / 10 : 0;

    return {
      poolId: verifiedPool.poolId,
      availableEquity: budget,
      totalAllocatedEquity: totalAllocated,
      remainingUnallocatedEquity: remainingEquity,
      fundedDeals,
      portfolioWeightedIrr,
      totalPortfolioNpv,
      portfolioRiskAverage,
      optimizedAt: new Date().toISOString(),
    };
  }
}

export const portfolioCapitalOptimizer = new PortfolioCapitalOptimizer();
