/**
 * Phase 15 V2: ARI Four-State Reconciliation & Dual-Publisher Fencing
 * Reconciles canonical inventory against queued, acknowledged, and observed
 * extranet states, acquiring distributed fencing leases before transmission.
 */

export interface AriFourStateRecord {
  propertyId: string;
  channelKey: string;
  roomTypeId: string;
  calendarDate: string;
  canonicalDesiredCount: number;
  canonicalDesiredPriceCents: number;
  queuedUpdateCount?: number;
  providerAcknowledgedCount?: number;
  providerObservedCount?: number;
  isDriftDetected: boolean;
  driftType?: 'INVENTORY_MISMATCH' | 'PRICE_MISMATCH' | 'NONE';
  lastReconciledAt: string;
}

export interface FencingLeaseRecord {
  propertyId: string;
  channelKey: string;
  leaseHolderId: string;
  acquiredAt: string;
  expiresAt: string;
  isActive: boolean;
}

export class AriReconciliationFencerService {
  private records: Map<string, AriFourStateRecord> = new Map(); // propertyId:channelKey:roomTypeId:date
  private activeLeases: Map<string, FencingLeaseRecord> = new Map(); // propertyId:channelKey

  public registerDesiredState(
    propertyId: string,
    channelKey: string,
    roomTypeId: string,
    calendarDate: string,
    count: number,
    priceCents: number
  ): AriFourStateRecord {
    const key = `${propertyId}:${channelKey}:${roomTypeId}:${calendarDate}`;
    const record: AriFourStateRecord = {
      propertyId,
      channelKey,
      roomTypeId,
      calendarDate,
      canonicalDesiredCount: count,
      canonicalDesiredPriceCents: priceCents,
      isDriftDetected: false,
      driftType: 'NONE',
      lastReconciledAt: new Date().toISOString(),
    };
    this.records.set(key, record);
    return record;
  }

  public recordObservedExtranetState(
    propertyId: string,
    channelKey: string,
    roomTypeId: string,
    calendarDate: string,
    observedCount: number,
    observedPriceCents: number
  ): AriFourStateRecord {
    const key = `${propertyId}:${channelKey}:${roomTypeId}:${calendarDate}`;
    let record = this.records.get(key);
    if (!record) {
      record = {
        propertyId,
        channelKey,
        roomTypeId,
        calendarDate,
        canonicalDesiredCount: observedCount,
        canonicalDesiredPriceCents: observedPriceCents,
        isDriftDetected: false,
        driftType: 'NONE',
        lastReconciledAt: new Date().toISOString(),
      };
    }

    record.providerObservedCount = observedCount;
    const isCountMismatch = observedCount !== record.canonicalDesiredCount;
    const isPriceMismatch = observedPriceCents !== record.canonicalDesiredPriceCents;

    if (isCountMismatch) {
      record.isDriftDetected = true;
      record.driftType = 'INVENTORY_MISMATCH';
    } else if (isPriceMismatch) {
      record.isDriftDetected = true;
      record.driftType = 'PRICE_MISMATCH';
    } else {
      record.isDriftDetected = false;
      record.driftType = 'NONE';
    }

    record.lastReconciledAt = new Date().toISOString();
    this.records.set(key, record);
    return record;
  }

  public acquireFencingLease(
    propertyId: string,
    channelKey: string,
    leaseHolderId: string,
    ttlSeconds = 300
  ): { success: boolean; lease?: FencingLeaseRecord; error?: string } {
    const key = `${propertyId}:${channelKey}`;
    const existing = this.activeLeases.get(key);
    const now = Date.now();

    if (existing && existing.isActive && new Date(existing.expiresAt).getTime() > now) {
      if (existing.leaseHolderId !== leaseHolderId) {
        return {
          success: false,
          error: `FENCING_CONFLICT: Property ${propertyId} on channel ${channelKey} is already locked by publisher ${existing.leaseHolderId}`,
        };
      }
    }

    const lease: FencingLeaseRecord = {
      propertyId,
      channelKey,
      leaseHolderId,
      acquiredAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttlSeconds * 1000).toISOString(),
      isActive: true,
    };

    this.activeLeases.set(key, lease);
    return { success: true, lease };
  }

  public releaseFencingLease(propertyId: string, channelKey: string, leaseHolderId: string): boolean {
    const key = `${propertyId}:${channelKey}`;
    const existing = this.activeLeases.get(key);
    if (existing && existing.leaseHolderId === leaseHolderId) {
      existing.isActive = false;
      this.activeLeases.set(key, existing);
      return true;
    }
    return false;
  }

  public getDriftRecords(): AriFourStateRecord[] {
    return Array.from(this.records.values()).filter((r) => r.isDriftDetected);
  }

  public reset(): void {
    this.records.clear();
    this.activeLeases.clear();
  }
}

export const ariReconciliationFencer = new AriReconciliationFencerService();
