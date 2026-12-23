// AI HOTEL OS — PHASE 7 V2
// Enterprise Hotel Implementation CRM, Technical Assessment & Risk Engine

export type EnterpriseImplementationStage =
  | 'LEAD'
  | 'QUALIFIED'
  | 'CONTRACT_NEGOTIATION'
  | 'SIGNED'
  | 'TECHNICAL_ASSESSMENT'
  | 'PROJECT_KICKOFF'
  | 'CONFIGURATION'
  | 'DATA_MIGRATION'
  | 'USER_TRAINING'
  | 'UAT'
  | 'PARALLEL_VALIDATION'
  | 'CUTOVER_APPROVAL'
  | 'LIVE_ACTIVATION'
  | 'STABILIZATION'
  | 'CUSTOMER_ACCEPTANCE'
  | 'ONGOING_SUPPORT';

export type RequirementClassification =
  | 'SUPPORTED'
  | 'CONFIGURATION_REQUIRED'
  | 'DEVELOPMENT_REQUIRED'
  | 'EXTERNAL_AUTHORIZATION_REQUIRED'
  | 'UNSUPPORTED';

export interface ImplementationAssessment {
  id: string;
  projectId: string;
  propertyId: string;
  hotelType: 'BOUTIQUE' | 'RESORT' | 'BUSINESS_HOTEL' | 'CHAIN_PROPERTY';
  roomCount: number;
  floorCount: number;
  fnbOutletsCount: number;
  currentPms: string;
  currentChannelManager: string;
  networkBandwidthMbps: number;
  hardwareConstraints?: string;
  requirements: Array<{
    title: string;
    category: string;
    classification: RequirementClassification;
    notes?: string;
  }>;
  assessedBy: string;
  assessedAt: string;
}

export interface ImplementationProjectV2 {
  id: string;
  organizationId: string;
  propertyId: string;
  hotelName: string;
  roomCount: number;
  stage: EnterpriseImplementationStage;
  assignedImplementationLead: string;
  hotelDecisionMaker: string;
  isAuthorized: boolean;
  authorizedAt?: string;
  targetGoLiveDate: string;
  actualGoLiveDate?: string;
  dependencies: Array<{ id: string; title: string; isResolved: boolean }>;
  risks: Array<{ id: string; title: string; severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'; mitigation: string }>;
  assessment?: ImplementationAssessment;
  createdAt: string;
  updatedAt: string;
}

export interface UatRunRecord {
  id: string;
  projectId: string;
  propertyId: string;
  testSuiteName: string;
  testerName: string;
  status: 'PASSED' | 'FAILED' | 'BLOCKED';
  evidenceUrl?: string;
  signedAt: string;
}

export class HotelImplementationCrmService {
  private static projects: Map<string, ImplementationProjectV2> = new Map();
  private static uatRuns: Map<string, UatRunRecord> = new Map();

