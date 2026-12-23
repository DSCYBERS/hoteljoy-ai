/**
 * Operational SLA Engine (Phase 4 Enterprise)
 * Tracks department performance SLAs, at-risk warnings, and escalation breach metrics.
 */

export type SlaStatus = 'ON_TIME' | 'AT_RISK' | 'BREACHED' | 'RESOLVED';

export interface SlaTaskRecord {
  id: string;
  propertyId: string;
  department: 'HOUSEKEEPING' | 'MAINTENANCE' | 'FRONT_DESK' | 'KITCHEN' | 'CONCIERGE';
  taskTitle: string;
  targetDurationMinutes: number;
  startedAt: string;
  resolvedAt?: string;
  status: SlaStatus;
  escalatedToRole?: string;
}

export class OperationalSlaEngine {
  /**
   * Evaluates current SLA status for an active task.
   */
  static evaluateTaskSla(task: SlaTaskRecord, nowTime?: Date): SlaStatus {
    if (task.resolvedAt) {
      const start = new Date(task.startedAt).getTime();
      const end = new Date(task.resolvedAt).getTime();
      const elapsedMinutes = (end - start) / (1000 * 60);
      return elapsedMinutes <= task.targetDurationMinutes ? 'RESOLVED' : 'BREACHED';
    }

    const now = nowTime ? nowTime.getTime() : Date.now();
    const start = new Date(task.startedAt).getTime();
    const elapsedMinutes = (now - start) / (1000 * 60);

    if (elapsedMinutes > task.targetDurationMinutes) {
      return 'BREACHED';
    } else if (elapsedMinutes >= task.targetDurationMinutes * 0.75) {
      return 'AT_RISK';
    }

    return 'ON_TIME';
  }

  /**
   * Generates department SLA compliance score.
   */
  static calculateDepartmentCompliance(tasks: SlaTaskRecord[]): {
    totalTasks: number;
    onTimeCount: number;
    atRiskCount: number;
    breachedCount: number;
    complianceScorePct: number;
  } {
    if (tasks.length === 0) {
      return { totalTasks: 0, onTimeCount: 0, atRiskCount: 0, breachedCount: 0, complianceScorePct: 100 };
    }

    let onTime = 0;
    let atRisk = 0;
    let breached = 0;

    for (const t of tasks) {
      const status = this.evaluateTaskSla(t);
      if (status === 'ON_TIME' || status === 'RESOLVED') onTime += 1;
      else if (status === 'AT_RISK') atRisk += 1;
      else if (status === 'BREACHED') breached += 1;
    }

    const complianceScore = Math.round((onTime / tasks.length) * 10000) / 100;
    return {
      totalTasks: tasks.length,
      onTimeCount: onTime,
      atRiskCount: atRisk,
      breachedCount: breached,
      complianceScorePct: complianceScore,
    };
  }
}
