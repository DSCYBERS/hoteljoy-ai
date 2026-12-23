// AI HOTEL OS — PHASE 7 V2
// Launch Readiness Gatekeeper: 13 Dimensions & Human-Only Cutover Sign-off

export type LaunchGateStatus = 'PASSED' | 'FAILED' | 'WAIVED' | 'IN_PROGRESS';
export type OverallReadiness = 'NOT_READY' | 'CONDITIONALLY_READY' | 'READY';

export interface GateDimension {
  id: string;
  name: string;
  status: LaunchGateStatus;
  score: number; // 0 to 100
  notes?: string;
  isMandatory: boolean;
}

export interface LaunchAssessmentReport {
  propertyId: string;
  dimensions: GateDimension[];
  overallReadiness: OverallReadiness;
  unsupportedRequirementsCount: number;
  signedOffBy?: string;
  signedOffAt?: string;
  evaluatedAt: string;
}

export class LaunchGatekeeperService {
  private static reports: Map<string, LaunchAssessmentReport> = new Map();

  public static reset(): void {
    this.reports.clear();
  }

  /**
   * Evaluates the 13 readiness dimensions
   */
  public static evaluateProperty(params: {
    propertyId: string;
    hasUnsupportedRequirements?: boolean;
    customDimensions?: Partial<GateDimension>[];
  }): LaunchAssessmentReport {
    const defaultDimensions: GateDimension[] = [
      { id: 'D01', name: 'Architecture & Capacity Verified', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D02', name: 'Migration Data Completeness Verified', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D03', name: 'Reservation Integrity & Date Audits Balanced', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D04', name: 'Financial Opening Balances Reconciled', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D05', name: 'Digital Twin Simulation Passed', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D06', name: 'Single-Writer Distribution Takeover Ready', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D07', name: 'OTA Partner Certification Approved', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D08', name: 'UAT Sign-off Executed', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D09', name: 'Staff Training Academy Certified', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D10', name: 'Security & Compliance Review Approved', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D11', name: 'Disaster Recovery & Backup Restore Drilled', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D12', name: 'Support & Escalation Runbooks In Place', status: 'PASSED', score: 100, isMandatory: true },
      { id: 'D13', name: 'Commercial & Legal Contracts Executed', status: 'PASSED', score: 100, isMandatory: true },
    ];

    if (params.customDimensions) {
      for (const cd of params.customDimensions) {
        const found = defaultDimensions.find((d) => d.id === cd.id);
        if (found) {
          Object.assign(found, cd);
        }
      }
    }

    const unsupportedCount = params.hasUnsupportedRequirements ? 1 : 0;
    const hasFailedMandatory = defaultDimensions.some((d) => d.isMandatory && d.status === 'FAILED');

    let overallReadiness: OverallReadiness = 'READY';
    if (unsupportedCount > 0 || hasFailedMandatory) {
      overallReadiness = 'NOT_READY';
    } else if (defaultDimensions.some((d) => d.status === 'IN_PROGRESS' || d.status === 'WAIVED')) {
      overallReadiness = 'CONDITIONALLY_READY';
    }

    const report: LaunchAssessmentReport = {
      propertyId: params.propertyId,
      dimensions: defaultDimensions,
      overallReadiness,
      unsupportedRequirementsCount: unsupportedCount,
      evaluatedAt: new Date().toISOString(),
    };

    this.reports.set(params.propertyId, report);
    return report;
  }

  /**
   * Human authorized cutover sign-off
   */
  public static signOffCutover(params: {
    propertyId: string;
    signerName: string;
    signerRole: string;
  }): LaunchAssessmentReport {
    const report = this.reports.get(params.propertyId);
    if (!report) throw new Error(`Report for ${params.propertyId} not found`);

    if (params.signerRole === 'AI_AGENT' || params.signerRole === 'AI_SUPERVISOR') {
      throw new Error('AI cannot approve go-live cutovers. Human executive authorization required.');
    }

    if (report.overallReadiness === 'NOT_READY') {
      throw new Error(
        `Cutover Blocked: Property readiness is NOT_READY. Unsupported features: ${report.unsupportedRequirementsCount}.`
      );
    }

    report.signedOffBy = params.signerName;
    report.signedOffAt = new Date().toISOString();
    return report;
  }

  public static getReport(propertyId: string): LaunchAssessmentReport | undefined {
    return this.reports.get(propertyId);
  }
}
