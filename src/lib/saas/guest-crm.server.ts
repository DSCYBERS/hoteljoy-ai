/**
 * Central Guest CRM & Privacy Governance Service (Phase 5)
 * Manages verified guest identities, stay history, DPDP 2025 consent receipts, and data subject exports.
 */

export interface GuestCrmProfile {
  id: string;
  organizationId: string;
  email: string;
  phone?: string;
  fullName: string;
  nationality?: string;
  vipStatus: 'STANDARD' | 'SILVER' | 'GOLD' | 'VIP';
  preferences: {
    highFloor?: boolean;
    quietZone?: boolean;
    dietaryRestrictions?: string[];
  };
  totalStays: number;
  totalSpendCents: number;
  notes?: string;
  sourceChannel: 'DIRECT' | 'OTA_IMPORT' | 'WALK_IN';
  createdAt: string;
}

export interface ConsentReceipt {
  id: string;
  guestId: string;
  organizationId: string;
  consentType: 'MARKETING_EMAIL' | 'MARKETING_SMS' | 'SERVICE_COMMUNICATIONS';
  purpose: string;
  isGranted: boolean;
  grantedAt: string;
  revokedAt?: string;
  receiptToken: string;
}

export type GuestConsentReceipt = ConsentReceipt;

export class GuestCrmService {
  private static profiles: Map<string, GuestCrmProfile> = new Map(); // id -> profile
  private static consentStore: Map<string, ConsentReceipt[]> = new Map(); // guestId -> receipts
  private static suppressionList: Set<string> = new Set(); // email/phone suppressed

  /**
   * Registers or resolves a verified guest profile within an organization.
   */
  static getOrCreateProfile(params: {
    organizationId: string;
    email: string;
    fullName: string;
    phone?: string;
    sourceChannel?: GuestCrmProfile['sourceChannel'];
  }): GuestCrmProfile {
    const normalizedEmail = params.email.toLowerCase().trim();
    const existing = Array.from(this.profiles.values()).find(
      (p) => p.organizationId === params.organizationId && p.email.toLowerCase() === normalizedEmail
    );

    if (existing) {
      return existing;
    }

    const id = `crm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const profile: GuestCrmProfile = {
      id,
      organizationId: params.organizationId,
      email: normalizedEmail,
      phone: params.phone,
      fullName: params.fullName,
      vipStatus: 'STANDARD',
      preferences: { highFloor: true, quietZone: false },
      totalStays: 0,
      totalSpendCents: 0,
      sourceChannel: params.sourceChannel ?? 'DIRECT',
      createdAt: new Date().toISOString(),
    };

    this.profiles.set(id, profile);
    return profile;
  }

  /**
   * Records a DPDP-compliant consent receipt.
   */
  static recordConsent(params: {
    guestId: string;
    organizationId: string;
    consentType: ConsentReceipt['consentType'];
    purpose: string;
    isGranted: boolean;
  }): ConsentReceipt {
    const profile = this.profiles.get(params.guestId);
    if (!profile) throw new Error('Guest profile not found.');

    const receiptToken = `cns_rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const receipt: ConsentReceipt = {
      id: `cns_${Date.now()}`,
      guestId: params.guestId,
      organizationId: params.organizationId,
      consentType: params.consentType,
      purpose: params.purpose,
      isGranted: params.isGranted,
      grantedAt: new Date().toISOString(),
      receiptToken,
    };

    const list = this.consentStore.get(params.guestId) ?? [];
    list.push(receipt);
    this.consentStore.set(params.guestId, list);

    if (!params.isGranted) {
      this.suppressionList.add(profile.email.toLowerCase());
    } else {
      this.suppressionList.delete(profile.email.toLowerCase());
    }

    return receipt;
  }

