// AI HOTEL OS — PHASE 6
// OTA Connectivity Reliability, Reconciliation & Circuit Breaker Engine

export type OtaChannelName = 'BOOKING_COM' | 'EXPEDIA' | 'AGODA' | 'AIRBNB';
export type ChannelHealthStatus = 'OPERATIONAL' | 'DEGRADED' | 'PAUSED' | 'FAILED';

export interface OtaChannelHealthRecord {
  channel: OtaChannelName;
  propertyId: string;
  status: ChannelHealthStatus;
  lastAuthSuccess: string;
  lastAriAckAt: string;
  pendingSyncCount: number;
  failedRequestCount: number;
  consecutiveErrorsCount: number;
  circuitBreakerTripped: boolean;
  lastErrorCode?: string;
  lastErrorReason?: string;
  updatedAt: string;
}

export interface OtaReconciliationRecord {
  id: string;
  channel: OtaChannelName;
  propertyId: string;
  otaReservationId: string;
  disparityType: 'MISSING_IN_PMS' | 'AMOUNT_MISMATCH' | 'CANCELLED_ON_OTA';
  amountCents: number;
  status: 'PENDING_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolvedAt?: string;
}

export class OtaReliabilityCenterService {
  private static channels: Map<string, OtaChannelHealthRecord> = new Map(); // `${channel}_${propertyId}`
  private static reconciliations: Map<string, OtaReconciliationRecord> = new Map();

  static initializeChannel(channel: OtaChannelName, propertyId: string): OtaChannelHealthRecord {
    const key = `${channel}_${propertyId}`;
    const now = new Date().toISOString();
    const record: OtaChannelHealthRecord = {
      channel,
      propertyId,
      status: 'OPERATIONAL',
      lastAuthSuccess: now,
      lastAriAckAt: now,
      pendingSyncCount: 0,
      failedRequestCount: 0,
      consecutiveErrorsCount: 0,
      circuitBreakerTripped: false,
      updatedAt: now,
    };
    this.channels.set(key, record);
    return record;
  }

  static recordSyncSuccess(channel: OtaChannelName, propertyId: string): void {
    const key = `${channel}_${propertyId}`;
    const rec = this.channels.get(key) ?? this.initializeChannel(channel, propertyId);
    rec.status = 'OPERATIONAL';
    rec.lastAriAckAt = new Date().toISOString();
    rec.consecutiveErrorsCount = 0;
    rec.circuitBreakerTripped = false;
    rec.updatedAt = new Date().toISOString();
  }

  static recordSyncFailure(channel: OtaChannelName, propertyId: string, errorCode: string, errorReason: string): OtaChannelHealthRecord {
    const key = `${channel}_${propertyId}`;
    const rec = this.channels.get(key) ?? this.initializeChannel(channel, propertyId);

    rec.failedRequestCount++;
    rec.consecutiveErrorsCount++;
    rec.lastErrorCode = errorCode;
    rec.lastErrorReason = errorReason;
    rec.updatedAt = new Date().toISOString();

    // Circuit breaker trips after 3 consecutive failures
    if (rec.consecutiveErrorsCount >= 3) {
      rec.status = 'PAUSED';
      rec.circuitBreakerTripped = true;
    } else {
      rec.status = 'DEGRADED';
    }

    return rec;
  }

  static resumeChannel(channel: OtaChannelName, propertyId: string): OtaChannelHealthRecord {
    const key = `${channel}_${propertyId}`;
    const rec = this.channels.get(key);
    if (!rec) throw new Error('Channel not found');

    rec.status = 'OPERATIONAL';
    rec.consecutiveErrorsCount = 0;
    rec.circuitBreakerTripped = false;
    rec.updatedAt = new Date().toISOString();
    return rec;
  }

  static addReconciliationItem(item: {
    channel: OtaChannelName;
    propertyId: string;
    otaReservationId: string;
    disparityType: OtaReconciliationRecord['disparityType'];
    amountCents: number;
  }): OtaReconciliationRecord {
    const id = `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const record: OtaReconciliationRecord = {
      id,
      channel: item.channel,
      propertyId: item.propertyId,
      otaReservationId: item.otaReservationId,
      disparityType: item.disparityType,
      amountCents: item.amountCents,
      status: 'PENDING_REVIEW',
    };
    this.reconciliations.set(id, record);
    return record;
  }

  static resolveReconciliation(reconciliationId: string): boolean {
    const rec = this.reconciliations.get(reconciliationId);
    if (!rec) return false;
    rec.status = 'RESOLVED';
    rec.resolvedAt = new Date().toISOString();
    return true;
  }

  static getChannelHealth(channel: OtaChannelName, propertyId: string): OtaChannelHealthRecord | undefined {
    return this.channels.get(`${channel}_${propertyId}`);
  }

  static listAllChannels(): OtaChannelHealthRecord[] {
    return Array.from(this.channels.values());
  }

  static listReconciliations(propertyId?: string): OtaReconciliationRecord[] {
    const all = Array.from(this.reconciliations.values());
    if (propertyId) return all.filter((r) => r.propertyId === propertyId);
    return all;
  }

  static reset(): void {
    this.channels.clear();
    this.reconciliations.clear();
  }
}
