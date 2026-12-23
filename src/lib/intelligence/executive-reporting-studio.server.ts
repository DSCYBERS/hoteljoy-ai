/**
 * Phase 14: Executive Reporting Studio
 * Scheduled Board Pack & Owner Report generation, publication workflows,
 * and immutable cryptographically sealed report archives.
 */

import { createHash } from 'node:crypto';

export type ReportType =
  | 'BOARD_PACK'
  | 'OWNER_MONTHLY'
  | 'REGULATORY_FILING'
  | 'OPERATIONAL_AUDIT';

export type ReportPublicationStatus =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export interface ExecutiveReportSection {
  id: string;
  title: string;
  contentMarkdown: string;
  metricsTable?: Record<string, number | string>;
}

export interface ExecutiveReport {
  id: string;
  tenantId: string;
  title: string;
  reportType: ReportType;
  reportingPeriod: string; // e.g. 2026-Q3
  status: ReportPublicationStatus;
  sections: ExecutiveReportSection[];
  authorId: string;
  approvedBy?: string;
  publishedAt?: string;
  sha256Checksum?: string;
  createdAt: string;
  updatedAt: string;
}

export class ExecutiveReportingStudioService {
  private reports: Map<string, ExecutiveReport> = new Map();

  public reset(): void {
    this.reports.clear();
  }

  public createReport(params: {
    id: string;
    tenantId: string;
    title: string;
    reportType: ReportType;
    reportingPeriod: string;
    authorId: string;
    initialSections?: ExecutiveReportSection[];
  }): ExecutiveReport {
    const now = new Date().toISOString();
    const report: ExecutiveReport = {
      id: params.id,
      tenantId: params.tenantId,
      title: params.title,
      reportType: params.reportType,
      reportingPeriod: params.reportingPeriod,
      status: 'DRAFT',
      sections: params.initialSections || [],
      authorId: params.authorId,
      createdAt: now,
      updatedAt: now,
    };

    this.reports.set(params.id, report);
    return report;
  }

  public updateReportSections(
    reportId: string,
    sections: ExecutiveReportSection[]
  ): ExecutiveReport {
    const report = this.reports.get(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    if (report.status === 'PUBLISHED' || report.status === 'ARCHIVED') {
      throw new Error(`Cannot modify report ${reportId} in ${report.status} state. Published reports are immutable.`);
    }

    report.sections = [...sections];
    report.updatedAt = new Date().toISOString();
    return report;
  }

  public approveReport(reportId: string, approverId: string): ExecutiveReport {
    const report = this.reports.get(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    report.status = 'APPROVED';
    report.approvedBy = approverId;
    report.updatedAt = new Date().toISOString();
    return report;
  }

  public publishReport(reportId: string): ExecutiveReport {
    const report = this.reports.get(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    if (report.status !== 'APPROVED') {
      throw new Error(`Report ${reportId} must be APPROVED before publishing`);
    }

    const payload = JSON.stringify({
      id: report.id,
      tenantId: report.tenantId,
      title: report.title,
      reportingPeriod: report.reportingPeriod,
      sections: report.sections,
      approvedBy: report.approvedBy,
    });

    const hash = createHash('sha256').update(payload).digest('hex');

    report.status = 'PUBLISHED';
    report.publishedAt = new Date().toISOString();
    report.sha256Checksum = hash;
    report.updatedAt = report.publishedAt;

    return report;
  }

  public verifyReportIntegrity(reportId: string): {
    verified: boolean;
    storedChecksum?: string;
    computedChecksum: string;
  } {
    const report = this.reports.get(reportId);
    if (!report) {
      throw new Error(`Report ${reportId} not found`);
    }

    if (!report.sha256Checksum) {
      return { verified: false, computedChecksum: '' };
    }

    const payload = JSON.stringify({
      id: report.id,
      tenantId: report.tenantId,
      title: report.title,
      reportingPeriod: report.reportingPeriod,
      sections: report.sections,
      approvedBy: report.approvedBy,
    });

    const computed = createHash('sha256').update(payload).digest('hex');
    return {
      verified: computed === report.sha256Checksum,
      storedChecksum: report.sha256Checksum,
      computedChecksum: computed,
    };
  }

  public checkRecipientAuthorization(
    recipientRole: string
  ): boolean {
    const allowed = ['BOARD_MEMBER', 'OWNER', 'EXECUTIVE', 'AUDITOR'];
    return allowed.includes(recipientRole);
  }

  public getReport(id: string): ExecutiveReport | undefined {
    return this.reports.get(id);
  }

  public listReports(tenantId: string): ExecutiveReport[] {
    return Array.from(this.reports.values()).filter((r) => r.tenantId === tenantId);
  }
}

export const executiveReportingStudioService = new ExecutiveReportingStudioService();
