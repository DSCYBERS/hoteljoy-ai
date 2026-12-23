/**
 * Phase 16: Zero-Trust Just-In-Time (JIT) Support Access Engine
 * Manages ephemeral, time-bounded, supervisor-approved access with complete audit trails.
 */

export interface JITAccessGrant {
  id: string;
  organizationId: string;
  propertyId?: string;
  supportEngineerId: string;
  supervisorId: string;
  justificationTicketId: string;
  reason: string;
  grantedRoles: string[];
  validFrom: string;
  validUntil: string;
  isRevoked: boolean;
  revokedAt?: string;
  revokedBy?: string;
  createdAt: string;
}

export interface SupportAccessAuditRecord {
  id: string;
  grantId: string;
  supportEngineerId: string;
  actionName: string;
  resourceAccessed: string;
  responseCode: number;
  ipAddress: string;
  timestamp: string;
}

const PROHIBITED_ROLES = new Set([
  'SUPER_ADMIN_PERMANENT',
  'FINANCIAL_REFUND_EXECUTOR',
  'PHYSICAL_LOCK_OVERRIDE',
  'DATABASE_DROP_ADMIN',
]);

class JustInTimeSupportAccess {
  private grants = new Map<string, JITAccessGrant>();
  private auditLogs: SupportAccessAuditRecord[] = [];

  public requestGrant(params: {
    organizationId: string;
    propertyId?: string;
    supportEngineerId: string;
    supervisorId: string;
    justificationTicketId: string;
    reason: string;
    requestedRoles: string[];
    durationMinutes: number; // max 240
  }): JITAccessGrant {
    if (!params.justificationTicketId || params.justificationTicketId.trim().length === 0) {
      throw new Error(`JIT Access Rejected: Mandatory support case ticket justification is missing`);
    }

    if (params.durationMinutes <= 0 || params.durationMinutes > 240) {
      throw new Error(`JIT Access Rejected: Duration must be between 1 and 240 minutes`);
    }

    // Check prohibited roles
    for (const role of params.requestedRoles) {
      if (PROHIBITED_ROLES.has(role)) {
        throw new Error(
          `Security Alert: Role '${role}' is strictly prohibited from ephemeral support grants!`
        );
      }
    }

    const now = new Date();
    const validUntil = new Date(now.getTime() + params.durationMinutes * 60000);
    const grantId = `jit_${Math.random().toString(36).substring(2, 11)}`;

    const grant: JITAccessGrant = {
      id: grantId,
      organizationId: params.organizationId,
      propertyId: params.propertyId,
      supportEngineerId: params.supportEngineerId,
      supervisorId: params.supervisorId,
      justificationTicketId: params.justificationTicketId,
      reason: params.reason,
      grantedRoles: params.requestedRoles,
      validFrom: now.toISOString(),
      validUntil: validUntil.toISOString(),
      isRevoked: false,
      createdAt: now.toISOString(),
    };

    this.grants.set(grantId, grant);
    return grant;
  }

  public validateAccess(params: {
    grantId: string;
    supportEngineerId: string;
    organizationId: string;
    roleNeeded: string;
  }): boolean {
    const grant = this.grants.get(params.grantId);
    if (!grant) return false;
    if (grant.isRevoked) return false;
    if (grant.supportEngineerId !== params.supportEngineerId) return false;
    if (grant.organizationId !== params.organizationId) return false;

    const now = new Date();
    if (now > new Date(grant.validUntil)) return false;
    if (!grant.grantedRoles.includes(params.roleNeeded)) return false;

    return true;
  }

  public recordAudit(params: {
    grantId: string;
    actionName: string;
    resourceAccessed: string;
    responseCode: number;
    ipAddress?: string;
  }): SupportAccessAuditRecord {
    const grant = this.grants.get(params.grantId);
    if (!grant) {
      throw new Error(`Audit record rejected: Grant ${params.grantId} does not exist`);
    }

    const audit: SupportAccessAuditRecord = {
      id: `aud_${Math.random().toString(36).substring(2, 11)}`,
      grantId: params.grantId,
      supportEngineerId: grant.supportEngineerId,
      actionName: params.actionName,
      resourceAccessed: params.resourceAccessed,
      responseCode: params.responseCode,
      ipAddress: params.ipAddress ?? '127.0.0.1',
      timestamp: new Date().toISOString(),
    };

    this.auditLogs.push(audit);
    return audit;
  }

  public revokeGrant(grantId: string, revokedBy: string): JITAccessGrant {
    const grant = this.grants.get(grantId);
    if (!grant) {
      throw new Error(`Grant ${grantId} not found`);
    }

    grant.isRevoked = true;
    grant.revokedAt = new Date().toISOString();
    grant.revokedBy = revokedBy;
    return grant;
  }

  public getGrant(grantId: string): JITAccessGrant | null {
    return this.grants.get(grantId) || null;
  }

  public getAudits(grantId?: string): SupportAccessAuditRecord[] {
    if (!grantId) return [...this.auditLogs];
    return this.auditLogs.filter((a) => a.grantId === grantId);
  }

  public reset(): void {
    this.grants.clear();
    this.auditLogs = [];
  }
}

export const justInTimeSupportAccess = new JustInTimeSupportAccess();
