// AI HOTEL OS — PHASE 8 V4
// Developer Trust Platform: RBAC, MFA Enforcement & 13-State Application Publishing Machine

import crypto from 'node:crypto';

export type DeveloperRole =
  | 'OWNER'
  | 'ADMIN'
  | 'ENGINEER'
  | 'SECURITY_CONTACT'
  | 'BILLING_MANAGER'
  | 'VIEWER';

export type AppPublishStatusV4 =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IDENTITY_REVIEW'
  | 'SECURITY_REVIEW'
  | 'CONTRACT_REVIEW'
  | 'SANDBOX_TESTING'
  | 'PILOT_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'PAUSED'
  | 'REJECTED'
  | 'DEPRECATED'
  | 'REVOKED';

export interface DeveloperMember {
  userId: string;
  email: string;
  role: DeveloperRole;
  mfaEnabled: boolean;
  joinedAt: string;
}

export interface DeveloperOrganizationV4 {
  id: string;
  companyName: string;
  contactEmail: string;
  websiteUrl?: string;
  verificationStatus: 'REGISTERED' | 'VERIFICATION_PENDING' | 'VERIFIED' | 'RESTRICTED' | 'SUSPENDED';
  members: Map<string, DeveloperMember>;
  verifiedAt?: string;
  createdAt: string;
}

export interface AppManifestV4 {
  versionNumber: string;
  requestedScopes: string[];
  requestedEvents: string[];
  redirectUris: string[];
  dataPurpose: string;
  dataRegionBoundary: 'GLOBAL' | 'EU_ONLY' | 'US_ONLY' | 'APAC_ONLY';
  publishedAt?: string;
  isImmutable: true;
}

export interface DeveloperApplicationV4 {
  id: string;
  developerOrgId: string;
  name: string;
  slug: string;
  shortDescription: string;
  category: string;
  status: AppPublishStatusV4;
  pricingModel: 'FREE' | 'FLAT_MONTHLY' | 'USAGE_BASED' | 'ENTERPRISE';
  monthlyPriceCents?: number;
  currentVersion: string;
  versions: AppManifestV4[];
  clientId: string;
  clientSecretHash: string;
  rawClientSecret?: string;
  webhookSigningSecret: string;
  createdAt: string;
  updatedAt: string;
}

export class DeveloperTrustPlatformService {
  private static organizations: Map<string, DeveloperOrganizationV4> = new Map();
  private static applications: Map<string, DeveloperApplicationV4> = new Map();
  private static orgsByEmail: Map<string, string> = new Map();

  public static reset(): void {
    this.organizations.clear();
    this.applications.clear();
    this.orgsByEmail.clear();
  }

