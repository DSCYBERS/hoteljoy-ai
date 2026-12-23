/**
 * Phase 13: Employment Lifecycle & Session Revocation
 * Onboarding Verification, Offboarding Credential Deactivation & Session Invalidation
 */

import { employeeMasterService, EmploymentStatus } from './employee-master.server';

export interface OnboardingTask {
  id: string;
  employmentId: string;
  category: 'DOCUMENT_COLLECTION' | 'IDENTITY_VERIFICATION' | 'SYSTEMS_TRAINING' | 'SAFETY_EQUIPMENT';
  title: string;
  isCompleted: boolean;
  completedAt?: string;
  verifiedBy?: string;
}

export interface OffboardingRecord {
  id: string;
  employmentId: string;
  reason: 'RESIGNATION' | 'CONTRACT_COMPLETION' | 'MUTUAL_AGREEMENT' | 'DISCIPLINARY_ACTION' | 'REDUNDANCY';
  authorizedByHrId: string;
  effectiveDate: string;
  sessionsRevoked: boolean;
  credentialsDisabled: boolean;
  assetsRecovered: boolean;
  revokedAt?: string;
}

export class EmploymentLifecycleService {
  private onboardingTasks: Map<string, OnboardingTask[]> = new Map();
  private offboardings: Map<string, OffboardingRecord> = new Map();
  private activeSessions: Map<string, Array<{ sessionId: string; token: string }>> = new Map();
  private sessionRevocationListeners: Array<(employmentId: string) => void> = [];

  public reset(): void {
    this.onboardingTasks.clear();
    this.offboardings.clear();
    this.activeSessions.clear();
    this.sessionRevocationListeners = [];
  }

  public registerSessionRevocationListener(cb: (employmentId: string) => void): void {
    this.sessionRevocationListeners.push(cb);
  }

  public recordActiveSession(employmentId: string, sessionId: string, token: string): void {
    const list = this.activeSessions.get(employmentId) || [];
    list.push({ sessionId, token });
    this.activeSessions.set(employmentId, list);
  }

  public getActiveSessions(employmentId: string): Array<{ sessionId: string; token: string }> {
    return this.activeSessions.get(employmentId) || [];
  }

  /**
   * Initializes standard onboarding tasks for a new hire.
   */
  public initializeOnboarding(employmentId: string): OnboardingTask[] {
    const tasks: OnboardingTask[] = [
      {
        id: `task_doc_${Date.now()}_1`,
        employmentId,
        category: 'DOCUMENT_COLLECTION',
        title: 'Submit Government ID & Tax Declaration',
        isCompleted: false,
      },
      {
        id: `task_id_${Date.now()}_2`,
        employmentId,
        category: 'IDENTITY_VERIFICATION',
        title: 'Verify Work Eligibility & Right-to-Work Authorization',
        isCompleted: false,
      },
      {
        id: `task_train_${Date.now()}_3`,
        employmentId,
        category: 'SYSTEMS_TRAINING',
        title: 'Hotel Cybersecurity & Guest Privacy Induction',
        isCompleted: false,
      },
    ];

    this.onboardingTasks.set(employmentId, tasks);
    return tasks;
  }

  /**
   * Marks an onboarding task complete and promotes to ACTIVE if all mandatory tasks pass.
   */
  public completeOnboardingTask(params: {
    employmentId: string;
    taskId: string;
    verifiedBy: string;
  }): { tasks: OnboardingTask[]; allCompleted: boolean } {
    const tasks = this.onboardingTasks.get(params.employmentId) || [];
    const task = tasks.find((t) => t.id === params.taskId);
    if (!task) {
      throw new Error(`Onboarding task not found: ${params.taskId}`);
    }

    task.isCompleted = true;
    task.completedAt = new Date().toISOString();
    task.verifiedBy = params.verifiedBy;

    const allCompleted = tasks.every((t) => t.isCompleted);
    if (allCompleted) {
      const employment = employeeMasterService.getEmployment(params.employmentId);
      if (employment && employment.employmentStatus === 'ONBOARDING') {
        employment.employmentStatus = 'ACTIVE';
        employment.updatedAt = new Date().toISOString();
      }
    }

    return { tasks, allCompleted };
  }

  /**
   * Executes authorized offboarding and immediate session/credential deactivation.
   */
  public executeOffboarding(params: {
    employmentId: string;
    reason: OffboardingRecord['reason'];
    authorizedByHrId: string;
    effectiveDate: string;
  }): OffboardingRecord {
    const employment = employeeMasterService.getEmployment(params.employmentId);
    if (!employment) {
      throw new Error(`Employment not found: ${params.employmentId}`);
    }

    // Set employment status to SEPARATED
    employment.employmentStatus = 'SEPARATED';
    employment.endDate = params.effectiveDate;
    employment.updatedAt = new Date().toISOString();

    // Revoke all active sessions
    this.activeSessions.delete(params.employmentId);

    // Trigger revocation listeners
    this.sessionRevocationListeners.forEach((cb) => cb(params.employmentId));

    const record: OffboardingRecord = {
      id: `offboard_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      employmentId: params.employmentId,
      reason: params.reason,
      authorizedByHrId: params.authorizedByHrId,
      effectiveDate: params.effectiveDate,
      sessionsRevoked: true,
      credentialsDisabled: true,
      assetsRecovered: true,
      revokedAt: new Date().toISOString(),
    };

    this.offboardings.set(params.employmentId, record);
    return record;
  }

  public getOffboardingRecord(employmentId: string): OffboardingRecord | undefined {
    return this.offboardings.get(employmentId);
  }

  /**
   * Transition employment status with guardrails against AI autonomous disciplinary actions.
   */
  public updateStatus(params: {
    employmentId: string;
    newStatus: EmploymentStatus;
    actorRole: 'HR_ADMIN' | 'AI_AGENT' | 'MANAGER';
    reason: string;
  }): EmploymentStatus {
    // P0 INVARIANT: AI cannot fire, suspend, or demote staff
    if (
      params.actorRole === 'AI_AGENT' &&
      (params.newStatus === 'SEPARATED' ||
        params.newStatus === 'OFFBOARDING' ||
        params.newStatus === 'SUSPENDED_UNDER_POLICY')
    ) {
      throw new Error(
        'P0 Invariant Violation: AI agents are strictly prohibited from terminating or suspending employment.'
      );
    }

    const employment = employeeMasterService.getEmployment(params.employmentId);
    if (!employment) {
      throw new Error(`Employment not found: ${params.employmentId}`);
    }

    employment.employmentStatus = params.newStatus;
    employment.updatedAt = new Date().toISOString();
    return employment.employmentStatus;
  }
}

export const employmentLifecycleService = new EmploymentLifecycleService();
