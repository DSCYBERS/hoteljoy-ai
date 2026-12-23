/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Project Governance, Charter & Lifecycle State Machine
 *
 * Governs development project initialization from Phase 21 investments, legal entity
 * authorization, charter baselines, and sequential state transitions.
 */

import crypto from 'node:crypto';

export type ProjectLifecycleStage =
  | 'DRAFT'
  | 'INITIATION_REVIEW'
  | 'CHARTER_APPROVAL'
  | 'BASELINE_PLANNING'
  | 'DESIGN_IN_PROGRESS'
  | 'PROCUREMENT_IN_PROGRESS'
  | 'CONSTRUCTION_IN_PROGRESS'
  | 'INSPECTION_IN_PROGRESS'
  | 'COMMISSIONING_IN_PROGRESS'
  | 'PREOPENING_PREPARATION'
  | 'READINESS_REVIEW'
  | 'SOFT_OPENING_ELIGIBLE'
  | 'SOFT_OPENING'
  | 'OPENING_APPROVAL_PENDING'
  | 'OPENING_APPROVED'
  | 'OPERATIONS_HANDOVER'
  | 'WARRANTY_DEFECT_PERIOD'
  | 'CLOSED';

export const ORDERED_LIFECYCLE_STAGES: ProjectLifecycleStage[] = [
  'DRAFT',
  'INITIATION_REVIEW',
  'CHARTER_APPROVAL',
  'BASELINE_PLANNING',
  'DESIGN_IN_PROGRESS',
  'PROCUREMENT_IN_PROGRESS',
  'CONSTRUCTION_IN_PROGRESS',
  'INSPECTION_IN_PROGRESS',
  'COMMISSIONING_IN_PROGRESS',
  'PREOPENING_PREPARATION',
  'READINESS_REVIEW',
  'SOFT_OPENING_ELIGIBLE',
  'SOFT_OPENING',
  'OPENING_APPROVAL_PENDING',
  'OPENING_APPROVED',
  'OPERATIONS_HANDOVER',
  'WARRANTY_DEFECT_PERIOD',
  'CLOSED',
];

export interface ProjectCharter {
  charterId: string;
  projectId: string;
  scopeSummary: string;
  targetKeyCount: number;
  approvedBudgetUsd: number;
  contingencyBudgetUsd: number;
  targetOpeningDate: string;
  sponsorSignoffName: string;
  sponsorSignoffDate: string;
  status: 'DRAFT' | 'APPROVED' | 'SUPERSEDED';
}

export interface DevelopmentProject {
  projectId: string;
  dealId: string; // Phase 21 Investment Deal Reference
  legalEntityId: string;
  projectName: string;
  projectCode: string;
  projectType: 'NEW_BUILD_HOTEL' | 'MAJOR_RENOVATION' | 'BRAND_CONVERSION' | 'HOTEL_EXPANSION';
  roomCount: number;
  currentStage: ProjectLifecycleStage;
  targetOpeningDate: string;
  approvedBudgetUsd: number;
  contingencyBudgetUsd: number;
  sponsorName: string;
  projectManager: string;
  isBlocked: boolean;
  blockerReason?: string;
  charter?: ProjectCharter;
  assignedContractorIds: string[];
  createdAt: string;
  updatedAt: string;
}

export class ProjectGovernanceService {
  private projects = new Map<string, DevelopmentProject>();
  private approvedInvestments = new Set<string>(); // dealIds that have Phase 21 IC approval

  /**
   * Register an investment deal as formally approved by Phase 21 Investment Committee
   */
  public registerApprovedInvestment(dealId: string): void {
    this.approvedInvestments.add(dealId);
  }

  public isInvestmentApproved(dealId: string): boolean {
    return this.approvedInvestments.has(dealId);
  }

