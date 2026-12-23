// AI HOTEL OS — PHASE 8 V4
// Policy & Consent Engine: Default-Deny Authorization & 11-State Installation Lifecycle

import { DeveloperTrustPlatformService } from './developer-trust-platform.server';

export type InstallationStateV4 =
  | 'REQUESTED'
  | 'POLICY_VALIDATION'
  | 'AWAITING_APPROVAL'
  | 'AUTHORIZING'
  | 'CONFIGURING'
  | 'ACTIVE'
  | 'DEGRADED'
  | 'SUSPENDED'
  | 'REAUTH_REQUIRED'
  | 'REVOKED'
  | 'FAILED';

export interface AppInstallationV4 {
  id: string;
  organizationId: string;
  appId: string;
  versionNumber: string;
  approvedProperties: string[];
  approvedScopes: string[];
  dataPurpose: string;
  status: InstallationStateV4;
  installedBy: string;
  installedAt: string;
  revokedAt?: string;
  revocationReason?: string;
}

export class PolicyConsentEngineService {
  private static installations: Map<string, AppInstallationV4> = new Map();
  private static installationsByTenantApp: Map<string, string> = new Map();

  public static reset(): void {
    this.installations.clear();
    this.installationsByTenantApp.clear();
  }

  /**
   * Evaluates default-deny policy for a given request context
   */
  public static evaluateAccess(params: {
    installationId: string;
    targetPropertyId: string;
    requestedScope: string;
    action: 'READ' | 'WRITE' | 'EXPORT' | 'CANCEL';
  }): { allowed: boolean; reason?: string } {
    const inst = this.installations.get(params.installationId);
    if (!inst) return { allowed: false, reason: 'Installation not found' };

    if (inst.status !== 'ACTIVE') {
      return { allowed: false, reason: `Installation is in status '${inst.status}', not ACTIVE.` };
    }

    // Property scope check
    if (!inst.approvedProperties.includes('ALL') && !inst.approvedProperties.includes(params.targetPropertyId)) {
      return {
        allowed: false,
        reason: `CrossPropertyViolation: Target property '${params.targetPropertyId}' is not authorized.`,
      };
    }

    // Scope check
    if (!inst.approvedScopes.includes(params.requestedScope)) {
      return {
        allowed: false,
        reason: `InsufficientScope: Scope '${params.requestedScope}' has not been approved by hotel admin.`,
      };
    }

    return { allowed: true };
  }

  /**
   * Installs application through consent workflow
   */
  public static installApplication(params: {
    organizationId: string;
    appId: string;
    targetProperties: string[];
    approvedScopes: string[];
    purpose: string;
    installedBy: string;
  }): AppInstallationV4 {
    const app = DeveloperTrustPlatformService.getApplication(params.appId);
    if (!app) throw new Error(`Application ${params.appId} not found.`);

    if (app.status !== 'PUBLISHED') {
      throw new Error(
        `Installation Rejected: Application '${app.name}' is in status '${app.status}'. Only 'PUBLISHED' apps can be installed.`
      );
    }

    const latestVer = app.versions[app.versions.length - 1];
    const missingScopes = latestVer.requestedScopes.filter((s) => !params.approvedScopes.includes(s));
    if (missingScopes.length > 0) {
      throw new Error(`Consent Incomplete: Scopes missing approval: ${missingScopes.join(', ')}`);
    }

    const key = `${params.organizationId}:${params.appId}`;
    const id = `inst_v4_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const installation: AppInstallationV4 = {
      id,
      organizationId: params.organizationId,
      appId: params.appId,
      versionNumber: latestVer.versionNumber,
      approvedProperties: params.targetProperties,
      approvedScopes: params.approvedScopes,
      dataPurpose: params.purpose,
      status: 'ACTIVE',
      installedBy: params.installedBy,
      installedAt: new Date().toISOString(),
    };

    this.installations.set(id, installation);
    this.installationsByTenantApp.set(key, id);
    return installation;
  }

  /**
   * Triggers re-authorization when an app version expands scopes
   */
  public static handleVersionScopeExpansion(appId: string, newScopes: string[]): void {
    const matching = Array.from(this.installations.values()).filter(
      (inst) => inst.appId === appId && inst.status === 'ACTIVE'
    );

    for (const inst of matching) {
      const hasExpansion = newScopes.some((s) => !inst.approvedScopes.includes(s));
      if (hasExpansion) {
        inst.status = 'REAUTH_REQUIRED';
      }
    }
  }

  /**
   * Immediate revocation
   */
  public static revokeInstallation(params: {
    installationId: string;
    organizationId: string;
    reason: string;
  }): AppInstallationV4 {
    const inst = this.installations.get(params.installationId);
    if (!inst) throw new Error(`Installation ${params.installationId} not found.`);

    if (inst.organizationId !== params.organizationId) {
      throw new Error(
        `Cross-Tenant Violation: Organization '${params.organizationId}' cannot revoke installation of '${inst.organizationId}'.`
      );
    }

    inst.status = 'REVOKED';
    inst.revokedAt = new Date().toISOString();
    inst.revocationReason = params.reason;
    return inst;
  }

  public static getInstallation(id: string): AppInstallationV4 | undefined {
    return this.installations.get(id);
  }

  public static listInstallations(organizationId: string): AppInstallationV4[] {
    return Array.from(this.installations.values()).filter((i) => i.organizationId === organizationId);
  }

  public static listAllInstallations(): AppInstallationV4[] {
    return Array.from(this.installations.values());
  }
}

export const policyConsentEngine = PolicyConsentEngineService;

