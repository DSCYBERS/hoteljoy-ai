/**
 * Phase 14: Enterprise Privacy & Data Residency Engine
 * 5-tier classification, cross-border transfer controls, and legal hold protected erasure.
 */

export type DataClassificationTier =
  | 'PUBLIC'
  | 'INTERNAL'
  | 'CONFIDENTIAL'
  | 'RESTRICTED'
  | 'HIGHLY_RESTRICTED';

export type ResidencyRegion = 'US_EAST' | 'EU_CENTRAL' | 'AP_SOUTH' | 'GLOBAL';

export interface DatasetResidencyPolicy {
  datasetId: string;
  classificationTier: DataClassificationTier;
  sovereigntyRegion: ResidencyRegion;
  retentionDays: number;
}

export interface LegalHoldRecord {
  id: string;
  tenantId: string;
  subjectId: string; // guest or employee ID
  matterName: string;
  holdReason: string;
  authorizedBy: string;
  placedAt: string;
  releasedAt?: string;
  status: 'ACTIVE' | 'RELEASED';
}

export class PrivacyDataResidencyService {
  private policies: Map<string, DatasetResidencyPolicy> = new Map();
  private legalHolds: Map<string, LegalHoldRecord[]> = new Map(); // key: tenantId:subjectId

  public reset(): void {
    this.policies.clear();
    this.legalHolds.clear();
  }

  public setResidencyPolicy(policy: DatasetResidencyPolicy): DatasetResidencyPolicy {
    this.policies.set(policy.datasetId, { ...policy });
    return policy;
  }

  public getResidencyPolicy(datasetId: string): DatasetResidencyPolicy | undefined {
    return this.policies.get(datasetId);
  }

  public placeLegalHold(params: {
    id: string;
    tenantId: string;
    subjectId: string;
    matterName: string;
    holdReason: string;
    authorizedBy: string;
  }): LegalHoldRecord {
    const key = `${params.tenantId}:${params.subjectId}`;
    const list = this.legalHolds.get(key) || [];

    const record: LegalHoldRecord = {
      id: params.id,
      tenantId: params.tenantId,
      subjectId: params.subjectId,
      matterName: params.matterName,
      holdReason: params.holdReason,
      authorizedBy: params.authorizedBy,
      placedAt: new Date().toISOString(),
      status: 'ACTIVE',
    };

    list.push(record);
    this.legalHolds.set(key, list);
    return record;
  }

  public releaseLegalHold(tenantId: string, subjectId: string, holdId: string): boolean {
    const key = `${tenantId}:${subjectId}`;
    const list = this.legalHolds.get(key) || [];
    const hold = list.find((h) => h.id === holdId && h.status === 'ACTIVE');
    if (!hold) return false;

    hold.status = 'RELEASED';
    hold.releasedAt = new Date().toISOString();
    return true;
  }

  public hasActiveLegalHold(tenantId: string, subjectId: string): boolean {
    const key = `${tenantId}:${subjectId}`;
    const list = this.legalHolds.get(key) || [];
    return list.some((h) => h.status === 'ACTIVE');
  }

  public processErasureRequest(
    tenantId: string,
    subjectId: string,
    requestActorId: string
  ): {
    allowed: boolean;
    status: 'COMPLETED' | 'BLOCKED_BY_LEGAL_HOLD';
    reason: string;
    erasureTimestamp?: string;
  } {
    if (this.hasActiveLegalHold(tenantId, subjectId)) {
      return {
        allowed: false,
        status: 'BLOCKED_BY_LEGAL_HOLD',
        reason: `Subject ${subjectId} is subject to an active legal hold. Deletion prohibited under compliance policy.`,
      };
    }

    return {
      allowed: true,
      status: 'COMPLETED',
      reason: `Data subject ${subjectId} records marked for cryptographic erasure / pseudonymization by ${requestActorId}.`,
      erasureTimestamp: new Date().toISOString(),
    };
  }

  public validateCrossBorderTransfer(
    datasetId: string,
    sourceRegion: ResidencyRegion,
    destinationRegion: ResidencyRegion
  ): { allowed: boolean; reason?: string } {
    if (sourceRegion === destinationRegion || destinationRegion === 'GLOBAL') {
      return { allowed: true };
    }

    const policy = this.policies.get(datasetId);
    if (!policy) {
      // Default to strict restriction if policy is unconfigured
      return {
        allowed: false,
        reason: `No data residency policy defined for dataset ${datasetId}. Cross-border transfer from ${sourceRegion} to ${destinationRegion} denied by default.`,
      };
    }

    // EU sovereignty protection
    if (policy.sovereigntyRegion === 'EU_CENTRAL' && destinationRegion !== 'EU_CENTRAL') {
      if (policy.classificationTier === 'RESTRICTED' || policy.classificationTier === 'HIGHLY_RESTRICTED') {
        return {
          allowed: false,
          reason: `EU GDPR strict residency violation: ${policy.classificationTier} data cannot leave EU_CENTRAL to ${destinationRegion}.`,
        };
      }
    }

    return { allowed: true };
  }
}

export const privacyDataResidencyService = new PrivacyDataResidencyService();