  /**
   * Create a new Development Project linked to an authorized Phase 21 investment
   */
  public createProject(params: {
    projectId?: string;
    dealId: string;
    legalEntityId: string;
    projectName: string;
    projectCode: string;
    projectType: DevelopmentProject['projectType'];
    roomCount: number;
    targetOpeningDate: string;
    approvedBudgetUsd: number;
    contingencyBudgetUsd?: number;
    sponsorName: string;
    projectManager: string;
  }): DevelopmentProject {
    if (!this.approvedInvestments.has(params.dealId)) {
      throw new Error(`Cannot initialize project: Phase 21 investment deal ${params.dealId} is not approved by Investment Committee.`);
    }

    if (params.roomCount <= 0) {
      throw new Error('Room count must be strictly greater than zero.');
    }

    if (params.approvedBudgetUsd <= 0) {
      throw new Error('Approved budget must be greater than zero.');
    }

    // Duplicate projectCode check
    for (const proj of this.projects.values()) {
      if (proj.projectCode === params.projectCode) {
        throw new Error(`Project code ${params.projectCode} already exists. Duplicate rejected.`);
      }
    }

    const projectId = params.projectId || `proj_${crypto.randomUUID()}`;

    const project: DevelopmentProject = {
      projectId,
      dealId: params.dealId,
      legalEntityId: params.legalEntityId,
      projectName: params.projectName,
      projectCode: params.projectCode,
      projectType: params.projectType,
      roomCount: params.roomCount,
      currentStage: 'DRAFT',
      targetOpeningDate: params.targetOpeningDate,
      approvedBudgetUsd: params.approvedBudgetUsd,
      contingencyBudgetUsd: params.contingencyBudgetUsd ?? Math.round(params.approvedBudgetUsd * 0.08),
      sponsorName: params.sponsorName,
      projectManager: params.projectManager,
      isBlocked: false,
      assignedContractorIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.projects.set(projectId, project);
    return project;
  }

  public getProject(projectId: string): DevelopmentProject | undefined {
    return this.projects.get(projectId);
  }

  public listProjects(legalEntityId?: string): DevelopmentProject[] {
    const all = Array.from(this.projects.values());
    if (legalEntityId) {
      return all.filter((p) => p.legalEntityId === legalEntityId);
    }
    return all;
  }

  /**
   * Advance project lifecycle stage sequentially
   */
  public advanceStage(projectId: string, targetStage: ProjectLifecycleStage, actorRole: string): DevelopmentProject {
    const project = this.projects.get(projectId);
    if (!project) throw new Error(`Project ${projectId} not found.`);

    if (project.isBlocked) {
      throw new Error(`Project is in BLOCKED status: ${project.blockerReason}. Stage progression prohibited.`);
    }

    const currentIndex = ORDERED_LIFECYCLE_STAGES.indexOf(project.currentStage);
    const targetIndex = ORDERED_LIFECYCLE_STAGES.indexOf(targetStage);

    if (targetIndex < 0) {
      throw new Error(`Invalid target stage: ${targetStage}`);
    }

    if (targetIndex > currentIndex + 1) {
      throw new Error(
        `Invalid stage transition: Cannot jump from ${project.currentStage} to ${targetStage}. Sequential progression required.`
      );
    }

    project.currentStage = targetStage;
    project.updatedAt = new Date().toISOString();
    return project;
  }

  public approveCharter(projectId: string, charterParams: {
    scopeSummary: string;
    sponsorSignoffName: string;
  }): ProjectCharter {
    const project = this.projects.get(projectId);
    if (!project) throw new Error(`Project ${projectId} not found.`);

    const charter: ProjectCharter = {
      charterId: `charter_${project.projectId}`,
      projectId: project.projectId,
      scopeSummary: charterParams.scopeSummary,
      targetKeyCount: project.roomCount,
      approvedBudgetUsd: project.approvedBudgetUsd,
      contingencyBudgetUsd: project.contingencyBudgetUsd,
      targetOpeningDate: project.targetOpeningDate,
      sponsorSignoffName: charterParams.sponsorSignoffName,
      sponsorSignoffDate: new Date().toISOString(),
      status: 'APPROVED',
    };

    project.charter = charter;
    project.currentStage = 'CHARTER_APPROVAL';
    project.updatedAt = new Date().toISOString();
    return charter;
  }

  public setBlocker(projectId: string, isBlocked: boolean, reason?: string): DevelopmentProject {
    const project = this.projects.get(projectId);
    if (!project) throw new Error(`Project ${projectId} not found.`);
    project.isBlocked = isBlocked;
    project.blockerReason = reason;
    project.updatedAt = new Date().toISOString();
    return project;
  }

  public reset(): void {
    this.projects.clear();
    this.approvedInvestments.clear();
  }
}

export const projectGovernance = new ProjectGovernanceService();
