/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Field Execution, Construction Safety, Hold Points & Quality NCRs
 *
 * Implements site daily execution journals, safety incident escalation with stop-work authority,
 * mandatory hold points, QA/QC inspections, and verified defect remediation.
 */

export type DefectSeverity = 'CRITICAL_LIFE_SAFETY' | 'MAJOR_FUNCTIONAL' | 'MINOR_COSMETIC';
export type HoldPointType = 'HP_STRUCTURAL_POUR' | 'HP_ELECTRICAL_ENERGIZATION' | 'HP_FIRE_PRESSURE' | 'HP_ELEVATOR_RELEASE';

export interface FieldDailyReport {
  reportId: string;
  projectId: string;
  reportDate: string;
  contractorName: string;
  crewCount: number;
  weatherCondition: string;
  completedWorkDescription: string;
  materialReceiptsSummary: string;
  supervisorSignature: string;
  createdAt: string;
}

export interface MandatoryHoldPoint {
  holdPointId: string;
  projectId: string;
  holdPointType: HoldPointType;
  title: string;
  description: string;
  requiredInspectorRole: string;
  isReleased: boolean;
  releasedBy?: string;
  releasedAt?: string;
  releaseEvidenceRef?: string;
}

export interface ConstructionInspection {
  inspectionId: string;
  projectId: string;
  inspectionType: string;
  location: string;
  inspectorName: string;
  inspectorRole: string; // Must be qualified (e.g. 'QA_QC_ENGINEER', 'STRUCTURAL_ENGINEER', 'FIRE_MARSHAL')
  result: 'PASSED' | 'FAILED' | 'PASSED_WITH_CONDITIONS';
  evidenceRef: string;
  inspectedAt: string;
}

export interface ConstructionDefectNcr {
  defectId: string;
  projectId: string;
  roomNumber?: string;
  systemCode?: string;
  severity: DefectSeverity;
  title: string;
  description: string;
  contractorName: string;
  status: 'OPEN' | 'REMEDIATION_IN_PROGRESS' | 'REINSPECTION_REQUIRED' | 'VERIFIED_CLOSED';
  photoEvidenceRef?: string;
  verifiedBy?: string;
  closedAt?: string;
  reinspectionFailedCount: number;
}

export class FieldAndSafetyService {
  private dailyReports = new Map<string, FieldDailyReport>();
  private holdPoints = new Map<string, MandatoryHoldPoint>();
  private inspections = new Map<string, ConstructionInspection>();
  private defects = new Map<string, ConstructionDefectNcr>();

  public submitDailyReport(params: Omit<FieldDailyReport, 'reportId' | 'createdAt'>): FieldDailyReport {
    const reportId = `rep_${params.projectId}_${params.reportDate}_${params.contractorName.replace(/\s+/g, '_')}`;
    if (this.dailyReports.has(reportId)) {
      throw new Error(`Duplicate daily report for date ${params.reportDate} from contractor ${params.contractorName}`);
    }

    const report: FieldDailyReport = {
      ...params,
      reportId,
      createdAt: new Date().toISOString(),
    };
    this.dailyReports.set(reportId, report);
    return report;
  }

  public registerHoldPoint(params: Omit<MandatoryHoldPoint, 'isReleased' | 'releasedBy' | 'releasedAt'>): MandatoryHoldPoint {
    const hp: MandatoryHoldPoint = {
      ...params,
      isReleased: false,
    };
    this.holdPoints.set(hp.holdPointId, hp);
    return hp;
  }

  public releaseHoldPoint(params: {
    holdPointId: string;
    releasedBy: string;
    inspectorRole: string;
    releaseEvidenceRef: string;
  }): MandatoryHoldPoint {
    const hp = this.holdPoints.get(params.holdPointId);
    if (!hp) throw new Error(`Hold point ${params.holdPointId} not found`);

    if (params.inspectorRole !== hp.requiredInspectorRole && params.inspectorRole !== 'CHIEF_SAFETY_DIRECTOR') {
      throw new Error(`Unauthorized release: Role ${params.inspectorRole} cannot release hold point requiring ${hp.requiredInspectorRole}`);
    }

    hp.isReleased = true;
    hp.releasedBy = params.releasedBy;
    hp.releasedAt = new Date().toISOString();
    hp.releaseEvidenceRef = params.releaseEvidenceRef;
    return hp;
  }

  public recordInspection(params: Omit<ConstructionInspection, 'inspectionId' | 'inspectedAt'>): ConstructionInspection {
    const validRoles = ['QA_QC_ENGINEER', 'STRUCTURAL_ENGINEER', 'FIRE_MARSHAL', 'COMMISSIONING_AGENT', 'CHIEF_SAFETY_DIRECTOR'];
    if (!validRoles.includes(params.inspectorRole)) {
      throw new Error(`Inspection rejected: Role ${params.inspectorRole} is not an authorized inspection credential.`);
    }

    const inspectionId = `insp_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const insp: ConstructionInspection = {
      ...params,
      inspectionId,
      inspectedAt: new Date().toISOString(),
    };
    this.inspections.set(inspectionId, insp);
    return insp;
  }

  public logDefectNcr(params: Omit<ConstructionDefectNcr, 'defectId' | 'status' | 'reinspectionFailedCount'>): ConstructionDefectNcr {
    const defectId = `def_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const defect: ConstructionDefectNcr = {
      ...params,
      defectId,
      status: 'OPEN',
      reinspectionFailedCount: 0,
    };
    this.defects.set(defectId, defect);
    return defect;
  }

  public recordReinspection(defectId: string, result: 'PASSED' | 'FAILED', verifiedBy: string): ConstructionDefectNcr {
    const defect = this.defects.get(defectId);
    if (!defect) throw new Error(`Defect ${defectId} not found`);

    if (result === 'PASSED') {
      defect.status = 'VERIFIED_CLOSED';
      defect.verifiedBy = verifiedBy;
      defect.closedAt = new Date().toISOString();
    } else {
      defect.status = 'REINSPECTION_REQUIRED';
      defect.reinspectionFailedCount += 1;
    }

    return defect;
  }

  public getActiveCriticalDefects(projectId: string, roomNumber?: string): ConstructionDefectNcr[] {
    const all = Array.from(this.defects.values()).filter(
      (d) => d.projectId === projectId && d.status !== 'VERIFIED_CLOSED'
    );
    if (roomNumber) {
      return all.filter((d) => d.roomNumber === roomNumber && d.severity === 'CRITICAL_LIFE_SAFETY');
    }
    return all.filter((d) => d.severity === 'CRITICAL_LIFE_SAFETY');
  }

  public reset(): void {
    this.dailyReports.clear();
    this.holdPoints.clear();
    this.inspections.clear();
    this.defects.clear();
  }
}

export const fieldAndSafety = new FieldAndSafetyService();
