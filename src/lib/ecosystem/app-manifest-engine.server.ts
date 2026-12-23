/**
 * Phase 18: Application Registration & Manifest Engine
 * Enforces versioned manifest contracts, strict HTTPS redirect URI validation,
 * published version immutability, and permission expansion detection.
 */

export type AppType =
  | 'EXTERNAL_SAAS_CONNECTOR'
  | 'EMBEDDED_HOTEL_ADMIN_APP'
  | 'REPORTING_EXTENSION'
  | 'GUEST_EXPERIENCE_EXTENSION'
  | 'WORKFORCE_EXTENSION'
  | 'POS_INTEGRATION'
  | 'FINANCE_INTEGRATION'
  | 'SMART_PROPERTY_ADAPTER';

export type DataClass = 'PUBLIC' | 'OPERATIONAL' | 'GUEST_PII' | 'FINANCIAL' | 'STAFF_HR';

export interface AppManifest {
  manifestVersion: '1.0';
  appId: string;
  publisherId: string;
  appVersion: string; // semver
  appType: AppType;
  displayName: string;
  description: string;
  supportedRegions: string[];
  supportedProductVersions: string[];
  requiredModules: string[];
  requestedScopes: string[];
  eventSubscriptions: string[];
  callbackEndpoints: {
    webhookUrl?: string;
    healthCheckUrl?: string;
  };
  redirectUris: string[];
  extensionPoints?: Array<{
    target: 'HOTEL_DASHBOARD_CARD' | 'REPORTS_PANEL' | 'GUEST_SERVICE_DRAWER';
    iframeUrl: string;
  }>;
  dataClasses: DataClass[];
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
  supportEmail: string;
  dataRetentionDeclarationDays: number;
}

export const VALID_SCOPES = new Set([
  'hotel.property.read',
  'hotel.reservations.summary.read',
  'hotel.inventory.summary.read',
  'hotel.housekeeping.summary.read',
  'hotel.guestservices.status.read',
  'hotel.guestservices.request.create',
  'hotel.housekeeping.task.request',
  'hotel.notifications.request.create',
  'hotel.finance.aggregate.read',
  'hotel.staffing.coverage.read',
  'hotel.guest.profile.read',
]);

export class AppManifestEngine {
  private manifests = new Map<string, AppManifest>(); // key: appId:appVersion
  private publishedVersions = new Set<string>(); // key: appId:appVersion
  private latestApprovedVersion = new Map<string, string>(); // appId -> semver

  public validateManifest(manifest: AppManifest, isSandbox = false): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!manifest.appId || !manifest.publisherId) {
      errors.push('appId and publisherId are strictly required');
    }
    if (!manifest.appVersion || !/^\d+\.\d+\.\d+$/.test(manifest.appVersion)) {
      errors.push(`Invalid semantic version ${manifest.appVersion}; must match X.Y.Z format`);
    }
    if (!manifest.displayName || manifest.displayName.trim().length === 0) {
      errors.push('displayName is required');
    }
    if (!manifest.description || manifest.description.trim().length < 10) {
      errors.push('description must be at least 10 characters');
    }

    // Scopes Validation
    for (const scope of manifest.requestedScopes) {
      if (!VALID_SCOPES.has(scope)) {
        errors.push(`Unsupported or prohibited API scope: ${scope}`);
      }
    }

    // Redirect URIs Validation
    if (!manifest.redirectUris || manifest.redirectUris.length === 0) {
      errors.push('At least one redirectUri is required for OAuth authorization');
    } else {
      for (const uri of manifest.redirectUris) {
        if (uri.includes('*')) {
          errors.push(`Wildcards are strictly prohibited in redirectUri: ${uri}`);
        }
        if (!uri.startsWith('https://')) {
          if (isSandbox && uri.startsWith('http://localhost')) {
            // Localhost allowed only in sandbox
          } else {
            errors.push(`Insecure redirectUri ${uri}; must use HTTPS scheme`);
          }
        }
      }
    }

    // Privacy & Terms
    if (!manifest.privacyPolicyUrl || !manifest.privacyPolicyUrl.startsWith('https://')) {
      errors.push('Valid HTTPS privacyPolicyUrl is mandatory for all marketplace listings');
    }

    return { isValid: errors.length === 0, errors };
  }

  public registerManifest(manifest: AppManifest, isSandbox = false): AppManifest {
    const key = `${manifest.appId}:${manifest.appVersion}`;

    // Published Version Immutability Invariant
    if (this.publishedVersions.has(key)) {
      throw new Error(`Immutability Violation: App version ${key} has already been published and cannot be modified. Submit a new semantic version.`);
    }

    const { isValid, errors } = this.validateManifest(manifest, isSandbox);
    if (!isValid) {
      throw new Error(`Manifest Validation Failed: ${errors.join('; ')}`);
    }

    this.manifests.set(key, manifest);
    return manifest;
  }

  public getManifest(appId: string, version: string): AppManifest | undefined {
    return this.manifests.get(`${appId}:${version}`);
  }

  public markVersionPublished(appId: string, version: string): void {
    const key = `${appId}:${version}`;
    if (!this.manifests.has(key)) {
      throw new Error(`Cannot publish un-registered version ${key}`);
    }
    this.publishedVersions.add(key);
    this.latestApprovedVersion.set(appId, version);
  }

  public isPublished(appId: string, version: string): boolean {
    return this.publishedVersions.has(`${appId}:${version}`);
  }

  public getLatestVersion(appId: string): string | undefined {
    return this.latestApprovedVersion.get(appId);
  }

  public listPublishedApps(filter?: { category?: string; region?: string }): AppManifest[] {
    const list: AppManifest[] = [];
    for (const key of this.publishedVersions) {
      const manifest = this.manifests.get(key);
      if (manifest) {
        if (filter?.region && !manifest.supportedRegions.includes(filter.region)) {
          continue;
        }
        list.push(manifest);
      }
    }
    return list;
  }

  /**
   * Evaluates permission diff between an installed version and an upgrade candidate
   */
  public evaluatePermissionDiff(currentVersion: AppManifest, newVersion: AppManifest): {
    hasNewScopes: boolean;
    addedScopes: string[];
    removedScopes: string[];
    requiresRenewedConsent: boolean;
  } {
    const currentScopes = new Set(currentVersion.requestedScopes);
    const addedScopes = newVersion.requestedScopes.filter(s => !currentScopes.has(s));
    const newScopesSet = new Set(newVersion.requestedScopes);
    const removedScopes = currentVersion.requestedScopes.filter(s => !newScopesSet.has(s));

    const hasNewScopes = addedScopes.length > 0;
    // Any new scope requires renewed administrator consent
    return {
      hasNewScopes,
      addedScopes,
      removedScopes,
      requiresRenewedConsent: hasNewScopes,
    };
  }

  public clear(): void {
    this.manifests.clear();
    this.publishedVersions.clear();
    this.latestApprovedVersion.clear();
  }
}

export const appManifestEngine = new AppManifestEngine();