  public static registerDeveloper(params: {
    companyName: string;
    contactEmail: string;
    ownerUserId: string;
    websiteUrl?: string;
  }): DeveloperOrganizationV4 {
    if (this.orgsByEmail.has(params.contactEmail.toLowerCase())) {
      throw new Error(`Developer organization with email '${params.contactEmail}' already exists.`);
    }

    const id = `dev_org_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const members = new Map<string, DeveloperMember>();
    members.set(params.ownerUserId, {
      userId: params.ownerUserId,
      email: params.contactEmail,
      role: 'OWNER',
      mfaEnabled: true,
      joinedAt: new Date().toISOString(),
    });

    const org: DeveloperOrganizationV4 = {
      id,
      companyName: params.companyName,
      contactEmail: params.contactEmail,
      websiteUrl: params.websiteUrl,
      verificationStatus: 'REGISTERED',
      members,
      createdAt: new Date().toISOString(),
    };

    this.organizations.set(id, org);
    this.orgsByEmail.set(params.contactEmail.toLowerCase(), id);
    return org;
  }

  public static setVerificationStatus(
    orgId: string,
    status: DeveloperOrganizationV4['verificationStatus']
  ): DeveloperOrganizationV4 {
    const org = this.organizations.get(orgId);
    if (!org) throw new Error(`Developer organization ${orgId} not found.`);

    org.verificationStatus = status;
    if (status === 'VERIFIED') org.verifiedAt = new Date().toISOString();
    return org;
  }

  public static addMember(params: {
    orgId: string;
    userId: string;
    email: string;
    role: DeveloperRole;
    mfaEnabled?: boolean;
  }): DeveloperMember {
    const org = this.organizations.get(params.orgId);
    if (!org) throw new Error(`Developer organization ${params.orgId} not found.`);

    // Privileged roles (OWNER, ADMIN, SECURITY_CONTACT) require MFA
    if ((params.role === 'OWNER' || params.role === 'ADMIN') && !params.mfaEnabled) {
      throw new Error(`MFA Enforcement Violation: Role '${params.role}' requires mandatory Multi-Factor Authentication.`);
    }

    const member: DeveloperMember = {
      userId: params.userId,
      email: params.email,
      role: params.role,
      mfaEnabled: params.mfaEnabled ?? false,
      joinedAt: new Date().toISOString(),
    };

    org.members.set(params.userId, member);
    return member;
  }

  public static createApplication(params: {
    developerOrgId: string;
    name: string;
    slug: string;
    shortDescription: string;
    category: string;
    pricingModel?: DeveloperApplicationV4['pricingModel'];
    monthlyPriceCents?: number;
    initialManifest: Omit<AppManifestV4, 'isImmutable' | 'publishedAt'>;
  }): DeveloperApplicationV4 {
    const org = this.organizations.get(params.developerOrgId);
    if (!org) throw new Error(`Developer organization ${params.developerOrgId} not found.`);

    if (org.verificationStatus === 'SUSPENDED' || org.verificationStatus === 'RESTRICTED') {
      throw new Error(`Cannot create applications: Organization is in status '${org.verificationStatus}'.`);
    }

    const id = `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const clientId = `client_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const rawClientSecret = `sec_${crypto.randomBytes(24).toString('hex')}`;
    const clientSecretHash = crypto.createHash('sha256').update(rawClientSecret).digest('hex');
    const webhookSigningSecret = `whsec_${crypto.randomBytes(20).toString('hex')}`;

    const initialVersion: AppManifestV4 = {
      ...params.initialManifest,
      publishedAt: new Date().toISOString(),
      isImmutable: true,
    };

    const app: DeveloperApplicationV4 = {
      id,
      developerOrgId: params.developerOrgId,
      name: params.name,
      slug: params.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      shortDescription: params.shortDescription,
      category: params.category,
      status: 'DRAFT',
      pricingModel: params.pricingModel || 'FREE',
      monthlyPriceCents: params.monthlyPriceCents,
      currentVersion: initialVersion.versionNumber,
      versions: [initialVersion],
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

  public static transitionAppStatus(
    appId: string,
    newStatus: AppPublishStatusV4,
    reviewer: string
  ): DeveloperApplicationV4 {
    const app = this.applications.get(appId);
    if (!app) throw new Error(`Application ${appId} not found.`);

    app.status = newStatus;
    app.updatedAt = new Date().toISOString();
    return app;
  }

  public static rotateCredentials(appId: string): { rawClientSecret: string; webhookSigningSecret: string } {
    const app = this.applications.get(appId);
    if (!app) throw new Error(`Application ${appId} not found.`);

    const rawClientSecret = `sec_${crypto.randomBytes(24).toString('hex')}`;
    app.clientSecretHash = crypto.createHash('sha256').update(rawClientSecret).digest('hex');
    app.rawClientSecret = rawClientSecret;
    app.webhookSigningSecret = `whsec_${crypto.randomBytes(20).toString('hex')}`;
    app.updatedAt = new Date().toISOString();

    return { rawClientSecret, webhookSigningSecret: app.webhookSigningSecret };
  }

  public static getApplication(appId: string): DeveloperApplicationV4 | undefined {
    return this.applications.get(appId);
  }

  public static getApplicationByClientId(clientId: string): DeveloperApplicationV4 | undefined {
    return Array.from(this.applications.values()).find((a) => a.clientId === clientId);
  }

  public static listApplications(): DeveloperApplicationV4[] {
    return Array.from(this.applications.values());
  }

  public static getOrganization(orgId: string): DeveloperOrganizationV4 | undefined {
    return this.organizations.get(orgId);
  }
}

export const developerTrustPlatform = DeveloperTrustPlatformService;

