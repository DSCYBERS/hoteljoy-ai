/**
 * Phase 11 V2: Capital Investment Studio & Appraisal Engine
 * Deterministic Financial Valuation (NPV, IRR, Payback) and Multi-Tier Capex Governance
 */

export interface CapitalProject {
  id: string;
  tenantId: string;
  propertyId: string;
  projectName: string;
  category: 'ROOM_RENOVATION' | 'ENERGY_RETROFIT' | 'PUBLIC_SPACES' | 'TECH_INFRASTRUCTURE';
  initialOutlayCents: number;
  discountRateBps: number; // e.g. 800 = 8.00%
  expectedUsefulLifeYears: number;
  annualCashFlowsCents: number[]; // Year 1 to N
  terminalSalvageValueCents?: number;
  approvalTier: 1 | 2 | 3;
  approvalStatus: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  evaluation?: {
    npvCents: number;
    irrBps: number;
    paybackMonths: number;
    paybackYearsDisplay: string;
    evaluatedAt: string;
  };
  createdAt: string;
}

export class CapitalInvestmentStudio {
  private projects: Map<string, CapitalProject> = new Map();

  public reset(): void {
    this.projects.clear();
  }

  /**
   * Deterministically calculates Net Present Value (NPV) in integer cents.
   * NPV = sum(CF_t / (1 + r)^t) - C_0
   */
  public calculateNpv(
    initialOutlayCents: number,
    annualCashFlowsCents: number[],
    discountRateBps: number,
    terminalSalvageCents: number = 0
  ): number {
    const r = discountRateBps / 10000;
    let presentValueOfInflows = 0;

    for (let t = 1; t <= annualCashFlowsCents.length; t++) {
      let cf = annualCashFlowsCents[t - 1];
      if (t === annualCashFlowsCents.length) {
        cf += terminalSalvageCents;
      }
      const discountFactor = Math.pow(1 + r, t);
      presentValueOfInflows += cf / discountFactor;
    }

    return Math.round(presentValueOfInflows - initialOutlayCents);
  }

  /**
   * Calculates Internal Rate of Return (IRR) in basis points using binary search.
   * Searches for rate r where NPV(r) == 0.
   */
  public calculateIrr(
    initialOutlayCents: number,
    annualCashFlowsCents: number[],
    terminalSalvageCents: number = 0
  ): number {
    let lowBps = 0; // 0%
    let highBps = 10000; // 100%
    let bestBps = 0;

    // 20 iterations of binary search yields ~1 bp precision
    for (let iter = 0; iter < 20; iter++) {
      const midBps = Math.floor((lowBps + highBps) / 2);
      const npv = this.calculateNpv(initialOutlayCents, annualCashFlowsCents, midBps, terminalSalvageCents);

      if (npv > 0) {
        // Return is higher than mid
        bestBps = midBps;
        lowBps = midBps;
      } else {
        // Return is lower than mid
        highBps = midBps;
      }
    }

    return bestBps;
  }

  /**
   * Calculates exact payback period in months and decimal years.
   */
  public calculatePayback(
    initialOutlayCents: number,
    annualCashFlowsCents: number[]
  ): { paybackMonths: number; displayYears: string } {
    let cumulative = 0;
    let monthsElapsed = 0;

    for (let year = 1; year <= annualCashFlowsCents.length; year++) {
      const yearlyCf = annualCashFlowsCents[year - 1];
      const monthlyCf = yearlyCf / 12;

      for (let month = 1; month <= 12; month++) {
        cumulative += monthlyCf;
        monthsElapsed++;
        if (cumulative >= initialOutlayCents) {
          const years = (monthsElapsed / 12).toFixed(1);
          return {
            paybackMonths: monthsElapsed,
            displayYears: `${years} years`
          };
        }
      }
    }

    // Did not fully pay back within horizon
    return {
      paybackMonths: annualCashFlowsCents.length * 12,
      displayYears: `>${annualCashFlowsCents.length} years`
    };
  }

  /**
   * Evaluates and registers a capital project.
   */
  public registerProject(
    tenantId: string,
    propertyId: string,
    params: {
      projectName: string;
      category: CapitalProject['category'];
      initialOutlayCents: number;
      discountRateBps?: number;
      expectedUsefulLifeYears: number;
      annualCashFlowsCents: number[];
      terminalSalvageValueCents?: number;
    }
  ): CapitalProject {
    const discountRateBps = params.discountRateBps ?? 800; // 8.00% default
    const terminalSalvage = params.terminalSalvageValueCents ?? 0;

    const npvCents = this.calculateNpv(
      params.initialOutlayCents,
      params.annualCashFlowsCents,
      discountRateBps,
      terminalSalvage
    );

    const irrBps = this.calculateIrr(
      params.initialOutlayCents,
      params.annualCashFlowsCents,
      terminalSalvage
    );

    const payback = this.calculatePayback(
      params.initialOutlayCents,
      params.annualCashFlowsCents
    );

    // Approval Tiers:
    // Tier 1: < $25,000 (2,500,000 cents) -> GM / Chief Engineer
    // Tier 2: $25,000 - $100,000 (2,500,000 - 10,000,000 cents) -> Regional VP / Controller
    // Tier 3: > $100,000 (> 10,000,000 cents) -> Owner Board
    let approvalTier: 1 | 2 | 3 = 1;
    if (params.initialOutlayCents > 10000000) {
      approvalTier = 3;
    } else if (params.initialOutlayCents >= 2500000) {
      approvalTier = 2;
    }

    const projectId = `capex_${tenantId}_${propertyId}_${Date.now()}`;
    const project: CapitalProject = {
      id: projectId,
      tenantId,
      propertyId,
      projectName: params.projectName,
      category: params.category,
      initialOutlayCents: params.initialOutlayCents,
      discountRateBps,
      expectedUsefulLifeYears: params.expectedUsefulLifeYears,
      annualCashFlowsCents: params.annualCashFlowsCents,
      terminalSalvageValueCents: terminalSalvage,
      approvalTier,
      approvalStatus: 'PENDING_APPROVAL',
      evaluation: {
        npvCents,
        irrBps,
        paybackMonths: payback.paybackMonths,
        paybackYearsDisplay: payback.displayYears,
        evaluatedAt: new Date().toISOString()
      },
      createdAt: new Date().toISOString()
    };

    this.projects.set(projectId, project);
    return project;
  }

  public getProjects(tenantId: string, propertyId: string): CapitalProject[] {
    return Array.from(this.projects.values()).filter(
      p => p.tenantId === tenantId && p.propertyId === propertyId
    );
  }

  public approveProject(
    projectId: string,
    approver: { role: 'GM' | 'REGIONAL_VP' | 'OWNER_BOARD'; userId: string }
  ): CapitalProject {
    const project = this.projects.get(projectId);
    if (!project) throw new Error(`Project not found: ${projectId}`);

    // Validate approval authority tier
    if (project.approvalTier === 3 && approver.role !== 'OWNER_BOARD') {
      throw new Error(`Tier 3 Capex requires OWNER_BOARD approval authority.`);
    }
    if (project.approvalTier === 2 && approver.role === 'GM') {
      throw new Error(`Tier 2 Capex requires REGIONAL_VP or OWNER_BOARD approval authority.`);
    }

    project.approvalStatus = 'APPROVED';
    project.approvedBy = `${approver.role}:${approver.userId}`;
    return project;
  }
}

export const capitalInvestmentStudio = new CapitalInvestmentStudio();
