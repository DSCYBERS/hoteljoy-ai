/**
 * AI Hotel OS — Phase 21: Global Hospitality Investment Intelligence
 * Development & Renovation Studio (PIP Renovations, Conversions & New Builds)
 *
 * Models capital expenditure budgets, milestone draws, phased room closures,
 * and post-completion operational ramp-up curves.
 */

export interface DevelopmentBudget {
  landAcquisitionCost: number;
  hardConstructionCost: number;
  softProfessionalFees: number; // Architecture, MEP engineering, permitting, legal
  ffeOsAndE: number; // Furniture, Fixtures & Equipment + Operating Supplies & Equipment
  preOpeningExpense: number; // Staff recruitment, training, trial stays, pre-marketing
  contingencyReserve: number; // Typically 5% - 10%
  totalDevelopmentCost: number;
}

export interface ConstructionMilestone {
  milestoneId: string;
  name: string;
  monthNumber: number;
  drawPercentage: number;
  drawAmount: number;
  inspectionRequired: boolean;
  architectSignOffRequired: boolean;
  status: 'PENDING' | 'IN_PROGRESS' | 'CERTIFIED' | 'DISBURSED';
}

export interface RenovationDisplacementPlan {
  totalRooms: number;
  renovationPhases: {
    phaseNumber: number;
    durationMonths: number;
    roomsOutOfService: number;
    revenueDisplacementPct: number; // e.g. 0.25 (25% revenue loss during phase)
  }[];
  totalDisplacedRoomNights: number;
  estimatedRevenueLoss: number;
}

export interface PostCompletionRampUp {
  year1StabilizationPct: number; // e.g. 70% of mature RevPAR
  year2StabilizationPct: number; // e.g. 85% of mature RevPAR
  year3StabilizationPct: number; // e.g. 100% of mature RevPAR (fully stabilized)
}

export interface ProjectDevelopmentPlan {
  projectId: string;
  dealId: string;
  projectName: string;
  projectType: 'NEW_BUILD' | 'ADAPTIVE_REUSE' | 'PIP_RENOVATION' | 'BRAND_CONVERSION';
  roomCount: number;
  targetOpeningDate: string;
  durationMonths: number;
  budget: DevelopmentBudget;
  costPerKey: number;
  milestones: ConstructionMilestone[];
  displacementPlan?: RenovationDisplacementPlan;
  rampUp: PostCompletionRampUp;
  createdAt: string;
  updatedAt: string;
}

export class DevelopmentRenovationStudio {
  private projects: Map<string, ProjectDevelopmentPlan> = new Map();

