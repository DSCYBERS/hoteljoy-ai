/**
 * Phase 16: Property Onboarding Factory & Implementation Framework
 * Automates property onboarding with templates and enforces Phase 15 assurance gates before live activation.
 */

export type PropertyTemplate = 'BOUTIQUE_HOTEL' | 'LUXURY_RESORT' | 'AIRPORT_TRANSIT' | 'EXTENDED_STAY';

export type CheckpointStatus = 'PENDING' | 'IN_REVIEW' | 'PASSED' | 'REJECTED' | 'WAIVED';

export interface OnboardingCheckpoint {
  code: string;
  name: string;
  requiredRole: string;
  status: CheckpointStatus;
  completedBy?: string;
  evidenceNotes?: string;
  completedAt?: string;
}

export interface OnboardingProject {
  id: string;
  organizationId: string;
  propertyId: string;
  propertyName: string;
  templateName: PropertyTemplate;
  targetGoLive?: string;
  currentPhase: string;
  progressPct: number;
  status: 'IN_PROGRESS' | 'READY_FOR_ASSURANCE' | 'GATE_FAILED' | 'ACTIVATED' | 'ABANDONED';
  checkpoints: OnboardingCheckpoint[];
  phase15GatePassed: boolean;
  phase15GateToken?: string;
  createdAt: string;
  updatedAt: string;
}

const DEFAULT_CHECKPOINTS: Array<{ code: string; name: string; requiredRole: string }> = [
  { code: 'ORG_HIERARCHY', name: 'Legal Organization Hierarchy & Tax Profiles', requiredRole: 'FINANCE_DIRECTOR' },
  { code: 'ROOM_INVENTORY', name: 'Physical Room Classes & Lock Mappings', requiredRole: 'FRONT_OFFICE_MANAGER' },
  { code: 'RATE_PLANS', name: 'Revenue Rate Plans & Cancellation Policies', requiredRole: 'REVENUE_MANAGER' },
  { code: 'STAFF_RBAC', name: 'Staff User Enrollment & MFA Enforcement', requiredRole: 'SECURITY_ADMIN' },
  { code: 'HARDWARE_GATEWAY', name: 'IoT Edge Lock & KDS Gateway Pairing', requiredRole: 'IT_OPERATIONS' },
  { code: 'OTA_CHANNEL_MAPPING', name: 'OTA Channel ARI Distribution Verification', requiredRole: 'CHANNEL_MANAGER' },
  { code: 'PAYMENT_GATEWAY', name: 'Merchant Payment Gateway Webhook Audit', requiredRole: 'FINANCE_DIRECTOR' },
  { code: 'STAFF_TRAINING', name: 'Front Desk & Operations Certification Quiz', requiredRole: 'HR_TRAINING_LEAD' },
  { code: 'PHASE15_GATE_CLEARANCE', name: 'Phase 15 Production Assurance Authority Sign-off', requiredRole: 'SRE_RELEASE_AUTHORITY' },
];

class PropertyOnboardingFactory {
  private projects = new Map<string, OnboardingProject>(); // propertyId -> project

