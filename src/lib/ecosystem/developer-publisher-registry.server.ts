/**
 * Phase 18: Developer Identity & Publisher Registry
 * Manages developer organization onboarding, identity verification, MFA, and team roles.
 * Enforces publisher isolation and account takeover protections.
 */

export type PublisherClass =
  | 'INDEPENDENT_DEVELOPER'
  | 'SOFTWARE_COMPANY'
  | 'HOTEL_TECHNOLOGY_VENDOR'
  | 'APP_INTEGRATION_PROVIDER'
  | 'IMPLEMENTATION_PARTNER'
  | 'APP_DISTRIBUTOR_WHERE_APPROVED';

export type PublisherStatus =
  | 'APPLICATION_RECEIVED'
  | 'IDENTITY_REVIEW'
  | 'DOCUMENTS_PENDING'
  | 'VERIFIED'
  | 'DEVELOPER_ACCESS_ACTIVE'
  | 'RESTRICTED'
  | 'SUSPENDED'
  | 'TERMINATED';

export interface DeveloperOrganization {
  id: string;
  legalName: string;
  publisherClass: PublisherClass;
  status: PublisherStatus;
  contactEmail: string;
  mfaEnforced: boolean;
  agreementsAccepted: boolean;
  agreementsVersion?: string;
  agreementsAcceptedAt?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperMember {
  id: string;
  publisherId: string;
  userId: string;
  email: string;
  role: 'OWNER' | 'TECH_ADMIN' | 'FINANCE_ADMIN' | 'DEVELOPER';
  hasMfaConfigured: boolean;
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  createdAt: string;
}

export class DeveloperPublisherRegistry {
  private publishers = new Map<string, DeveloperOrganization>();
  private members = new Map<string, DeveloperMember[]>(); // publisherId -> members
  private emailToPublisher = new Map<string, string>(); // lowercase email -> publisherId

  public registerPublisher(params: {
    id: string;
    legalName: string;
    publisherClass: PublisherClass;
    contactEmail: string;
    mfaEnforced?: boolean;
    agreementsAccepted?: boolean;
    agreementsVersion?: string;
  }): DeveloperOrganization {
    const normEmail = params.contactEmail.trim().toLowerCase();
    if (this.emailToPublisher.has(normEmail)) {
      throw new Error(`Duplicate Developer Registration: Publisher with contact email ${normEmail} already exists`);
    }

    const now = new Date().toISOString();
    const pub: DeveloperOrganization = {
      id: params.id,
      legalName: params.legalName.trim(),
      publisherClass: params.publisherClass,
      status: params.agreementsAccepted ? 'IDENTITY_REVIEW' : 'DOCUMENTS_PENDING',
      contactEmail: normEmail,
      mfaEnforced: params.mfaEnforced ?? true,
      agreementsAccepted: params.agreementsAccepted ?? false,
      agreementsVersion: params.agreementsVersion,
      agreementsAcceptedAt: params.agreementsAccepted ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.publishers.set(pub.id, pub);
    this.emailToPublisher.set(normEmail, pub.id);
    return pub;
  }

  public getPublisher(id: string): DeveloperOrganization | undefined {
    return this.publishers.get(id);
  }

  public verifyPublisher(id: string, verifierId: string): DeveloperOrganization {
    const pub = this.publishers.get(id);
    if (!pub) throw new Error(`Publisher ${id} not found`);
    if (!pub.agreementsAccepted) {
      throw new Error(`Publisher Verification Rejected: Legal agreements must be accepted before verification`);
    }

    pub.status = 'DEVELOPER_ACCESS_ACTIVE';
    pub.verifiedBy = verifierId;
    pub.verifiedAt = new Date().toISOString();
    pub.updatedAt = pub.verifiedAt;
    return pub;
  }

  public suspendPublisher(id: string, reason: string): DeveloperOrganization {
    const pub = this.publishers.get(id);
    if (!pub) throw new Error(`Publisher ${id} not found`);
    pub.status = 'SUSPENDED';
    pub.updatedAt = new Date().toISOString();
    return pub;
  }

  public addMember(member: DeveloperMember): void {
    if (!member.hasMfaConfigured) {
      throw new Error('Security Violation: MFA is mandatory for all developer organization members');
    }
    const list = this.members.get(member.publisherId) ?? [];
    list.push(member);
    this.members.set(member.publisherId, list);
  }

  public getMembers(publisherId: string): DeveloperMember[] {
    return this.members.get(publisherId) ?? [];
  }

  public revokeMember(publisherId: string, userId: string): void {
    const list = this.members.get(publisherId) ?? [];
    const member = list.find(m => m.userId === userId);
    if (member) {
      member.status = 'REVOKED';
    }
  }

  public listPublishers(): DeveloperOrganization[] {
    return Array.from(this.publishers.values());
  }

  public clear(): void {
    this.publishers.clear();
    this.members.clear();
    this.emailToPublisher.clear();
  }
}

export const developerPublisherRegistry = new DeveloperPublisherRegistry();
