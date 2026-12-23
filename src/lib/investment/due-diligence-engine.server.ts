export type DueDiligenceStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'FINDINGS_IDENTIFIED'
  | 'CRITICAL_BLOCKER'
  | 'VERIFIED_CLEAR'
  | 'WAIVED';

export interface DueDiligenceWorkstream {
  workstreamId: string;
  name: string;
  category: string;
  status: DueDiligenceStatus;
  reviewedBy?: string;
  blockerDetails?: string;
  resolutionEvidence?: string;
  updatedAt: string;
}

export interface DealDueDiligenceSummary {
  dealId: string;
  workstreams: DueDiligenceWorkstream[];
  totalBlockers: number;
  clearedCount: number;
  isClearedForCommittee: boolean;
  updatedAt: string;
}

export const STANDARD_WORKSTREAMS = [
  { id: 'ws_title_survey', name: 'Title, Easements & ALTA Survey', category: 'LEGAL_TITLE' },
  { id: 'ws_environmental', name: 'Environmental Phase I ESA', category: 'ENVIRONMENTAL' },
  { id: 'ws_physical_pca', name: 'Property Condition Assessment (PCA)', category: 'ENGINEERING' },
  { id: 'ws_zoning', name: 'Zoning & Municipal Certificates of Occupancy', category: 'MUNICIPAL' },
  { id: 'ws_historical_financials', name: 'Historical USALI Operating Audit', category: 'FINANCIAL' },
  { id: 'ws_labor_union', name: 'Labor Union & Staff Obligations', category: 'HR_LABOR' },
  { id: 'ws_franchise_brand', name: 'Franchise & Management Agreement', category: 'BRAND' },
];

export class DueDiligenceEngineService {
  private summaries = new Map<string, DealDueDiligenceSummary>();

  public initializeDealWorkstreams(dealId: string): DealDueDiligenceSummary {
    const workstreams: DueDiligenceWorkstream[] = STANDARD_WORKSTREAMS.map((ws) => ({
      workstreamId: ws.id,
      name: ws.name,
      category: ws.category,
      status: 'PENDING',
      updatedAt: new Date().toISOString(),
    }));

    const summary: DealDueDiligenceSummary = {
      dealId,
      workstreams,
      totalBlockers: 0,
      clearedCount: 0,
      isClearedForCommittee: false,
      updatedAt: new Date().toISOString(),
    };

    this.summaries.set(dealId, summary);
    return summary;
  }

  public updateWorkstreamStatus(params: {
    dealId: string;
    workstreamId: string;
    status: DueDiligenceStatus;
    reviewedBy: string;
    blockerDetails?: string;
    resolutionEvidence?: string;
  }): DueDiligenceWorkstream {
    let summary = this.summaries.get(params.dealId);
    if (!summary) {
      summary = this.initializeDealWorkstreams(params.dealId);
    }

    const ws = summary.workstreams.find((w) => w.workstreamId === params.workstreamId);
    if (!ws) {
      throw new Error(`Workstream ${params.workstreamId} not found in deal ${params.dealId}`);
    }

    ws.status = params.status;
    ws.reviewedBy = params.reviewedBy;
    if (params.blockerDetails) ws.blockerDetails = params.blockerDetails;
    if (params.resolutionEvidence) ws.resolutionEvidence = params.resolutionEvidence;
    ws.updatedAt = new Date().toISOString();

    // Recompute blockers and cleared count
    let blockers = 0;
    let cleared = 0;
    for (const w of summary.workstreams) {
      if (w.status === 'CRITICAL_BLOCKER' || w.status === 'FINDINGS_IDENTIFIED') {
        blockers++;
      }
      if (w.status === 'VERIFIED_CLEAR' || w.status === 'WAIVED') {
        cleared++;
      }
    }

    summary.totalBlockers = blockers;
    summary.clearedCount = cleared;
    summary.isClearedForCommittee = blockers === 0 && cleared === summary.workstreams.length;
    summary.updatedAt = new Date().toISOString();

    return ws;
  }

  public getDealSummary(dealId: string): DealDueDiligenceSummary | undefined {
    return this.summaries.get(dealId);
  }

  public reset(): void {
    this.summaries.clear();
  }

  public clearAll(): void {
    this.reset();
  }
}

export const dueDiligenceEngine = new DueDiligenceEngineService();