  public createOnboardingProject(params: {
    organizationId: string;
    propertyId: string;
    propertyName: string;
    templateName: PropertyTemplate;
    targetGoLive?: string;
  }): OnboardingProject {
    if (this.projects.has(params.propertyId)) {
      throw new Error(`Onboarding project for property ${params.propertyId} already exists`);
    }

    const checkpoints: OnboardingCheckpoint[] = DEFAULT_CHECKPOINTS.map((cp) => ({
      code: cp.code,
      name: cp.name,
      requiredRole: cp.requiredRole,
      status: 'PENDING',
    }));

    const project: OnboardingProject = {
      id: `onb_${Math.random().toString(36).substring(2, 11)}`,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      propertyName: params.propertyName,
      templateName: params.templateName,
      targetGoLive: params.targetGoLive,
      currentPhase: 'CONFIGURATION',
      progressPct: 0,
      status: 'IN_PROGRESS',
      checkpoints,
      phase15GatePassed: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.projects.set(params.propertyId, project);
    return project;
  }

  public getProject(propertyId: string): OnboardingProject | null {
    return this.projects.get(propertyId) || null;
  }

  public completeCheckpoint(params: {
    propertyId: string;
    checkpointCode: string;
    completedBy: string;
    evidenceNotes: string;
    status?: CheckpointStatus;
  }): OnboardingProject {
    const project = this.projects.get(params.propertyId);
    if (!project) {
      throw new Error(`Onboarding project for property ${params.propertyId} not found`);
    }

    const cp = project.checkpoints.find((c) => c.code === params.checkpointCode);
    if (!cp) {
      throw new Error(`Checkpoint ${params.checkpointCode} not recognized`);
    }

    cp.status = params.status ?? 'PASSED';
    cp.completedBy = params.completedBy;
    cp.evidenceNotes = params.evidenceNotes;
    cp.completedAt = new Date().toISOString();

    // Recalculate progress
    const passedCount = project.checkpoints.filter((c) => c.status === 'PASSED' || c.status === 'WAIVED').length;
    project.progressPct = Math.round((passedCount / project.checkpoints.length) * 100);
    project.updatedAt = new Date().toISOString();

    if (project.progressPct >= 88 && !project.phase15GatePassed) {
      project.currentPhase = 'VERIFICATION';
      project.status = 'READY_FOR_ASSURANCE';
    }

    return project;
  }

  public recordPhase15GateVerification(params: {
    propertyId: string;
    verificationToken: string;
    passed: boolean;
    verificationReportSummary?: string;
  }): OnboardingProject {
    const project = this.projects.get(params.propertyId);
    if (!project) {
      throw new Error(`Onboarding project for property ${params.propertyId} not found`);
    }

    if (!params.passed) {
      project.status = 'GATE_FAILED';
      project.phase15GatePassed = false;
      const cp = project.checkpoints.find((c) => c.code === 'PHASE15_GATE_CLEARANCE');
      if (cp) {
        cp.status = 'REJECTED';
        cp.evidenceNotes = params.verificationReportSummary ?? 'Phase 15 verification failed assurance criteria';
      }
      return project;
    }

    project.phase15GatePassed = true;
    project.phase15GateToken = params.verificationToken;
    this.completeCheckpoint({
      propertyId: params.propertyId,
      checkpointCode: 'PHASE15_GATE_CLEARANCE',
      completedBy: 'PHASE15_ASSURANCE_AUTHORITY',
      evidenceNotes: `Verified with token ${params.verificationToken}: ${params.verificationReportSummary ?? 'All criteria satisfied'}`,
    });

    return project;
  }

  public activateProperty(params: { propertyId: string; actorId: string }): OnboardingProject {
    const project = this.projects.get(params.propertyId);
    if (!project) {
      throw new Error(`Onboarding project for property ${params.propertyId} not found`);
    }

    // Mandatory gate: Phase 15 must have passed
    if (!project.phase15GatePassed) {
      throw new Error(
        `Property ${params.propertyId} CANNOT be activated: Phase 15 Production Assurance Gate has not passed!`
      );
    }

    const unfinished = project.checkpoints.filter((c) => c.status === 'PENDING' || c.status === 'REJECTED');
    if (unfinished.length > 0) {
      throw new Error(
        `Property ${params.propertyId} cannot be activated: Unfinished checkpoints: ${unfinished.map((u) => u.code).join(', ')}`
      );
    }

    project.status = 'ACTIVATED';
    project.currentPhase = 'LIVE_OPERATIONS';
    project.progressPct = 100;
    project.updatedAt = new Date().toISOString();
    return project;
  }

  public reset(): void {
    this.projects.clear();
  }
}

export const propertyOnboardingFactory = new PropertyOnboardingFactory();
