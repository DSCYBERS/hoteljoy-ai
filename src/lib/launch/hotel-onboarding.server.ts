// AI HOTEL OS — PHASE 7
// Hotel Onboarding & Implementation Lifecycle State Machine

export type OnboardingStage =
  | 'LEAD'
  | 'QUALIFIED'
  | 'CONTRACT_REVIEW'
  | 'SIGNED'
  | 'TECHNICAL_ASSESSMENT'
  | 'MIGRATION_PREPARATION'
  | 'CONFIGURATION'
  | 'TESTING'
  | 'PARALLEL_OPERATIONS'
  | 'CUTOVER_READY'
  | 'GO_LIVE'
  | 'STABILIZATION'
  | 'ACCEPTED'
  | 'ON_HOLD'
  | 'CANCELLED';

export interface HotelImplementationProject {
  id: string;
  organizationId: string;
  propertyId: string;
  hotelName: string;
  roomCount: number;
  stage: OnboardingStage;
  incumbentPms?: string;
  incumbentChannelManager?: string;
  assignedImplementationLead: string;
  hotelDecisionMaker: string;
  isAuthorized: boolean;
  authorizedAt?: string;
  targetGoLiveDate: string;
  actualGoLiveDate?: string;
  milestones: Array<{ id: string; title: string; isCompleted: boolean; completedAt?: string }>;
  createdAt: string;
  updatedAt: string;
}

export class HotelOnboardingService {
  private static projects: Map<string, HotelImplementationProject> = new Map();

  static createProject(params: {
    organizationId: string;
    propertyId: string;
    hotelName: string;
    roomCount: number;
    incumbentPms?: string;
    incumbentChannelManager?: string;
    assignedImplementationLead: string;
    hotelDecisionMaker: string;
    targetGoLiveDate: string;
  }): HotelImplementationProject {
    const id = `prj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();

    const standardMilestones = [
      { id: 'm1_contract', title: 'Contract & Data Authorization Signed', isCompleted: false },
      { id: 'm2_assessment', title: 'Technical Assessment & Room Inventory Audit', isCompleted: false },
      { id: 'm3_migration', title: 'Reservation & Financial Data Migration', isCompleted: false },
      { id: 'm4_training', title: 'Staff Role Training & Certification', isCompleted: false },
      { id: 'm5_cutover', title: 'Controlled Cutover & Single-Writer Confirmation', isCompleted: false },
      { id: 'm6_acceptance', title: 'Hotel Owner Digital UAT Acceptance', isCompleted: false },
    ];

    const project: HotelImplementationProject = {
      id,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      hotelName: params.hotelName,
      roomCount: params.roomCount,
      stage: 'LEAD',
      incumbentPms: params.incumbentPms || 'Unknown Legacy PMS',
      incumbentChannelManager: params.incumbentChannelManager || 'None / Manual Extranet',
      assignedImplementationLead: params.assignedImplementationLead,
      hotelDecisionMaker: params.hotelDecisionMaker,
      isAuthorized: false,
      targetGoLiveDate: params.targetGoLiveDate,
      milestones: standardMilestones,
      createdAt: now,
      updatedAt: now,
    };

    this.projects.set(id, project);
    return project;
  }

  static authorizeProject(projectId: string, decisionMakerSignature: string): HotelImplementationProject {
    const p = this.projects.get(projectId);
    if (!p) throw new Error('Implementation project not found');

    p.isAuthorized = true;
    p.authorizedAt = new Date().toISOString();
    p.stage = 'SIGNED';
    p.milestones[0].isCompleted = true;
    p.milestones[0].completedAt = p.authorizedAt;
    p.updatedAt = p.authorizedAt;
    return p;
  }

  static transitionStage(projectId: string, nextStage: OnboardingStage): HotelImplementationProject {
    const p = this.projects.get(projectId);
    if (!p) throw new Error('Implementation project not found');

    // Rule: Cannot proceed past CONTRACT_REVIEW without explicit customer legal authorization
    if (!p.isAuthorized && nextStage !== 'LEAD' && nextStage !== 'QUALIFIED' && nextStage !== 'CONTRACT_REVIEW') {
      throw new Error(`Onboarding Authorization Error: Customer legal authorization required before entering '${nextStage}'.`);
    }

    p.stage = nextStage;
    p.updatedAt = new Date().toISOString();

    if (nextStage === 'GO_LIVE') {
      p.actualGoLiveDate = new Date().toISOString().slice(0, 10);
    }
    return p;
  }

  static completeMilestone(projectId: string, milestoneId: string): HotelImplementationProject {
    const p = this.projects.get(projectId);
    if (!p) throw new Error('Implementation project not found');

    const m = p.milestones.find((item) => item.id === milestoneId);
    if (m) {
      m.isCompleted = true;
      m.completedAt = new Date().toISOString();
      p.updatedAt = m.completedAt;
    }
    return p;
  }

  static getProject(projectId: string): HotelImplementationProject | undefined {
    return this.projects.get(projectId);
  }

  static listProjects(organizationId?: string): HotelImplementationProject[] {
    const all = Array.from(this.projects.values());
    if (organizationId) return all.filter((p) => p.organizationId === organizationId);
    return all;
  }

  static reset(): void {
    this.projects.clear();
  }
}
