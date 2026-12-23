/**
 * Phase 16 V2: OTA Connectivity Fleet Operations & Controlled Runbooks
 * Supervises channel authorization, dual-publisher fencing, backlogs, and prohibits AI price changes.
 */

export interface OTAChannelState {
  propertyId: string;
  channelKey: string;
  authorizationStatus: 'AUTHORIZED' | 'EXPIRED' | 'PENDING_APPROVAL' | 'REVOKED';
  ariQueueLagSec: number;
  inboxLagCount: number;
  activePublisherLease: string;
  isRateLimited: boolean;
  lastConfirmedAck?: string;
  updatedAt: string;
}

class OTAFleetOperationsEngine {
  private channels = new Map<string, OTAChannelState>(); // key = propertyId:channelKey

  private getKey(propertyId: string, channelKey: string): string {
    return `${propertyId}:${channelKey.toUpperCase()}`;
  }

  public registerChannel(params: {
    propertyId: string;
    channelKey: string;
    authorizationStatus?: 'AUTHORIZED' | 'EXPIRED' | 'PENDING_APPROVAL' | 'REVOKED';
    activePublisherLease?: string;
  }): OTAChannelState {
    const key = this.getKey(params.propertyId, params.channelKey);
    const nowIso = new Date().toISOString();

    const state: OTAChannelState = {
      propertyId: params.propertyId,
      channelKey: params.channelKey.toUpperCase(),
      authorizationStatus: params.authorizationStatus ?? 'AUTHORIZED',
      ariQueueLagSec: 0,
      inboxLagCount: 0,
      activePublisherLease: params.activePublisherLease ?? `lease_${params.propertyId}_primary`,
      isRateLimited: false,
      lastConfirmedAck: nowIso,
      updatedAt: nowIso,
    };

    this.channels.set(key, state);
    return state;
  }

  public recordARIBacklog(propertyId: string, channelKey: string, lagSec: number): OTAChannelState {
    const key = this.getKey(propertyId, channelKey);
    let ch = this.channels.get(key);
    if (!ch) {
      ch = this.registerChannel({ propertyId, channelKey });
    }
    ch.ariQueueLagSec = lagSec;
    ch.updatedAt = new Date().toISOString();
    return ch;
  }

  public recordInboxBacklog(propertyId: string, channelKey: string, count: number): OTAChannelState {
    const key = this.getKey(propertyId, channelKey);
    let ch = this.channels.get(key);
    if (!ch) {
      ch = this.registerChannel({ propertyId, channelKey });
    }
    ch.inboxLagCount = count;
    ch.updatedAt = new Date().toISOString();
    return ch;
  }

  public verifyPublisherAuthority(propertyId: string, channelKey: string, leaseToken: string): boolean {
    const key = this.getKey(propertyId, channelKey);
    const ch = this.channels.get(key);
    if (!ch) return false;
    return ch.activePublisherLease === leaseToken;
  }

  public proposePriceModification(params: {
    propertyId: string;
    channelKey: string;
    proposedBy: string;
    newRate: number;
  }): void {
    if (params.proposedBy.toUpperCase().includes('AI') || params.proposedBy.toUpperCase().includes('BOT')) {
      throw new Error(
        `Safety Violation: Autonomous AI price or rate modification is strictly prohibited on live OTA channels!`
      );
    }
  }

  public getChannel(propertyId: string, channelKey: string): OTAChannelState | null {
    return this.channels.get(this.getKey(propertyId, channelKey)) || null;
  }

  public reset(): void {
    this.channels.clear();
  }
}

export const otaFleetOperationsEngine = new OTAFleetOperationsEngine();
