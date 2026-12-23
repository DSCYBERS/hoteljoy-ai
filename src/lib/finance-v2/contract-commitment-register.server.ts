/**
 * Phase 11 V2: Supplier Spend & Contract Commitment Register
 * Multi-Year Commitment Tracking, Spend Concentration, and Maverick Spend Detection
 */

export interface ContractCommitment {
  id: string;
  tenantId: string;
  propertyId: string;
  supplierId: string;
  contractTitle: string;
  contractReference: string;
  totalCommitmentCents: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  category: 'MAINTENANCE_HVAC' | 'ELEVATORS' | 'GUEST_TECH' | 'LAUNDRY' | 'ENERGY' | 'GENERAL';
  isBalanceSheetLiability: boolean; // INVARIANT: Always false until goods/services rendered & invoiced
  recurringPaymentCents: number;
  paymentFrequency: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
  createdAt: string;
}

export interface SpendConcentrationAnalysis {
  totalSpendCents: number;
  top10VendorsSpendCents: number;
  top10ConcentrationRatioPct: number;
  singleSourceCriticalRisks: Array<{
    supplierId: string;
    category: string;
    spendCents: number;
    riskReason: string;
  }>;
  maverickSpendDetected: Array<{
    poId: string;
    supplierId: string;
    amountCents: number;
    description: string;
  }>;
}

export class ContractCommitmentRegister {
  private commitments: Map<string, ContractCommitment> = new Map();

  public reset(): void {
    this.commitments.clear();
  }

  /**
   * Registers a long-term contractual commitment.
   * Guarantees isBalanceSheetLiability = false.
   */
  public registerCommitment(
    tenantId: string,
    propertyId: string,
    params: {
      supplierId: string;
      contractTitle: string;
      contractReference: string;
      totalCommitmentCents: number;
      startDate: string;
      endDate: string;
      category: ContractCommitment['category'];
      recurringPaymentCents: number;
      paymentFrequency?: ContractCommitment['paymentFrequency'];
    }
  ): ContractCommitment {
    const commitmentId = `cmt_${tenantId}_${propertyId}_${Date.now()}`;
    const commitment: ContractCommitment = {
      id: commitmentId,
      tenantId,
      propertyId,
      supplierId: params.supplierId,
      contractTitle: params.contractTitle,
      contractReference: params.contractReference,
      totalCommitmentCents: params.totalCommitmentCents,
      startDate: params.startDate,
      endDate: params.endDate,
      category: params.category,
      isBalanceSheetLiability: false, // Invariant: Not a balance sheet liability until invoiced
      recurringPaymentCents: params.recurringPaymentCents,
      paymentFrequency: params.paymentFrequency || 'MONTHLY',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    this.commitments.set(commitmentId, commitment);
    return commitment;
  }

  public getCommitments(tenantId: string, propertyId: string): ContractCommitment[] {
    return Array.from(this.commitments.values()).filter(
      c => c.tenantId === tenantId && c.propertyId === propertyId
    );
  }

  /**
   * Analyzes supplier spend concentration and flags single-source risks & off-contract spend.
   */
  public analyzeSpendConcentration(
    vendorSpendSummary: Array<{ supplierId: string; category: string; annualSpendCents: number; isSingleSource?: boolean }>,
    purchaseOrders: Array<{ poId: string; supplierId: string; amountCents: number; hasMasterContract: boolean; description: string }>
  ): SpendConcentrationAnalysis {
    const sorted = [...vendorSpendSummary].sort((a, b) => b.annualSpendCents - a.annualSpendCents);
    const totalSpend = sorted.reduce((sum, v) => sum + v.annualSpendCents, 0);

    const top10 = sorted.slice(0, 10);
    const top10Spend = top10.reduce((sum, v) => sum + v.annualSpendCents, 0);
    const concentrationRatio = totalSpend > 0 ? (top10Spend / totalSpend) * 100 : 0;

    const singleSourceRisks = sorted
      .filter(v => v.isSingleSource)
      .map(v => ({
        supplierId: v.supplierId,
        category: v.category,
        spendCents: v.annualSpendCents,
        riskReason: `Single approved supplier for critical operational category ${v.category} with annual spend $${(v.annualSpendCents / 100).toFixed(2)}.`
      }));

    const maverickSpend = purchaseOrders
      .filter(po => !po.hasMasterContract)
      .map(po => ({
        poId: po.poId,
        supplierId: po.supplierId,
        amountCents: po.amountCents,
        description: po.description
      }));

    return {
      totalSpendCents: totalSpend,
      top10VendorsSpendCents: top10Spend,
      top10ConcentrationRatioPct: Math.round(concentrationRatio * 10) / 10,
      singleSourceCriticalRisks: singleSourceRisks,
      maverickSpendDetected: maverickSpend
    };
  }

  /**
   * Generates upcoming 13-week commitment outflow estimates from active contracts.
   */
  public getWeeklyCommitmentSchedule(
    tenantId: string,
    propertyId: string,
    weeksCount: number = 13
  ): Array<{ weekNumber: number; commitmentOutflowCents: number }> {
    const active = this.getCommitments(tenantId, propertyId).filter(c => c.status === 'ACTIVE');
    const schedule: Array<{ weekNumber: number; commitmentOutflowCents: number }> = [];

    // Approximate weekly commitment: sum of monthly commitments / 4.33
    let totalWeeklyCents = 0;
    for (const c of active) {
      if (c.paymentFrequency === 'MONTHLY') {
        totalWeeklyCents += Math.round(c.recurringPaymentCents / 4.33);
      } else if (c.paymentFrequency === 'QUARTERLY') {
        totalWeeklyCents += Math.round(c.recurringPaymentCents / 13);
      } else {
        totalWeeklyCents += Math.round(c.recurringPaymentCents / 52);
      }
    }

    for (let w = 1; w <= weeksCount; w++) {
      schedule.push({
        weekNumber: w,
        commitmentOutflowCents: totalWeeklyCents
      });
    }

    return schedule;
  }
}

export const contractCommitmentRegister = new ContractCommitmentRegister();
