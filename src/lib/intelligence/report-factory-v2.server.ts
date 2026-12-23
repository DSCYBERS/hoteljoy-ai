/**
 * Phase 14 V2: Report Factory 2.0 & Immutable Publication History
 * Supports 10 standard hospitality templates, publication revisions,
 * cryptographic SHA-256 sealing, and spreadsheet formula injection sanitization.
 */

import { createHash } from 'node:crypto';

export type ReportTemplateCode =
  | 'HOTEL_OWNER_MONTHLY_PACK'
  | 'GENERAL_MANAGER_DAILY_REVIEW'
  | 'GROUP_CEO_EXECUTIVE_PACK'
  | 'CFO_FINANCIAL_OVERVIEW'
  | 'REVENUE_AND_DISTRIBUTION_REVIEW'
  | 'GUEST_EXPERIENCE_REPORT'
  | 'WORKFORCE_REPORT'
  | 'PROPERTY_ENERGY_REPORT'
  | 'SECURITY_GOVERNANCE_REPORT'
  | 'BOARD_STRATEGY_REPORT';

export type ReportPublicationState =
  | 'DRAFT'
  | 'DATA_VALIDATION'
  | 'REVIEW_PENDING'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'SUPERSEDED'
  | 'REVOKED';

export interface PublishedReportRecord {
  id: string;
  tenantId: string;
  templateCode: ReportTemplateCode;
  title: string;
  reportingPeriod: string;
  publicationVersion: number;
  status: ReportPublicationState;
  authorId: string;
  approvedBy?: string;
  publishedAt?: string;
  sha256Seal?: string;
  supersededByReportId?: string;
  contentData: Record<string, any>;
  createdAt: string;
}

export class ReportFactoryV2Service {
  private reports: Map<string, PublishedReportRecord> = new Map();

  public reset(): void {
    this.reports.clear();
  }

  /**
   * Sanitizes spreadsheet export fields to prevent CSV / formula injection attacks.
   */
  public sanitizeSpreadsheetValue(val: string): string {
    const dangerousPrefixes = ['=', '+', '-', '@', '\t', '\r'];
    if (typeof val === 'string' && dangerousPrefixes.some((p) => val.startsWith(p))) {
      return `'${val}`; // prepend single quote to neutralize formula execution
    }
    return val;
  }

  public createDraft(params: {
    id: string;
    tenantId: string;
    templateCode: ReportTemplateCode;
    title: string;
    reportingPeriod: string;
    authorId: string;
    contentData: Record<string, unknown>;
  }): PublishedReportRecord {
    const record: PublishedReportRecord = {
      id: params.id,
      tenantId: params.tenantId,
      templateCode: params.templateCode,
      title: params.title,
      reportingPeriod: params.reportingPeriod,
      publicationVersion: 1,
      status: 'DRAFT',
      authorId: params.authorId,
      contentData: params.contentData,
      createdAt: new Date().toISOString(),
    };

    this.reports.set(params.id, record);
    return record;
  }

  public approveReport(reportId: string, approverId: string): PublishedReportRecord {
    const report = this.reports.get(reportId);
    if (!report) throw new Error(`Report ${reportId} not found`);

    report.status = 'APPROVED';
    report.approvedBy = approverId;
    return report;
  }

  public publishReport(reportId: string): PublishedReportRecord {
    const report = this.reports.get(reportId);
    if (!report) throw new Error(`Report ${reportId} not found`);
    if (report.status !== 'APPROVED') {
      throw new Error(`Report ${reportId} must be APPROVED before publishing`);
    }

    const payload = JSON.stringify({
      id: report.id,
      tenantId: report.tenantId,
      templateCode: report.templateCode,
      reportingPeriod: report.reportingPeriod,
      publicationVersion: report.publicationVersion,
      contentData: report.contentData,
      approvedBy: report.approvedBy,
    });

    const seal = createHash('sha256').update(payload).digest('hex');

    report.status = 'PUBLISHED';
    report.publishedAt = new Date().toISOString();
    report.sha256Seal = seal;

    return report;
  }

  /**
   * Corrected historical data produces a new publication revision rather than overwriting.
   */
  public issueRestatementRevision(
    originalReportId: string,
    newReportId: string,
    updatedContentData: Record<string, unknown>,
    authorId: string
  ): PublishedReportRecord {
    const original = this.reports.get(originalReportId);
    if (!original) throw new Error(`Original report ${originalReportId} not found`);

    // Mark original as SUPERSEDED
    original.status = 'SUPERSEDED';
    original.supersededByReportId = newReportId;

    const revision: PublishedReportRecord = {
      id: newReportId,
      tenantId: original.tenantId,
      templateCode: original.templateCode,
      title: `${original.title} (Restatement Rev ${original.publicationVersion + 1})`,
      reportingPeriod: original.reportingPeriod,
      publicationVersion: original.publicationVersion + 1,
      status: 'DRAFT',
      authorId,
      contentData: updatedContentData,
      createdAt: new Date().toISOString(),
    };

    this.reports.set(newReportId, revision);
    return revision;
  }

  public getReport(id: string): PublishedReportRecord | undefined {
    return this.reports.get(id);
  }

  public listReports(tenantId: string): PublishedReportRecord[] {
    return Array.from(this.reports.values()).filter((r) => r.tenantId === tenantId);
  }
}

export const reportFactoryV2Service = new ReportFactoryV2Service();
