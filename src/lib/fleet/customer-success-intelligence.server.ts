/**
 * Phase 16: Customer Success Intelligence & Health Scoring
 * Tracks four-pillar health scores (Adoption, Stability, Satisfaction, Financial) and triggers retention playbooks.
 */

export type RenewalRisk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SuccessPlaybookType = 'ADOPTION_ACCELERATOR' | 'INTEGRATION_RECOVERY' | 'EXECUTIVE_RETENTION' | 'EXPANSION_UPSELL';

export interface CustomerHealthSnapshot {
  id: string;
  organizationId: string;
  overallScore: number; // 0 to 100
  pillars: {
    adoptionScore: number;
    stabilityScore: number;
    satisfactionScore: number;
    financialScore: number;
  };
  renewalRisk: RenewalRisk;
  activePlaybook?: SuccessPlaybookType;
  trailing30dActivity: {
    dailyActiveStaff: number;
    reservationsHandled: number;
    p1IncidentsCount: number;
    csatAverage: number;
    daysOverdueInvoices: number;
  };
  calculatedAt: string;
}

export interface CustomerSuccessPlan {
  organizationId: string;
  assignedCsm: string;
  playbookType: SuccessPlaybookType;
  targetMilestones: Array<{
    title: string;
    completed: boolean;
    dueDate: string;
  }>;
  nextQbrDate: string;
  updatedAt: string;
}

class CustomerSuccessIntelligence {
  private healthSnapshots = new Map<string, CustomerHealthSnapshot>();
  private plans = new Map<string, CustomerSuccessPlan>();

  public evaluateCustomerHealth(params: {
    organizationId: string;
    dailyActiveStaff: number;
    reservationsHandled: number;
    p1IncidentsCount: number;
    csatAverage: number; // 1.0 to 5.0
    daysOverdueInvoices: number;
  }): CustomerHealthSnapshot {
    // 1. Adoption Score (0..100) based on active staff & reservations
    let adoptionScore = 100;
    if (params.dailyActiveStaff < 5) adoptionScore = 40;
    else if (params.dailyActiveStaff < 15) adoptionScore = 75;

    // 2. Stability Score (0..100) based on P1 incidents
    let stabilityScore = 100;
    if (params.p1IncidentsCount === 1) stabilityScore = 75;
    else if (params.p1IncidentsCount === 2) stabilityScore = 50;
    else if (params.p1IncidentsCount >= 3) stabilityScore = 20;

    // 3. Satisfaction Score (0..100) based on CSAT (1-5)
    const satisfactionScore = Math.round((Math.max(1, Math.min(5, params.csatAverage)) / 5.0) * 100);

    // 4. Financial Health Score (0..100) based on overdue days
    let financialScore = 100;
    if (params.daysOverdueInvoices > 30) financialScore = 20;
    else if (params.daysOverdueInvoices > 15) financialScore = 60;
    else if (params.daysOverdueInvoices > 0) financialScore = 80;

    const overallScore = Math.round(
      0.35 * adoptionScore +
      0.25 * stabilityScore +
      0.20 * satisfactionScore +
      0.20 * financialScore
    );

    let renewalRisk: RenewalRisk = 'LOW';
    let activePlaybook: SuccessPlaybookType | undefined = 'EXPANSION_UPSELL';

    if (overallScore < 50 || params.daysOverdueInvoices > 30 || params.p1IncidentsCount >= 3) {
      renewalRisk = 'CRITICAL';
      activePlaybook = 'EXECUTIVE_RETENTION';
    } else if (overallScore < 70) {
      renewalRisk = 'HIGH';
      activePlaybook = 'INTEGRATION_RECOVERY';
    } else if (overallScore < 85) {
      renewalRisk = 'MEDIUM';
      activePlaybook = 'ADOPTION_ACCELERATOR';
    }

    const snapshot: CustomerHealthSnapshot = {
      id: `cst_${Math.random().toString(36).substring(2, 11)}`,
      organizationId: params.organizationId,
      overallScore,
      pillars: {
        adoptionScore,
        stabilityScore,
        satisfactionScore,
        financialScore,
      },
      renewalRisk,
      activePlaybook,
      trailing30dActivity: {
        dailyActiveStaff: params.dailyActiveStaff,
        reservationsHandled: params.reservationsHandled,
        p1IncidentsCount: params.p1IncidentsCount,
        csatAverage: params.csatAverage,
        daysOverdueInvoices: params.daysOverdueInvoices,
      },
      calculatedAt: new Date().toISOString(),
    };

    this.healthSnapshots.set(params.organizationId, snapshot);

    // Auto update or init plan
    if (!this.plans.has(params.organizationId)) {
      this.plans.set(params.organizationId, {
        organizationId: params.organizationId,
        assignedCsm: 'csm_lead_enterprise@hoteljoy.ai',
        playbookType: activePlaybook,
        targetMilestones: [
          { title: 'Executive Alignment Call', completed: false, dueDate: new Date(Date.now() + 7 * 86400000).toISOString() },
          { title: 'Operational Root Cause Review', completed: false, dueDate: new Date(Date.now() + 14 * 86400000).toISOString() },
        ],
        nextQbrDate: new Date(Date.now() + 60 * 86400000).toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    return snapshot;
  }

  public getCustomerHealth(organizationId: string): CustomerHealthSnapshot | null {
    return this.healthSnapshots.get(organizationId) || null;
  }

  public getSuccessPlan(organizationId: string): CustomerSuccessPlan | null {
    return this.plans.get(organizationId) || null;
  }

  public reset(): void {
    this.healthSnapshots.clear();
    this.plans.clear();
  }
}

export const customerSuccessIntelligence = new CustomerSuccessIntelligence();