  /**
   * Checks if marketing is legally permitted for a guest under DPDP 2025.
   */
  static isMarketingPermitted(guestId: string): boolean {
    const profile = this.profiles.get(guestId);
    if (!profile) return false;

    // OTA-imported guest details are strictly prohibited from receiving unsolicited marketing
    if (profile.sourceChannel === 'OTA_IMPORT') {
      const explicitOptIn = (this.consentStore.get(guestId) ?? []).find(
        (c) => c.consentType === 'MARKETING_EMAIL' && c.isGranted
      );
      if (!explicitOptIn) return false;
    }

    if (this.suppressionList.has(profile.email.toLowerCase())) {
      return false;
    }

    const receipts = this.consentStore.get(guestId) ?? [];
    const latestMarketingConsent = receipts
      .filter((c) => c.consentType === 'MARKETING_EMAIL')
      .sort((a, b) => new Date(b.grantedAt).getTime() - new Date(a.grantedAt).getTime())[0];

    return Boolean(latestMarketingConsent?.isGranted);
  }

  /**
   * Processes a one-click unsubscribe request.
   */
  static processUnsubscribe(email: string): void {
    const normalized = email.toLowerCase().trim();
    this.suppressionList.add(normalized);

    // Update receipts for all matching profiles
    Array.from(this.profiles.values())
      .filter((p) => p.email.toLowerCase() === normalized)
      .forEach((p) => {
        this.recordConsent({
          guestId: p.id,
          organizationId: p.organizationId,
          consentType: 'MARKETING_EMAIL',
          purpose: 'User requested unsubscribe',
          isGranted: false,
        });
      });
  }

  /**
   * Generates a DPDP / GDPR data export bundle for a guest.
   */
  static exportGuestData(guestId: string): {
    profile: GuestCrmProfile;
    consentHistory: ConsentReceipt[];
    exportTimestamp: string;
  } {
    const profile = this.profiles.get(guestId);
    if (!profile) throw new Error('Guest profile not found.');

    return {
      profile,
      consentHistory: this.consentStore.get(guestId) ?? [],
      exportTimestamp: new Date().toISOString(),
    };
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.profiles.clear();
    this.consentStore.clear();
    this.suppressionList.clear();
  }

  static isSuppressed(email: string): boolean {
    return this.suppressionList.has(email.toLowerCase().trim());
  }

  static recordOptOut(email: string): void {
    this.processUnsubscribe(email);
  }

  static listProfiles(organizationId: string): Array<
    GuestCrmProfile & {
      marketing_consent: boolean;
      opt_out_timestamp?: string | null;
      source_channel: string;
      total_stays: number;
      consent_receipt_id?: string;
    }
  > {
    return Array.from(this.profiles.values())
      .filter((p) => p.organizationId === organizationId)
      .map((p) => {
        const isPermitted = this.isMarketingPermitted(p.id);
        const receipts = this.consentStore.get(p.id) ?? [];
        return {
          ...p,
          marketing_consent: isPermitted,
          opt_out_timestamp: this.isSuppressed(p.email) ? new Date().toISOString() : null,
          source_channel: p.sourceChannel,
          total_stays: p.totalStays,
          consent_receipt_id: receipts[0]?.receiptToken,
        };
      });
  }

  static upsertProfile(params: {
    organizationId: string;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    sourceChannel?: 'DIRECT' | 'OTA_IMPORT' | 'WALK_IN';
    marketingConsent?: boolean;
    consentMethod?: string;
  }): GuestCrmProfile {
    const profile = this.getOrCreateProfile({
      organizationId: params.organizationId,
      email: params.email,
      fullName: `${params.firstName} ${params.lastName}`,
      phone: params.phone,
      sourceChannel: params.sourceChannel,
    });

    if (params.marketingConsent !== undefined) {
      this.recordConsent({
        guestId: profile.id,
        organizationId: params.organizationId,
        consentType: 'MARKETING_EMAIL',
        purpose: params.consentMethod || 'Direct Guest Registration',
        isGranted: params.marketingConsent,
      });
    }

    return profile;
  }
}
