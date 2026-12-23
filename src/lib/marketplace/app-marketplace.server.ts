// AI HOTEL OS — PHASE 8
// Hospitality App Marketplace: Directory, Installation & Revocation Engine

import { DeveloperPlatformService, DeveloperApplication } from './developer-platform.server';

export interface AppInstallation {
  id: string;
  organizationId: string;
  appId: string;
  versionNumber: string;
  approvedProperties: string[]; // e.g. ["prop_1", "prop_2"] or ["ALL"]
  approvedScopes: string[];
  status: 'ACTIVE' | 'CONSENT_REQUIRED' | 'SUSPENDED' | 'REVOKED';
  installedBy: string;
  installedAt: string;
  revokedAt?: string;
  revocationReason?: string;
}

export class AppMarketplaceService {
  private static installations: Map<string, AppInstallation> = new Map();
  // composite index: `${organizationId}:${appId}` -> installationId
  private static installationsByTenantApp: Map<string, string> = new Map();

  public static reset(): void {
    this.installations.clear();
    this.installationsByTenantApp.clear();
  }

  /**
   * Search / list published applications in marketplace
   */
  public static listPublishedApps(filter?: {
    category?: DeveloperApplication['category'];
    region?: string;
    searchQuery?: string;
  }): DeveloperApplication[] {
    let apps = DeveloperPlatformService.listApplications().filter((a) => a.status === 'PUBLISHED');

    if (filter?.category) {
      apps = apps.filter((a) => a.category === filter.category);
    }

    if (filter?.searchQuery) {
      const q = filter.searchQuery.toLowerCase();
      apps = apps.filter(
        (a) => a.name.toLowerCase().includes(q) || a.shortDescription.toLowerCase().includes(q)
      );
    }

    return apps;
  }

  /**
   * Installs an application for an organization and property set
   */
  public static installApplication(params: {
    organizationId: string;
    appId: string;
    targetProperties: string[]; // must belong to organization
    approvedScopes: string[];
    installedBy: string;
  }): AppInstallation {
    const app = DeveloperPlatformService.getApplication(params.appId);
    if (!app) throw new Error(`Application ${params.appId} not found.`);

    if (app.status !== 'PUBLISHED') {
      throw new Error(
        `Installation Denied: Application '${app.name}' is in status '${app.status}'. Only 'PUBLISHED' applications can be installed.`
      );
    }

    const latestVer = app.versions[app.versions.length - 1];

    // Ensure all requested scopes are covered in approvedScopes
    const missingScopes = latestVer.requestedScopes.filter((s) => !params.approvedScopes.includes(s));
    if (missingScopes.length > 0) {
      throw new Error(`Consent Incomplete: Missing approval for scopes: ${missingScopes.join(', ')}`);
    }

    const key = `${params.organizationId}:${params.appId}`;
    const existingId = this.installationsByTenantApp.get(key);
    if (existingId) {
      const existing = this.installations.get(existingId);
      if (existing && existing.status === 'ACTIVE') {
        return existing; // idempotent
      }
    }

    const installationId = `inst_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const installation: AppInstallation = {
      id: installationId,
      organizationId: params.organizationId,
      appId: params.appId,
      versionNumber: latestVer.versionNumber,
      approvedProperties: params.targetProperties,
      approvedScopes: params.approvedScopes,
      status: 'ACTIVE',
      installedBy: params.installedBy,
      installedAt: new Date().toISOString(),
    };

    this.installations.set(installationId, installation);
    this.installationsByTenantApp.set(key, installationId);
    return installation;
  }

  /**
   * Evaluates permission expansion when an application releases a new version
   */
  public static handleVersionUpdate(params: {
    appId: string;
    newVersionNumber: string;
    newRequestedScopes: string[];
  }): void {
    const matchingInstalls = Array.from(this.installations.values()).filter(
      (inst) => inst.appId === params.appId && inst.status === 'ACTIVE'
    );

    for (const inst of matchingInstalls) {
      const hasNewScopes = params.newRequestedScopes.some((s) => !inst.approvedScopes.includes(s));
      if (hasNewScopes) {
        // Enforce fresh consent invariant: do not silently grant new scopes
        inst.status = 'CONSENT_REQUIRED';
      }
    }
  }

  /**
   * Revokes an application installation immediately
   */
  public static revokeInstallation(params: {
    installationId: string;
    organizationId: string;
    reason: string;
  }): AppInstallation {
    const inst = this.installations.get(params.installationId);
    if (!inst) throw new Error(`Installation ${params.installationId} not found.`);

    if (inst.organizationId !== params.organizationId) {
      throw new Error(
        `Cross-Tenant Security Violation: Organization '${params.organizationId}' cannot revoke installation belonging to '${inst.organizationId}'.`
      );
    }

    inst.status = 'REVOKED';
    inst.revokedAt = new Date().toISOString();
    inst.revocationReason = params.reason;

    return inst;
  }

  public static getInstallation(installationId: string): AppInstallation | undefined {
    return this.installations.get(installationId);
  }

  public static getInstallationForTenantApp(orgId: string, appId: string): AppInstallation | undefined {
    const id = this.installationsByTenantApp.get(`${orgId}:${appId}`);
    return id ? this.installations.get(id) : undefined;
  }

  public static listInstallations(organizationId: string): AppInstallation[] {
    return Array.from(this.installations.values()).filter((i) => i.organizationId === organizationId);
  }
}
