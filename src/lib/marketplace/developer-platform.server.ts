// AI HOTEL OS — PHASE 8
// Developer Platform & Application Registration Engine

import crypto from 'node:crypto';

export type DeveloperVerificationStatus =
  | 'REGISTERED'
  | 'VERIFICATION_PENDING'
  | 'VERIFIED'
  | 'RESTRICTED'
  | 'SUSPENDED';

export type AppPublishStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'SECURITY_REVIEW'
  | 'CONTRACT_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'PAUSED'
  | 'DEPRECATED'
  | 'REVOKED';

export interface DeveloperOrganization {
  id: string;
  companyName: string;
  contactEmail: string;
  websiteUrl?: string;
  verificationStatus: DeveloperVerificationStatus;
  verifiedAt?: string;
  createdAt: string;
}

export interface AppVersionManifest {
  versionNumber: string;
  requestedScopes: string[];
  requestedEvents: string[];
  redirectUris: string[];
  dataPurpose: string;
  dataRegionBoundary: 'GLOBAL' | 'EU_ONLY' | 'US_ONLY' | 'APAC_ONLY';
  publishedAt?: string;
}

export interface DeveloperApplication {
  id: string;
  developerOrgId: string;
  name: string;
  slug: string;
  shortDescription: string;
  category:
    | 'ACCOUNTING'
    | 'PAYMENTS'
    | 'GUEST_MESSAGING'
    | 'REVENUE'
    | 'POS'
    | 'DOOR_LOCKS'
    | 'AI_AGENTS'
    | 'OPERATIONS';
  status: AppPublishStatus;
  pricingModel: 'FREE' | 'FLAT_MONTHLY' | 'USAGE_BASED' | 'ENTERPRISE';
  monthlyPriceCents?: number;
  currentVersion: string;
  versions: AppVersionManifest[];
  clientId: string;
  clientSecretHash: string; // SHA-256
  rawClientSecret?: string; // shown only upon registration/rotation
  webhookSigningSecret: string;
  createdAt: string;
  updatedAt: string;
}

export class DeveloperPlatformService {
  private static organizations: Map<string, DeveloperOrganization> = new Map();
  private static applications: Map<string, DeveloperApplication> = new Map();
  private static orgsByEmail: Map<string, string> = new Map(); // email -> orgId

  public static reset(): void {
    this.organizations.clear();
    this.applications.clear();
    this.orgsByEmail.clear();
  }

  /**
   * Registers a developer organization
   */
  public static registerDeveloper(params: {
    companyName: string;
    contactEmail: string;
    websiteUrl?: string;
  }): DeveloperOrganization {
    if (this.orgsByEmail.has(params.contactEmail.toLowerCase())) {
      throw new Error(`Developer organization with email '${params.contactEmail}' already exists.`);
    }

    const id = `dev_org_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const org: DeveloperOrganization = {
      id,
      companyName: params.companyName,
      contactEmail: params.contactEmail,
      websiteUrl: params.websiteUrl,
      verificationStatus: 'REGISTERED',
      createdAt: new Date().toISOString(),
    };

    this.organizations.set(id, org);
    this.orgsByEmail.set(params.contactEmail.toLowerCase(), id);
    return org;
  }

  /**
   * Advances developer verification status
   */
  public static setVerificationStatus(
    orgId: string,
    status: DeveloperVerificationStatus
  ): DeveloperOrganization {
    const org = this.organizations.get(orgId);
    if (!org) throw new Error(`Developer organization ${orgId} not found.`);

    org.verificationStatus = status;
    if (status === 'VERIFIED') {
      org.verifiedAt = new Date().toISOString();
    }
    return org;
  }

  /**
   * Creates an application under a developer organization
   */
  public static createApplication(params: {
    developerOrgId: string;
    name: string;
    slug: string;
    shortDescription: string;
    category: DeveloperApplication['category'];
    pricingModel?: DeveloperApplication['pricingModel'];
    monthlyPriceCents?: number;
    initialVersion: AppVersionManifest;
  }): DeveloperApplication {
    const org = this.organizations.get(params.developerOrgId);
    if (!org) throw new Error(`Developer organization ${params.developerOrgId} not found.`);

    if (org.verificationStatus === 'SUSPENDED' || org.verificationStatus === 'RESTRICTED') {
      throw new Error(`Cannot create applications: Organization is ${org.verificationStatus}.`);
    }

    const id = `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const clientId = `client_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const rawClientSecret = `sec_${crypto.randomBytes(24).toString('hex')}`;
    const clientSecretHash = crypto.createHash('sha256').update(rawClientSecret).digest('hex');
    const webhookSigningSecret = `whsec_${crypto.randomBytes(20).toString('hex')}`;

    const app: DeveloperApplication = {
      id,
      developerOrgId: params.developerOrgId,
      name: params.name,
      slug: params.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      shortDescription: params.shortDescription,
      category: params.category,
      status: 'DRAFT',
      pricingModel: params.pricingModel || 'FREE',
      monthlyPriceCents: params.monthlyPriceCents,
      currentVersion: params.initialVersion.versionNumber,
      versions: [
        {
          ...params.initialVersion,
          publishedAt: new Date().toISOString(),
        },
      ],
      clientId,
      clientSecretHash,
      rawClientSecret,
      webhookSigningSecret,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.applications.set(id, app);
    return app;
  }

  /**
   * Rotates credentials (client secret & webhook signing key)
   */
  public static rotateCredentials(appId: string): {
    clientId: string;
    rawClientSecret: string;
    webhookSigningSecret: string;
  } {
    const app = this.applications.get(appId);
    if (!app) throw new Error(`Application ${appId} not found.`);

    const rawClientSecret = `sec_${crypto.randomBytes(24).toString('hex')}`;
    app.clientSecretHash = crypto.createHash('sha256').update(rawClientSecret).digest('hex');
    app.rawClientSecret = rawClientSecret;
    app.webhookSigningSecret = `whsec_${crypto.randomBytes(20).toString('hex')}`;
    app.updatedAt = new Date().toISOString();

    return {
      clientId: app.clientId,
      rawClientSecret,
      webhookSigningSecret: app.webhookSigningSecret,
    };
  }

  /**
   * Submits application for security review
   */
  public static submitForReview(appId: string): DeveloperApplication {
    const app = this.applications.get(appId);
    if (!app) throw new Error(`Application ${appId} not found.`);

    if (app.status !== 'DRAFT') {
      throw new Error(`Cannot submit application in status '${app.status}'.`);
    }

    app.status = 'SUBMITTED';
    app.updatedAt = new Date().toISOString();
    return app;
  }

  /**
   * Approves application publication
   */
  public static approveApplication(appId: string): DeveloperApplication {
    const app = this.applications.get(appId);
    if (!app) throw new Error(`Application ${appId} not found.`);

    app.status = 'PUBLISHED';
    app.updatedAt = new Date().toISOString();
    return app;
  }

  public static getApplication(appId: string): DeveloperApplication | undefined {
    return this.applications.get(appId);
  }

  public static getApplicationByClientId(clientId: string): DeveloperApplication | undefined {
    return Array.from(this.applications.values()).find((a) => a.clientId === clientId);
  }

  public static listApplications(): DeveloperApplication[] {
    return Array.from(this.applications.values());
  }

  public static getOrganization(orgId: string): DeveloperOrganization | undefined {
    return this.organizations.get(orgId);
  }
}
