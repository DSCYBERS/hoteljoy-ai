// AI HOTEL OS — PHASE 6
// Security Operations Center (SOC) & Privileged Dual-Custody Approval Gateway

export type ThreatType = 'BOLA_ATTEMPT' | 'BRUTE_FORCE' | 'UNAUTHORIZED_EXPORT' | 'PRIVILEGED_ESCALATION';
export type SecuritySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface SecurityAlertRecord {
  id: string;
  threatType: ThreatType;
  severity: SecuritySeverity;
  sourceIp: string;
  targetResource: string;
  description: string;
  status: 'NEW' | 'INVESTIGATING' | 'RESOLVED' | 'FALSE_POSITIVE';
  detectedAt: string;
}

export type PrivilegedActionType =
  | 'PRODUCTION_DB_RESTORE'
  | 'BACKUP_DELETION'
  | 'TENANT_DATA_WIPE'
  | 'SECRET_ROTATION'
  | 'OTA_CREDENTIAL_CHANGE';

export interface PrivilegedApprovalRecord {
  id: string;
  actionType: PrivilegedActionType;
  requestedBy: string;
  approvedBy?: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXECUTED';
  requestedAt: string;
  actedAt?: string;
}

export class SecurityOperationsService {
  private static alerts: Map<string, SecurityAlertRecord> = new Map();
  private static approvals: Map<string, PrivilegedApprovalRecord> = new Map();

  static recordThreatAlert(params: {
    threatType: ThreatType;
    severity: SecuritySeverity;
    sourceIp: string;
    targetResource: string;
    description: string;
  }): SecurityAlertRecord {
    const id = `alt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const alert: SecurityAlertRecord = {
      id,
      threatType: params.threatType,
      severity: params.severity,
      sourceIp: params.sourceIp,
      targetResource: params.targetResource,
      description: params.description,
      status: 'NEW',
      detectedAt: new Date().toISOString(),
    };
    this.alerts.set(id, alert);
    return alert;
  }

  /**
   * Submits a high-risk destructive action for dual-custody approval.
   */
  static requestPrivilegedAction(params: {
    actionType: PrivilegedActionType;
    requestedBy: string;
    reason: string;
  }): PrivilegedApprovalRecord {
    const id = `papp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const approval: PrivilegedApprovalRecord = {
      id,
      actionType: params.actionType,
      requestedBy: params.requestedBy,
      reason: params.reason,
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
    };
    this.approvals.set(id, approval);
    return approval;
  }

  /**
   * Approves a privileged action. Dual-custody rule: Cannot be approved by the same user who requested it.
   */
  static approvePrivilegedAction(approvalId: string, supervisorUserId: string): PrivilegedApprovalRecord {
    const app = this.approvals.get(approvalId);
    if (!app) throw new Error('Approval request not found');

    if (app.requestedBy === supervisorUserId) {
      throw new Error('Dual-Custody Violation: High-risk privileged action cannot be approved by the requester.');
    }

    app.status = 'APPROVED';
    app.approvedBy = supervisorUserId;
    app.actedAt = new Date().toISOString();
    return app;
  }

  /**
   * Executes a privileged action only if approved.
   */
  static executePrivilegedAction(approvalId: string): boolean {
    const app = this.approvals.get(approvalId);
    if (!app) throw new Error('Approval record not found');

    if (app.status !== 'APPROVED') {
      throw new Error(`Security Exception: Cannot execute privileged action with status '${app.status}'. Dual-custody approval required.`);
    }

    app.status = 'EXECUTED';
    app.actedAt = new Date().toISOString();
    return true;
  }

  static listAlerts(): SecurityAlertRecord[] {
    return Array.from(this.alerts.values());
  }

  static listApprovals(): PrivilegedApprovalRecord[] {
    return Array.from(this.approvals.values());
  }

  static reset(): void {
    this.alerts.clear();
    this.approvals.clear();
  }
}
