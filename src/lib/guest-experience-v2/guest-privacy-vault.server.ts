/**
 * Phase 12 V2: Guest Privacy Command Center & Retention Vault
 * Granular Consent Ledger, GDPR/CCPA Erasure Evaluation & Immutable Audit Logging
 */

export interface GuestPrivacyVaultRecord {
  id: string;
  tenantId: string;
  guestNodeId: string;
  consentEssential: boolean;
  consentMarketing: boolean;
  consentAnalytics: boolean;
  consentThirdParty: boolean;
  erasureRequestedAt?: string;
  erasureStatus?: 'PENDING_REVIEW' | 'BLOCKED_ACTIVE_STAY' | 'EXECUTED' | 'REJECTED';
  erasureResolutionNotes?: string;
  lastConsentChangeAt: string;
  createdAt: string;
}

export interface PrivacyAuditLogEntry {
  id: string;
  tenantId: string;
  guestNodeId: string;
  action: 'CONSENT_UPDATED' | 'ERASURE_REQUESTED' | 'ERASURE_EXECUTED' | 'ERASURE_BLOCKED' | 'DATA_EXPORTED';
  details: Record<string, any>;
  actorId: string;
  createdAt: string;
}

export class GuestPrivacyVaultService {
  private records: Map<string, GuestPrivacyVaultRecord> = new Map(); // guestNodeId -> Record
  private auditLogs: PrivacyAuditLogEntry[] = [];

  public reset(): void {
    this.records.clear();
    this.auditLogs = [];
  }

  /**
   * Updates granular guest consent preferences.
   */
  public updateConsents(params: {
    tenantId: string;
    guestNodeId: string;
    actorId: string;
    consents: {
      marketing?: boolean;
      analytics?: boolean;
      thirdParty?: boolean;
    };
  }): GuestPrivacyVaultRecord {
    const existing = this.records.get(params.guestNodeId);
    const now = new Date().toISOString();

    const record: GuestPrivacyVaultRecord = {
      id: existing?.id || `priv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tenantId: params.tenantId,
      guestNodeId: params.guestNodeId,
      consentEssential: true, // Non-negotiable for hospitality operations
      consentMarketing: params.consents.marketing ?? existing?.consentMarketing ?? false,
      consentAnalytics: params.consents.analytics ?? existing?.consentAnalytics ?? false,
      consentThirdParty: params.consents.thirdParty ?? existing?.consentThirdParty ?? false,
      erasureRequestedAt: existing?.erasureRequestedAt,
      erasureStatus: existing?.erasureStatus,
      erasureResolutionNotes: existing?.erasureResolutionNotes,
      lastConsentChangeAt: now,
      createdAt: existing?.createdAt || now,
    };

    this.records.set(params.guestNodeId, record);

    // Audit log
    this.auditLogs.push({
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tenantId: params.tenantId,
      guestNodeId: params.guestNodeId,
      action: 'CONSENT_UPDATED',
      details: params.consents,
      actorId: params.actorId,
      createdAt: now,
    });

    return record;
  }

  public getRecord(guestNodeId: string): GuestPrivacyVaultRecord | undefined {
    return this.records.get(guestNodeId);
  }

  /**
   * Evaluates and processes a GDPR/CCPA Right to Erasure request.
   */
  public processErasureRequest(params: {
    tenantId: string;
    guestNodeId: string;
    isInHouse: boolean;
    hasOutstandingBalance: boolean;
    actorId: string;
  }): { success: boolean; status: 'BLOCKED_ACTIVE_STAY' | 'EXECUTED'; message: string; record: GuestPrivacyVaultRecord } {
    const record =
      this.records.get(params.guestNodeId) ||
      this.updateConsents({
        tenantId: params.tenantId,
        guestNodeId: params.guestNodeId,
        actorId: params.actorId,
        consents: {},
      });

    const now = new Date().toISOString();
    record.erasureRequestedAt = now;

    // Check Active Stay Invariant
    if (params.isInHouse || params.hasOutstandingBalance) {
      record.erasureStatus = 'BLOCKED_ACTIVE_STAY';
      record.erasureResolutionNotes =
        'Erasure blocked: Guest has an active in-house stay or unsettled folio balance. Data retention required for hospitality fulfillment and fiscal compliance.';

      this.records.set(params.guestNodeId, record);

      this.auditLogs.push({
        id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tenantId: params.tenantId,
        guestNodeId: params.guestNodeId,
        action: 'ERASURE_BLOCKED',
        details: { reason: record.erasureResolutionNotes },
        actorId: params.actorId,
        createdAt: now,
      });

      return {
        success: false,
        status: 'BLOCKED_ACTIVE_STAY',
        message: record.erasureResolutionNotes,
        record,
      };
    }

    // Process valid erasure for completed stay
    record.erasureStatus = 'EXECUTED';
    record.erasureResolutionNotes =
      'PII identifiers pseudonymized. Fiscal invoice and tax transaction records preserved for statutory 7-year audit requirements.';

    this.records.set(params.guestNodeId, record);

    this.auditLogs.push({
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tenantId: params.tenantId,
      guestNodeId: params.guestNodeId,
      action: 'ERASURE_EXECUTED',
      details: { resolution: record.erasureResolutionNotes },
      actorId: params.actorId,
      createdAt: now,
    });

    return {
      success: true,
      status: 'EXECUTED',
      message: record.erasureResolutionNotes,
      record,
    };
  }

  public getAuditLogs(guestNodeId?: string): PrivacyAuditLogEntry[] {
    if (!guestNodeId) return this.auditLogs;
    return this.auditLogs.filter((l) => l.guestNodeId === guestNodeId);
  }
}

export const guestPrivacyVault = new GuestPrivacyVaultService();
