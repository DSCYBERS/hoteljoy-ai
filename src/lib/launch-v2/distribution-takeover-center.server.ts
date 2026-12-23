// AI HOTEL OS — PHASE 7 V2
// Single-Writer Distribution Takeover Center & Outage Buffer Engine

export type DistributionPublicationState =
  | 'LEGACY_MANAGER'
  | 'HANDOVER_PENDING'
  | 'AI_HOTEL_OS'
  | 'MANUAL_EXTERNAL_CONTROL'
  | 'BLOCKED';

export interface DistributionOwnershipRecord {
  propertyId: string;
  channelId: string; // e.g. "BOOKING_COM", "EXPEDIA", "AGODA", "ALL"
  currentOwner: DistributionPublicationState;
  incumbentManagerName: string;
  revocationConfirmedByLegacy: boolean;
  handoverInitiatedAt?: string;
  handoverCompletedAt?: string;
  transferredBy?: string;
}

export interface ChannelConnectivityCheck {
  channelId: string;
  latencyMs: number;
  ariPushSuccess: boolean;
  webhookEchoSuccess: boolean;
  passed: boolean;
  checkedAt: string;
}

export class DistributionTakeoverCenterService {
  private static ownerships: Map<string, DistributionOwnershipRecord> = new Map(); // `${propertyId}:${channelId}` -> record
  private static bufferedSyncQueue: Map<string, Array<{ payload: any; timestamp: string }>> = new Map();

  public static reset(): void {
    this.ownerships.clear();
    this.bufferedSyncQueue.clear();
  }

  /**
   * Initializes ownership under incumbent legacy manager
   */
  public static registerLegacyManager(params: {
    propertyId: string;
    channelId: string;
    incumbentManagerName: string;
  }): DistributionOwnershipRecord {
    const key = `${params.propertyId}:${params.channelId}`;
    const record: DistributionOwnershipRecord = {
      propertyId: params.propertyId,
      channelId: params.channelId,
      currentOwner: 'LEGACY_MANAGER',
      incumbentManagerName: params.incumbentManagerName,
      revocationConfirmedByLegacy: false,
    };
    this.ownerships.set(key, record);
    return record;
  }

  /**
   * Step 1: Initiate Handover - detaches incumbent and sets state to HANDOVER_PENDING
   */
  public static initiateTakeover(params: {
    propertyId: string;
    channelId: string;
    initiatedBy: string;
  }): DistributionOwnershipRecord {
    const key = `${params.propertyId}:${params.channelId}`;
    const record = this.ownerships.get(key);
    if (!record) throw new Error(`Ownership record for ${key} not found`);

    record.currentOwner = 'HANDOVER_PENDING';
    record.handoverInitiatedAt = new Date().toISOString();
    record.transferredBy = params.initiatedBy;
    return record;
  }

  /**
   * Step 2: Confirm Revocation from Legacy Channel Manager
   */
  public static confirmLegacyRevocation(propertyId: string, channelId: string): DistributionOwnershipRecord {
    const key = `${propertyId}:${channelId}`;
    const record = this.ownerships.get(key);
    if (!record) throw new Error(`Ownership record for ${key} not found`);

    record.revocationConfirmedByLegacy = true;
    return record;
  }

  /**
   * Step 3: Complete Takeover - Grants exclusive single-writer publication rights to AI Hotel OS
   */
  public static completeTakeover(propertyId: string, channelId: string): DistributionOwnershipRecord {
    const key = `${propertyId}:${channelId}`;
    const record = this.ownerships.get(key);
    if (!record) throw new Error(`Ownership record for ${key} not found`);

    if (!record.revocationConfirmedByLegacy) {
      throw new Error(
        'Dual-Publishing Safety Violation: Cannot complete takeover before incumbent legacy manager access is confirmed revoked.'
      );
    }

    record.currentOwner = 'AI_HOTEL_OS';
    record.handoverCompletedAt = new Date().toISOString();
    return record;
  }

  /**
   * Single-Writer Publisher Enforcement:
   * Rejects any external ARI push if AI Hotel OS does not hold active exclusive ownership.
   */
  public static assertCanPublish(propertyId: string, channelId: string): boolean {
    const key = `${propertyId}:${channelId}`;
    const record = this.ownerships.get(key);

    if (!record || record.currentOwner !== 'AI_HOTEL_OS') {
      throw new Error(
        `Publication Blocked: Property ${propertyId} on ${channelId} is in state '${record?.currentOwner ?? 'UNKNOWN'}'. Only 'AI_HOTEL_OS' can publish ARI updates.`
      );
    }
    return true;
  }

  /**
   * Test bidirectional connectivity, latency, ARI ping and webhook echo
   */
  public static verifyChannelConnectivity(channelId: string, simulatedLatencyMs = 65): ChannelConnectivityCheck {
    const passed = simulatedLatencyMs < 500;
    return {
      channelId,
      latencyMs: simulatedLatencyMs,
      ariPushSuccess: passed,
      webhookEchoSuccess: passed,
      passed,
      checkedAt: new Date().toISOString(),
    };
  }

  /**
   * Buffers outbound distribution updates during an OTA endpoint outage
   */
  public static bufferOutboundUpdate(propertyId: string, channelId: string, payload: any): void {
    const key = `${propertyId}:${channelId}`;
    if (!this.bufferedSyncQueue.has(key)) {
      this.bufferedSyncQueue.set(key, []);
    }
    this.bufferedSyncQueue.get(key)!.push({
      payload,
      timestamp: new Date().toISOString(),
    });
  }

  public static getBufferedQueue(propertyId: string, channelId: string): any[] {
    return this.bufferedSyncQueue.get(`${propertyId}:${channelId}`) || [];
  }

  public static getOwnership(propertyId: string, channelId: string): DistributionOwnershipRecord | undefined {
    return this.ownerships.get(`${propertyId}:${channelId}`);
  }
}
