/**
 * Phase 14: Data Quality Engine
 * Continuous automated verification across 10 quality categories,
 * trial balance equality validation, and dashboard degradation signaling.
 */

export type QualityRuleCategory =
  | 'SCHEMA'
  | 'FRESHNESS'
  | 'FINANCIAL_RECONCILIATION'
  | 'UNIQUENESS'
  | 'COMPLETENESS'
  | 'RANGE'
  | 'REFERENTIAL_INTEGRITY'
  | 'CROSS_SYSTEM_CONSISTENCY'
  | 'ANOMALY_DETECTION'
  | 'ACCURACY';

export type QualitySeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export interface QualityRule {
  id: string;
  name: string;
  category: QualityRuleCategory;
  datasetId: string;
  severity: QualitySeverity;
  threshold?: number;
  description: string;
  isActive: boolean;
}

export interface QualityFinding {
  id: string;
  tenantId: string;
  ruleId: string;
  category: QualityRuleCategory;
  severity: QualitySeverity;
  datasetId: string;
  details: string;
  detectedAt: string;
  status: 'OPEN' | 'RESOLVED' | 'SUPPRESSED';
  resolutionNote?: string;
  resolvedAt?: string;
}

export class DataQualityEngineService {
  private rules: Map<string, QualityRule> = new Map();
  private findings: Map<string, QualityFinding> = new Map();
  private degradedDashboards: Set<string> = new Set(); // tenantId:dashboardKey

  public reset(): void {
    this.rules.clear();
    this.findings.clear();
    this.degradedDashboards.clear();
  }

  public registerRule(rule: QualityRule): QualityRule {
    this.rules.set(rule.id, { ...rule });
    return rule;
  }

  public recordFinding(finding: Omit<QualityFinding, 'detectedAt' | 'status'>): QualityFinding {
    const fullFinding: QualityFinding = {
      ...finding,
      status: 'OPEN',
      detectedAt: new Date().toISOString(),
    };
    this.findings.set(finding.id, fullFinding);

    // If severity is CRITICAL or HIGH, mark associated tenant dashboards as degraded
    if (finding.severity === 'CRITICAL' || finding.severity === 'HIGH') {
      const dashboardKey = finding.category === 'FINANCIAL_RECONCILIATION' ? 'FINANCE' : 'GENERAL';
      this.degradedDashboards.add(`${finding.tenantId}:${dashboardKey}`);
    }

    return fullFinding;
  }

  public verifyTrialBalance(
    tenantId: string,
    totalDebitsMinorUnits: number,
    totalCreditsMinorUnits: number,
    contextInfo?: string
  ): { isBalanced: boolean; discrepancy: number; finding?: QualityFinding } {
    const discrepancy = Math.abs(totalDebitsMinorUnits - totalCreditsMinorUnits);
    const isBalanced = discrepancy === 0;

    if (!isBalanced) {
      const findingId = `tb-error-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const finding = this.recordFinding({
        id: findingId,
        tenantId,
        ruleId: 'FIN-TB-001',
        category: 'FINANCIAL_RECONCILIATION',
        severity: 'CRITICAL',
        datasetId: 'gl.journal_entries',
        details: `Trial balance mismatch! Debits: ${totalDebitsMinorUnits}, Credits: ${totalCreditsMinorUnits}. Discrepancy: ${discrepancy}. Context: ${contextInfo || 'Period close'}`,
      });

      return { isBalanced: false, discrepancy, finding };
    }

    return { isBalanced: true, discrepancy: 0 };
  }

  public checkFreshness(
    tenantId: string,
    datasetId: string,
    lastUpdatedIso: string,
    slaSeconds: number
  ): { isFresh: boolean; ageSeconds: number; finding?: QualityFinding } {
    const now = Date.now();
    const lastTime = new Date(lastUpdatedIso).getTime();
    const ageSeconds = Math.max(0, Math.floor((now - lastTime) / 1000));
    const isFresh = ageSeconds <= slaSeconds;

    if (!isFresh) {
      const findingId = `freshness-${datasetId}-${Date.now()}`;
      const finding = this.recordFinding({
        id: findingId,
        tenantId,
        ruleId: 'FRESHNESS-001',
        category: 'FRESHNESS',
        severity: 'HIGH',
        datasetId,
        details: `Dataset ${datasetId} is stale! Age: ${ageSeconds}s, SLA: ${slaSeconds}s`,
      });
      return { isFresh: false, ageSeconds, finding };
    }

    return { isFresh: true, ageSeconds };
  }

  public resolveFinding(findingId: string, note: string): QualityFinding {
    const finding = this.findings.get(findingId);
    if (!finding) {
      throw new Error(`Finding ${findingId} not found`);
    }

    finding.status = 'RESOLVED';
    finding.resolutionNote = note;
    finding.resolvedAt = new Date().toISOString();

    // Check if any open critical/high findings remain for this tenant
    const remainingCritical = Array.from(this.findings.values()).filter(
      (f) => f.tenantId === finding.tenantId && f.status === 'OPEN' && (f.severity === 'CRITICAL' || f.severity === 'HIGH')
    );

    if (remainingCritical.length === 0) {
      // Clear degradation flags
      this.degradedDashboards.delete(`${finding.tenantId}:FINANCE`);
      this.degradedDashboards.delete(`${finding.tenantId}:GENERAL`);
    }

    return finding;
  }

  public listFindings(
    tenantId: string,
    statusFilter?: 'OPEN' | 'RESOLVED' | 'SUPPRESSED'
  ): QualityFinding[] {
    return Array.from(this.findings.values()).filter((f) => {
      if (f.tenantId !== tenantId) return false;
      if (statusFilter && f.status !== statusFilter) return false;
      return true;
    });
  }

  public isDashboardDegraded(tenantId: string, dashboardKey = 'FINANCE'): boolean {
    return this.degradedDashboards.has(`${tenantId}:${dashboardKey}`);
  }
}

export const dataQualityEngineService = new DataQualityEngineService();
