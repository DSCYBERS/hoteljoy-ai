/**
 * Phase 12: Digital Pre-Arrival & Identity Evidence Service
 * Secure Registration, Identity Document Review & Retention Governance
 */

import { createHash } from 'crypto';

export interface PrearrivalSubmission {
  id: string;
  grantId: string;
  reservationId: string;
  estimatedArrivalTime: string;
  vehicleRegistration?: string;
  dietaryPreferences?: string;
  specialRequests?: string;
  submittedAt: string;
}

export interface IdentityEvidenceRecord {
  id: string;
  grantId: string;
  reservationId: string;
  documentType: 'PASSPORT' | 'NATIONAL_ID' | 'DRIVERS_LICENSE';
  documentNumberHash: string;
  encryptedBlobRef: string;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  retentionExpiryDate: string; // YYYY-MM-DD
  createdAt: string;
}

export class PreArrivalIdentityService {
  private submissions: Map<string, PrearrivalSubmission> = new Map();
  private identityRecords: Map<string, IdentityEvidenceRecord> = new Map();

  public reset(): void {
    this.submissions.clear();
    this.identityRecords.clear();
  }

  /**
   * Submits pre-arrival details for a stay.
   */
  public submitPrearrival(params: {
    grantId: string;
    reservationId: string;
    estimatedArrivalTime: string;
    vehicleRegistration?: string;
    dietaryPreferences?: string;
    specialRequests?: string;
  }): PrearrivalSubmission {
    const id = `prearr_${params.grantId}_${Date.now()}`;
    const submission: PrearrivalSubmission = {
      id,
      grantId: params.grantId,
      reservationId: params.reservationId,
      estimatedArrivalTime: params.estimatedArrivalTime,
      vehicleRegistration: params.vehicleRegistration,
      dietaryPreferences: params.dietaryPreferences,
      specialRequests: params.specialRequests,
      submittedAt: new Date().toISOString()
    };

    this.submissions.set(params.reservationId, submission);
    return submission;
  }

  public getPrearrival(reservationId: string): PrearrivalSubmission | undefined {
    return this.submissions.get(reservationId);
  }

  /**
   * Uploads and registers identity evidence.
   * Validates file size and allowed image/pdf formats.
   */
  public uploadIdentityEvidence(params: {
    grantId: string;
    reservationId: string;
    documentType: IdentityEvidenceRecord['documentType'];
    rawDocumentNumber: string;
    fileMimeType: string;
    fileSizeBytes: number;
    checkoutDate: string;
  }): IdentityEvidenceRecord {
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedMimeTypes.includes(params.fileMimeType)) {
      throw new Error(`SECURITY_ALERT_INVALID_FILE_TYPE: MIME type '${params.fileMimeType}' is prohibited for identity evidence.`);
    }

    // 10MB max
    if (params.fileSizeBytes > 10 * 1024 * 1024) {
      throw new Error('SECURITY_ALERT_FILE_TOO_LARGE: Uploaded identity evidence exceeds 10MB limit.');
    }

    const docHash = createHash('sha256').update(params.rawDocumentNumber.trim().toUpperCase()).digest('hex');
    const encryptedBlobRef = `enc_vault_s3_${params.reservationId}_${docHash.slice(0, 12)}`;

    // Standard retention: checkout date + 365 days
    const coDate = new Date(params.checkoutDate);
    coDate.setDate(coDate.getDate() + 365);
    const retentionExpiryDate = coDate.toISOString().split('T')[0];

    const id = `id_ev_${params.reservationId}_${Date.now()}`;
    const record: IdentityEvidenceRecord = {
      id,
      grantId: params.grantId,
      reservationId: params.reservationId,
      documentType: params.documentType,
      documentNumberHash: docHash,
      encryptedBlobRef,
      status: 'PENDING_REVIEW',
      retentionExpiryDate,
      createdAt: new Date().toISOString()
    };

    this.identityRecords.set(params.reservationId, record);
    return record;
  }

  public getIdentityRecord(reservationId: string): IdentityEvidenceRecord | undefined {
    return this.identityRecords.get(reservationId);
  }

  /**
   * Staff review workflow for identity verification.
   */
  public reviewIdentityEvidence(
    reservationId: string,
    decision: {
      action: 'APPROVE' | 'REJECT';
      reviewerStaffId: string;
      rejectionReason?: string;
    }
  ): IdentityEvidenceRecord {
    const record = this.identityRecords.get(reservationId);
    if (!record) {
      throw new Error(`Identity evidence record not found for reservation: ${reservationId}`);
    }

    if (decision.action === 'APPROVE') {
      record.status = 'APPROVED';
      record.rejectionReason = undefined;
    } else {
      record.status = 'REJECTED';
      record.rejectionReason = decision.rejectionReason || 'Document illegible or unverified.';
    }

    record.reviewedBy = decision.reviewerStaffId;
    record.reviewedAt = new Date().toISOString();
    return record;
  }

  /**
   * Enforces data retention policy: purges records past their legal retention expiry date.
   */
  public purgeExpiredIdentityRecords(asOfDate?: string): { purgedCount: number } {
    const targetDate = asOfDate || new Date().toISOString().split('T')[0];
    let purged = 0;

    for (const [resId, record] of Array.from(this.identityRecords.entries())) {
      if (record.retentionExpiryDate < targetDate) {
        this.identityRecords.delete(resId);
        purged++;
      }
    }

    return { purgedCount: purged };
  }
}

export const preArrivalIdentityService = new PreArrivalIdentityService();