  static createProject(params: {
    organizationId: string;
    propertyId: string;
    hotelName: string;
    roomCount: number;
    assignedImplementationLead: string;
    hotelDecisionMaker: string;
    targetGoLiveDate: string;
  }): ImplementationProjectV2 {
    const id = `prj_v2_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();

    const project: ImplementationProjectV2 = {
      id,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      hotelName: params.hotelName,
      roomCount: params.roomCount,
      stage: 'LEAD',
      assignedImplementationLead: params.assignedImplementationLead,
      hotelDecisionMaker: params.hotelDecisionMaker,
      isAuthorized: false,
      targetGoLiveDate: params.targetGoLiveDate,
      dependencies: [
        { id: 'dep_legal', title: 'Customer Signed Data Processing Agreement', isResolved: false },
        { id: 'dep_legacy_export', title: 'Incumbent PMS Master Data Export File', isResolved: false },
        { id: 'dep_channel_creds', title: 'OTA Channel Manager Disconnect Confirmation', isResolved: false },
      ],
      risks: [],
      createdAt: now,
      updatedAt: now,
    };

    this.projects.set(id, project);
    return project;
  }

  static recordAssessment(params: {
    projectId: string;
    propertyId?: string;
    hotelType: ImplementationAssessment['hotelType'];
    roomCount?: number;
    floorCount: number;
    fnbOutletsCount: number;
    currentPms: string;
    currentChannelManager: string;
    networkBandwidthMbps: number;
    hardwareConstraints?: string;
    requirements: ImplementationAssessment['requirements'];
    assessedBy: string;
  }): ImplementationAssessment {
    let p = this.projects.get(params.projectId);
    if (!p) {
      const propId = params.propertyId || 'prop_default';
      p = this.createProject({
        organizationId: 'org_auto',
        propertyId: propId,
        hotelName: 'Assessed Hotel Property',
        roomCount: params.roomCount || 100,
        assignedImplementationLead: params.assessedBy,
        hotelDecisionMaker: 'General Manager',
        targetGoLiveDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      });
      this.projects.set(params.projectId, p);
    }

    const assessment: ImplementationAssessment = {
      id: `assm_${Date.now()}`,
      projectId: params.projectId,
      propertyId: p.propertyId,
      hotelType: params.hotelType,
      roomCount: params.roomCount || p.roomCount,
      floorCount: params.floorCount,
      fnbOutletsCount: params.fnbOutletsCount,
      currentPms: params.currentPms,
      currentChannelManager: params.currentChannelManager,
      networkBandwidthMbps: params.networkBandwidthMbps,
      hardwareConstraints: params.hardwareConstraints,
      requirements: params.requirements,
      assessedBy: params.assessedBy,
      assessedAt: new Date().toISOString(),
    };

    p.assessment = assessment;
    p.updatedAt = assessment.assessedAt;
    return assessment;
  }

  static getAssessment(propertyId: string): ImplementationAssessment | undefined {
    const p = Array.from(this.projects.values()).find((proj) => proj.propertyId === propertyId);
    return p?.assessment;
  }

  static recordUatRun(params: {
    projectId: string;
    propertyId: string;
    testSuiteName: string;
    testerName: string;
    status: 'PASSED' | 'FAILED' | 'BLOCKED';
    evidenceUrl?: string;
  }): UatRunRecord {
    const id = `uat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const record: UatRunRecord = {
      id,
      ...params,
      signedAt: new Date().toISOString(),
    };
    this.uatRuns.set(id, record);
    return record;
  }

  static getUatRuns(propertyId: string): UatRunRecord[] {
    return Array.from(this.uatRuns.values()).filter((u) => u.propertyId === propertyId);
  }

  static logRisk(params: {
    projectId: string;
    title: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    mitigation: string;
  }): void {
    const p = this.projects.get(params.projectId);
    if (!p) throw new Error('Implementation project not found');

    p.risks.push({
      id: `rsk_${Date.now()}`,
      title: params.title,
      severity: params.severity,
      mitigation: params.mitigation,
    });
    p.updatedAt = new Date().toISOString();
  }

  static resolveDependency(projectId: string, dependencyId: string): void {
    const p = this.projects.get(projectId);
    if (!p) throw new Error('Implementation project not found');

    const dep = p.dependencies.find((d) => d.id === dependencyId);
    if (dep) dep.isResolved = true;
    p.updatedAt = new Date().toISOString();
  }

  static authorizeProject(projectId: string, decisionMakerSignature: string): ImplementationProjectV2 {
    const p = this.projects.get(projectId);
    if (!p) throw new Error('Implementation project not found');

    p.isAuthorized = true;
    p.authorizedAt = new Date().toISOString();
    p.stage = 'SIGNED';
    const legalDep = p.dependencies.find((d) => d.id === 'dep_legal');
    if (legalDep) legalDep.isResolved = true;
    p.updatedAt = p.authorizedAt;
    return p;
  }

  static transitionStage(projectId: string, nextStage: EnterpriseImplementationStage): ImplementationProjectV2 {
    const p = this.projects.get(projectId);
    if (!p) throw new Error('Implementation project not found');

    // Rule: Cannot proceed past CONTRACT_NEGOTIATION without legal authorization
    if (!p.isAuthorized && nextStage !== 'LEAD' && nextStage !== 'QUALIFIED' && nextStage !== 'CONTRACT_NEGOTIATION') {
      throw new Error(`Enterprise Authorization Gate: Legal authorization required before advancing to '${nextStage}'.`);
    }

    p.stage = nextStage;
    p.updatedAt = new Date().toISOString();

    if (nextStage === 'LIVE_ACTIVATION') {
      p.actualGoLiveDate = new Date().toISOString().slice(0, 10);
    }
    return p;
  }

  static getProject(projectId: string): ImplementationProjectV2 | undefined {
    return this.projects.get(projectId);
  }

  static listProjects(): ImplementationProjectV2[] {
    return Array.from(this.projects.values());
  }

  static reset(): void {
    this.projects.clear();
    this.uatRuns.clear();
  }
}
