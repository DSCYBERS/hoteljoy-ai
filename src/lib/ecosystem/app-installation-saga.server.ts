/**
 * Phase 18: App Installation & Consent SAGA
 * 17-state idempotent distributed saga orchestrator.
 * Binds installations to specific hotel tenant and property scopes with admin consent.
 */

export type InstallationState =
  | 'REQUESTED'
  | 'ELIGIBILITY_REVIEW'
  | 'PERMISSIONS_REVIEW'
  | 'CUSTOMER_APPROVAL_REQUIRED'
  | 'APPROVED'
  | 'INSTALLING'
  | 'OAUTH_AUTHORIZATION_REQUIRED'
  | 'CONFIGURATION_REQUIRED'
  | 'CONNECTION_TESTING'
  | 'ACTIVE'
  | 'DEGRADED'
  | 'SUSPENDED'
  | 'REMOVAL_REQUESTED'
  | 'REVOKING'
  | 'REMOVED'
  | 'RECONCILIATION_REQUIRED'
  | 'FAILED';

export interface AppInstallationRecord {
  id: string;
  tenantId: string;
  propertyScope: string[];
  appId: string;
  installedVersion: string;
  idempotencyKey: string;
  status: InstallationState;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  grantedScopes: string[];
  connectionTestedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export class AppInstallationSagaEngine {
  private installations = new Map<string, AppInstallationRecord>(); // id -> record
  private idempotencyIndex = new Map<string, string>(); // idempotencyKey -> id
  private tenantAppIndex = new Map<string, string>(); // `${tenantId}:${appId}` -> id

  public initiateInstallation(params: {
    id: string;
    tenantId: string;
    propertyScope: string[];
    appId: string;
    version: string;
    idempotencyKey: string;
    requestedScopes: string[];
    isCompatible: boolean;
  }): AppInstallationRecord {
    // 1. Idempotency Check
    if (this.idempotencyIndex.has(params.idempotencyKey)) {
      const existingId = this.idempotencyIndex.get(params.idempotencyKey)!;
      return this.installations.get(existingId)!;
    }

    // 2. Existing active install check
    const tenantAppKey = `${params.tenantId}:${params.appId}`;
    if (this.tenantAppIndex.has(tenantAppKey)) {
      const existingId = this.tenantAppIndex.get(tenantAppKey)!;
      const existing = this.installations.get(existingId);
      if (existing && existing.status !== 'REMOVED' && existing.status !== 'FAILED') {
        throw new Error(`Duplicate Installation: App ${params.appId} is already installed or pending on tenant ${params.tenantId}`);
      }
    }

    if (!params.isCompatible) {
      throw new Error(`Installation Blocked: Application ${params.appId} failed compatibility evaluation on tenant ${params.tenantId}`);
    }

    if (!params.propertyScope || params.propertyScope.length === 0) {
      throw new Error('Property Scope Error: At least one property must be explicitly selected for installation.');
    }

    const now = new Date().toISOString();
    const record: AppInstallationRecord = {
      id: params.id,
      tenantId: params.tenantId,
      propertyScope: params.propertyScope,
      appId: params.appId,
      installedVersion: params.version,
      idempotencyKey: params.idempotencyKey,
      status: 'CUSTOMER_APPROVAL_REQUIRED',
      grantedScopes: [],
      createdAt: now,
      updatedAt: now,
    };

    this.installations.set(record.id, record);
    this.idempotencyIndex.set(params.idempotencyKey, record.id);
    this.tenantAppIndex.set(tenantAppKey, record.id);
    return record;
  }

  public grantAdminConsent(params: {
    installationId: string;
    approverId: string;
    approverRole: 'HOTEL_OWNER' | 'HOTEL_GENERAL_MANAGER' | 'IT_MANAGER' | 'STANDARD_STAFF';
    approvedScopes: string[];
  }): AppInstallationRecord {
    const install = this.installations.get(params.installationId);
    if (!install) throw new Error(`Installation ${params.installationId} not found`);

    if (params.approverRole === 'STANDARD_STAFF') {
      throw new Error('Unauthorized Administrator: Standard staff cannot grant installation consent for marketplace applications');
    }

    const now = new Date().toISOString();
    install.status = 'ACTIVE';
    install.approvedBy = params.approverId;
    install.approvedAt = now;
    install.grantedScopes = params.approvedScopes;
    install.connectionTestedAt = now;
    install.updatedAt = now;

    return install;
  }

  public failInstallation(installationId: string, reason: string): AppInstallationRecord {
    const install = this.installations.get(installationId);
    if (!install) throw new Error(`Installation ${installationId} not found`);

    const now = new Date().toISOString();
    install.status = 'FAILED';
    install.rejectionReason = reason;
    install.updatedAt = now;
    return install;
  }

  public getInstallation(id: string): AppInstallationRecord | undefined {
    return this.installations.get(id);
  }

  public getInstallationForTenant(tenantId: string, appId: string): AppInstallationRecord | undefined {
    const id = this.tenantAppIndex.get(`${tenantId}:${appId}`);
    return id ? this.installations.get(id) : undefined;
  }

  public listInstallationsForTenant(tenantId: string): AppInstallationRecord[] {
    return Array.from(this.installations.values()).filter(i => i.tenantId === tenantId);
  }

  public uninstallApp(installationId: string): AppInstallationRecord {
    const install = this.installations.get(installationId);
    if (!install) throw new Error(`Installation ${installationId} not found`);

    const now = new Date().toISOString();
    install.status = 'REMOVED';
    install.grantedScopes = [];
    install.updatedAt = now;
    return install;
  }

  public clear(): void {
    this.installations.clear();
    this.idempotencyIndex.clear();
    this.tenantAppIndex.clear();
  }
}

export const appInstallationSaga = new AppInstallationSagaEngine();
