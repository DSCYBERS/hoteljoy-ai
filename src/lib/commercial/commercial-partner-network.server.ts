/**
 * Phase 17: Commercial Partner Network & Commission Engine
 * Manages reseller agreements, referral attribution, dispute prevention, and collection-gated commission controls.
 */

export type PartnerType =
  | 'REFERRAL_PARTNER'
  | 'IMPLEMENTATION_PARTNER'
  | 'AUTHORIZED_RESELLER'
  | 'CONSULTING_PARTNER'
  | 'TECHNOLOGY_PARTNER';

export interface CommercialPartner {
  id: string;
  legalName: string;
  partnerType: PartnerType;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  status: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED' | 'REVOKED';
  authorizedTerritories: string[];
  commissionSchedulePct: number; // e.g. 10.0 for 10%
  createdAt: string;
}

export interface PartnerReferral {
  id: string;
  partnerId: string;
  prospectAccountId: string;
  introductionEvidenceUrl?: string;
  prospectSignatoryEmail?: string;
  attributionStatus: 'ATTRIBUTION_REVIEW' | 'APPROVED' | 'DISPUTED' | 'REJECTED';
  protectionExpiresAt: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface PartnerCommissionRecord {
  id: string;
  partnerId: string;
  opportunityId: string;
  qualifyingCashCollectedMinor: number;
  commissionRatePct: number;
  commissionAmountMinor: number;
  status:
    | 'POTENTIAL'
    | 'ATTRIBUTION_REVIEW'
    | 'ELIGIBLE_PENDING_COLLECTION'
    | 'APPROVAL_REQUIRED'
    | 'APPROVED_PAYABLE'
    | 'PAYMENT_REQUESTED'
    | 'PAID_VERIFIED'
    | 'DISPUTED'
    | 'CANCELLED';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export class CommercialPartnerNetwork {
  private partners = new Map<string, CommercialPartner>();
  private referrals = new Map<string, PartnerReferral>();
  private accountAttributions = new Map<string, string>(); // prospectAccountId -> referralId
  private commissions = new Map<string, PartnerCommissionRecord>();

  public registerPartner(partner: CommercialPartner): void {
    this.partners.set(partner.id, partner);
  }

  public getPartner(partnerId: string): CommercialPartner | undefined {
    return this.partners.get(partnerId);
  }

  public submitReferral(params: {
    id: string;
    partnerId: string;
    prospectAccountId: string;
    introductionEvidenceUrl?: string;
    prospectSignatoryEmail?: string;
    partnerOfficerEmails?: string[];
  }): PartnerReferral {
    const partner = this.partners.get(params.partnerId);
    if (!partner || partner.status !== 'ACTIVE') {
      throw new Error(`Partner ${params.partnerId} is not active or authorized to submit referrals`);
    }

    // 1. Self-Referral Prevention
    if (params.prospectSignatoryEmail && params.partnerOfficerEmails) {
      const match = params.partnerOfficerEmails.some(
        e => e.toLowerCase() === params.prospectSignatoryEmail!.toLowerCase()
      );
      if (match) {
        throw new Error('Self-Referral Violation: Purchasing entity officers cannot claim partner referral fees for their own property');
      }
    }

    // 2. Duplicate Referral Attribution Protection
    if (this.accountAttributions.has(params.prospectAccountId)) {
      const existingRefId = this.accountAttributions.get(params.prospectAccountId)!;
      const existing = this.referrals.get(existingRefId);
      if (existing && new Date() < new Date(existing.protectionExpiresAt)) {
        throw new Error(`Referral Collision: Account ${params.prospectAccountId} is already attributed to partner ${existing.partnerId} under active 90-day protection window.`);
      }
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString(); // 90 days protection

    const referral: PartnerReferral = {
      id: params.id,
      partnerId: params.partnerId,
      prospectAccountId: params.prospectAccountId,
      introductionEvidenceUrl: params.introductionEvidenceUrl,
      prospectSignatoryEmail: params.prospectSignatoryEmail,
      attributionStatus: 'APPROVED',
      protectionExpiresAt: expiresAt,
      createdAt: now.toISOString(),
    };

    this.referrals.set(referral.id, referral);
    this.accountAttributions.set(params.prospectAccountId, referral.id);
    return referral;
  }

  public calculateCommission(params: {
    id: string;
    partnerId: string;
    opportunityId: string;
    qualifyingCashCollectedMinor: number;
  }): PartnerCommissionRecord {
    const partner = this.partners.get(params.partnerId);
    if (!partner) throw new Error(`Partner ${params.partnerId} not found`);

    if (partner.status === 'REVOKED' || partner.status === 'SUSPENDED') {
      throw new Error(`Commission Blocked: Partner ${params.partnerId} status is ${partner.status}`);
    }

    const commissionAmountMinor = Math.round(
      params.qualifyingCashCollectedMinor * (partner.commissionSchedulePct / 100)
    );

    const now = new Date().toISOString();
    const commission: PartnerCommissionRecord = {
      id: params.id,
      partnerId: params.partnerId,
      opportunityId: params.opportunityId,
      qualifyingCashCollectedMinor: params.qualifyingCashCollectedMinor,
      commissionRatePct: partner.commissionSchedulePct,
      commissionAmountMinor,
      status: params.qualifyingCashCollectedMinor > 0 ? 'APPROVAL_REQUIRED' : 'ELIGIBLE_PENDING_COLLECTION',
      createdAt: now,
      updatedAt: now,
    };

    this.commissions.set(commission.id, commission);
    return commission;
  }

  public approveCommission(commissionId: string, financeOfficerId: string): PartnerCommissionRecord {
    const comm = this.commissions.get(commissionId);
    if (!comm) throw new Error(`Commission ${commissionId} not found`);

    if (comm.qualifyingCashCollectedMinor <= 0) {
      throw new Error('Financial Safety Violation: Commission cannot be approved payable before verified cash collection!');
    }

    comm.status = 'APPROVED_PAYABLE';
    comm.approvedBy = financeOfficerId;
    comm.approvedAt = new Date().toISOString();
    comm.updatedAt = comm.approvedAt;
    return comm;
  }

  public clear(): void {
    this.partners.clear();
    this.referrals.clear();
    this.accountAttributions.clear();
    this.commissions.clear();
  }
}

export const commercialPartnerNetwork = new CommercialPartnerNetwork();