  public createProjectPlan(params: {
    projectId: string;
    dealId: string;
    projectName: string;
    projectType: 'NEW_BUILD' | 'ADAPTIVE_REUSE' | 'PIP_RENOVATION' | 'BRAND_CONVERSION';
    roomCount: number;
    targetOpeningDate: string;
    durationMonths: number;
    budgetComponents: {
      landAcquisitionCost?: number;
      hardConstructionCost: number;
      softProfessionalFees: number;
      ffeOsAndE: number;
      preOpeningExpense: number;
      contingencyPct?: number; // e.g. 0.08 for 8%
    };
    milestoneDraws?: { name: string; monthNumber: number; pct: number }[];
    renovationPhases?: { phaseNumber: number; durationMonths: number; roomsOutOfService: number; revenueDisplacementPct: number }[];
    adrBaseline?: number;
  }): ProjectDevelopmentPlan {
    const { budgetComponents, roomCount } = params;
    const land = budgetComponents.landAcquisitionCost ?? 0;
    const hard = budgetComponents.hardConstructionCost;
    const soft = budgetComponents.softProfessionalFees;
    const ffe = budgetComponents.ffeOsAndE;
    const preOpening = budgetComponents.preOpeningExpense;
    
    const subtotal = land + hard + soft + ffe + preOpening;
    const contingencyRate = budgetComponents.contingencyPct ?? 0.08;
    const contingency = Math.round(subtotal * contingencyRate);
    const totalDevelopmentCost = subtotal + contingency;

    const costPerKey = Math.round(totalDevelopmentCost / roomCount);

    // Milestones
    const defaultMilestones = [
      { name: 'Groundbreaking / Site Prep', monthNumber: 1, pct: 0.15 },
      { name: 'Substructure & Framing', monthNumber: Math.max(2, Math.round(params.durationMonths * 0.3)), pct: 0.30 },
      { name: 'MEP Rough-in & Enclosure', monthNumber: Math.max(3, Math.round(params.durationMonths * 0.6)), pct: 0.25 },
      { name: 'Interior Finishes & FF&E Installation', monthNumber: Math.max(4, Math.round(params.durationMonths * 0.85)), pct: 0.20 },
      { name: 'Final Commissioning & Substantial Completion', monthNumber: params.durationMonths, pct: 0.10 },
    ];

    const inputMilestones = params.milestoneDraws ?? defaultMilestones;
    const milestones: ConstructionMilestone[] = inputMilestones.map((m, idx) => ({
      milestoneId: `ms_${params.projectId}_${idx + 1}`,
      name: m.name,
      monthNumber: m.monthNumber,
      drawPercentage: m.pct,
      drawAmount: Math.round(totalDevelopmentCost * m.pct),
      inspectionRequired: true,
      architectSignOffRequired: true,
      status: 'PENDING',
    }));

    // Displacement Plan if PIP Renovation
    let displacementPlan: RenovationDisplacementPlan | undefined = undefined;
    if (params.renovationPhases && params.renovationPhases.length > 0) {
      let totalDisplacedNights = 0;
      let estimatedLoss = 0;
      const adr = params.adrBaseline ?? 150;

      for (const phase of params.renovationPhases) {
        const days = phase.durationMonths * 30;
        const phaseNights = phase.roomsOutOfService * days;
        totalDisplacedNights += phaseNights;
        estimatedLoss += Math.round(phaseNights * adr * 0.70); // assuming 70% normal occupancy
      }

      displacementPlan = {
        totalRooms: roomCount,
        renovationPhases: params.renovationPhases,
        totalDisplacedRoomNights: totalDisplacedNights,
        estimatedRevenueLoss: estimatedLoss,
      };
    }

    const rampUp: PostCompletionRampUp = {
      year1StabilizationPct: 0.75,
      year2StabilizationPct: 0.90,
      year3StabilizationPct: 1.00,
    };

    const project: ProjectDevelopmentPlan = {
      projectId: params.projectId,
      dealId: params.dealId,
      projectName: params.projectName,
      projectType: params.projectType,
      roomCount,
      targetOpeningDate: params.targetOpeningDate,
      durationMonths: params.durationMonths,
      budget: {
        landAcquisitionCost: land,
        hardConstructionCost: hard,
        softProfessionalFees: soft,
        ffeOsAndE: ffe,
        preOpeningExpense: preOpening,
        contingencyReserve: contingency,
        totalDevelopmentCost,
      },
      costPerKey,
      milestones,
      displacementPlan,
      rampUp,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.projects.set(params.projectId, project);
    return project;
  }

  public updateMilestoneStatus(
    projectId: string,
    milestoneId: string,
    newStatus: 'PENDING' | 'IN_PROGRESS' | 'CERTIFIED' | 'DISBURSED'
  ): ConstructionMilestone {
    const project = this.projects.get(projectId);
    if (!project) throw new Error(`Project plan ${projectId} not found`);

    const milestone = project.milestones.find((m) => m.milestoneId === milestoneId);
    if (!milestone) throw new Error(`Milestone ${milestoneId} not found in project ${projectId}`);

    milestone.status = newStatus;
    project.updatedAt = new Date().toISOString();
    return milestone;
  }

  public getProject(projectId: string): ProjectDevelopmentPlan | undefined {
    return this.projects.get(projectId);
  }

  public reset(): void {
    this.projects.clear();
  }
}

export const developmentRenovationStudio = new DevelopmentRenovationStudio();
