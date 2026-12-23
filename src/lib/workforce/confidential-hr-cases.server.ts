/**
 * Phase 13 V2: Confidential Employee Cases & Workplace Safety Fatigue Alarms
 * POSH / anti-harassment protection, whistleblower isolation from accused managers,
 * and evidence-based fatigue alarms.
 */

export interface ConfidentialHRCase {
  id: string;
  tenantId: string;
  caseNumber: string;
  category: 'POSH_HARASSMENT' | 'WHISTLEBLOWER' | 'RETALIATION' | 'WAGE_DISPUTE';
  complainantPersonId: string;
  accusedPersonId?: string;
  caseStatus: 'OPEN' | 'INVESTIGATING' | 'COMMITTEE_REVIEW' | 'RESOLVED' | 'DISMISSED';
  isConfidential: boolean;
  summaryEncrypted: string;
  assignedInvestigatorId: string;
  resolutionSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CaseAccessGrant {
  caseId: string;
  grantedPersonId: string;
  accessLevel: 'INVESTIGATOR' | 'COMMITTEE_MEMBER' | 'LEGAL_COUNSEL';
  grantedAt: string;
  grantedBy: string;
}

export interface FatigueRiskAlert {
  id: string;
  tenantId: string;
  propertyId: string;
  employeeId: string;
  alertType: 'CONSECUTIVE_DAYS_SURGE' | 'SHORT_TURNAROUND_REST_DEFICIT' | 'EXCESSIVE_OVERTIME';
  severity: 'MEDIUM' | 'HIGH' | 'CRITICAL';
  metricValue: number;
  thresholdValue: number;
  recommendation: string;
  createdAt: string;
}

export class ConfidentialHRCasesService {
  private cases: Map<string, ConfidentialHRCase> = new Map();
  private grants: Map<string, CaseAccessGrant[]> = new Map(); // key: caseId
  private fatigueAlerts: Map<string, FatigueRiskAlert[]> = new Map(); // key: employeeId

  public reset(): void {
    this.cases.clear();
    this.grants.clear();
    this.fatigueAlerts.clear();
  }

  // --- Confidential HR Cases ---
  public fileConfidentialCase(params: {
    id: string;
    tenantId: string;
    caseNumber: string;
    category: 'POSH_HARASSMENT' | 'WHISTLEBLOWER' | 'RETALIATION' | 'WAGE_DISPUTE';
    complainantPersonId: string;
    accusedPersonId?: string;
    summaryEncrypted: string;
    assignedInvestigatorId: string;
  }): ConfidentialHRCase {
    const hrCase: ConfidentialHRCase = {
      id: params.id,
      tenantId: params.tenantId,
      caseNumber: params.caseNumber,
      category: params.category,
      complainantPersonId: params.complainantPersonId,
      accusedPersonId: params.accusedPersonId,
      caseStatus: 'OPEN',
      isConfidential: true,
      summaryEncrypted: params.summaryEncrypted,
      assignedInvestigatorId: params.assignedInvestigatorId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.cases.set(params.id, hrCase);

    // Grant access to assigned investigator
    const grantsList = [
      {
        caseId: params.id,
        grantedPersonId: params.assignedInvestigatorId,
        accessLevel: 'INVESTIGATOR' as const,
        grantedAt: new Date().toISOString(),
        grantedBy: 'SYSTEM',
      },
    ];
    this.grants.set(params.id, grantsList);

    return hrCase;
  }

  /**
   * Access check for reading case details.
   * INVARIANT: The accused supervisor/manager is STRICTLY BLOCKED from viewing case details.
   */
  public getCaseDetails(caseId: string, requestingPersonId: string): ConfidentialHRCase {
    const hrCase = this.cases.get(caseId);
    if (!hrCase) throw new Error(`Confidential case not found: ${caseId}`);

    // If requesting user is the accused party, STRICTLY DENY
    if (hrCase.accusedPersonId && hrCase.accusedPersonId === requestingPersonId) {
      throw new Error(`Access Denied: Accused parties are prohibited from querying confidential case details.`);
    }

    // Check grants
    const grants = this.grants.get(caseId) || [];
    const hasGrant =
      grants.some((g) => g.grantedPersonId === requestingPersonId) ||
      hrCase.complainantPersonId === requestingPersonId;

    if (!hasGrant) {
      throw new Error(`Access Denied: Person ${requestingPersonId} does not possess an authorized access grant for case ${caseId}.`);
    }

    return hrCase;
  }

  // --- Fatigue Risk Alerts ---
  public evaluateFatigueRisk(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    employeeId: string;
    consecutiveDaysWorked: number;
    hoursSinceLastShift: number;
    accumulatedWeeklyHours: number;
  }): FatigueRiskAlert | null {
    if (params.consecutiveDaysWorked >= 6) {
      const alert: FatigueRiskAlert = {
        id: params.id,
        tenantId: params.tenantId,
        propertyId: params.propertyId,
        employeeId: params.employeeId,
        alertType: 'CONSECUTIVE_DAYS_SURGE',
        severity: params.consecutiveDaysWorked >= 7 ? 'CRITICAL' : 'HIGH',
        metricValue: params.consecutiveDaysWorked,
        thresholdValue: 6,
        recommendation: 'Employee has worked 6+ consecutive days. Immediate 24h rest period required.',
        createdAt: new Date().toISOString(),
      };
      const list = this.fatigueAlerts.get(params.employeeId) || [];
      list.push(alert);
      this.fatigueAlerts.set(params.employeeId, list);
      return alert;
    }

    if (params.hoursSinceLastShift < 11.0 && params.hoursSinceLastShift > 0) {
      const alert: FatigueRiskAlert = {
        id: params.id,
        tenantId: params.tenantId,
        propertyId: params.propertyId,
        employeeId: params.employeeId,
        alertType: 'SHORT_TURNAROUND_REST_DEFICIT',
        severity: 'HIGH',
        metricValue: params.hoursSinceLastShift,
        thresholdValue: 11.0,
        recommendation: `Turnaround rest is only ${params.hoursSinceLastShift.toFixed(1)}h. Rest deficit requires supervisor intervention.`,
        createdAt: new Date().toISOString(),
      };
      const list = this.fatigueAlerts.get(params.employeeId) || [];
      list.push(alert);
      this.fatigueAlerts.set(params.employeeId, list);
      return alert;
    }

    return null;
  }

  public getFatigueAlerts(employeeId: string): FatigueRiskAlert[] {
    return this.fatigueAlerts.get(employeeId) || [];
  }
}

export const confidentialHRCases = new ConfidentialHRCasesService();
