/**
 * Phase 15: OTA Provider Certification Tracker & ARI Distribution Assurance
 * Tracks external partner certification stages, ARI queue health,
 * dead letter queues, and dual-publishing prevention fencing.
 */

export type ProviderCategory = 'OTA_CHANNEL' | 'PAYMENT_GATEWAY' | 'HARDWARE_LOCK' | 'BUILDING_IOT' | 'FISCAL_INVOICING';
export type CertificationStage = 'ADAPTER_IMPLEMENTED' | 'SANDBOX_AVAILABLE' | 'CERTIFICATION_IN_PROGRESS' | 'PROVIDER_APPROVED';
export type PingStatus = 'HEALTHY' | 'DEGRADED' | 'UNREACHABLE';

export interface ProviderCertificationStatus {
  providerKey: string;
  providerName: string;
  category: ProviderCategory;
  certificationStage: CertificationStage;
  officialPartnerId?: string;
  dualPublishingProtected: boolean;
  lastPingStatus: PingStatus;
  lastPingAt: string;
  certifiedBy?: string;
  certifiedAt?: string;
  isProductionApproved: boolean; // Computed: ONLY true if stage == PROVIDER_APPROVED
}

export interface AriQueueMetric {
  channelKey: string;
  propertyId: string;
  pendingDeltas: number;
  processedDeltas: number;
  failedRetries: number;
  dlqCount: number;
  lastSyncAt: string;
}

export interface DualPublishingProbeResult {
  propertyId: string;
  channelKey: string;
  activePublishersFound: string[];
  isDualPublishingDetected: boolean;
  fencingActionTaken: 'ALLOW_TRANSMISSION' | 'QUARANTINE_CHANNEL_PUSH' | 'ALERT_REVENUE_MANAGER';
  probeTimestamp: string;
}

export class OtaCertificationTrackerService {
  private providers: Map<string, ProviderCertificationStatus> = new Map();
  private ariQueues: Map<string, AriQueueMetric> = new Map(); // key: channelKey:propertyId
  private foreignPublishers: Map<string, string[]> = new Map(); // key: propertyId:channelKey -> list of foreign publishers

  constructor() {
    this.seedDefaultProviders();
  }

  private seedDefaultProviders() {
    const defaultProviders: Omit<ProviderCertificationStatus, 'isProductionApproved'>[] = [
      {
        providerKey: 'booking_com',
        providerName: 'Booking.com Connectivity',
        category: 'OTA_CHANNEL',
        certificationStage: 'SANDBOX_AVAILABLE',
        officialPartnerId: 'PARTNER-BK-9921',
        dualPublishingProtected: true,
        lastPingStatus: 'HEALTHY',
        lastPingAt: new Date().toISOString(),
      },
      {
        providerKey: 'expedia_eps',
        providerName: 'Expedia Partner Solutions Rapid API',
        category: 'OTA_CHANNEL',
        certificationStage: 'SANDBOX_AVAILABLE',
        officialPartnerId: 'EXP-SANDBOX-401',
        dualPublishingProtected: true,
        lastPingStatus: 'HEALTHY',
        lastPingAt: new Date().toISOString(),
      },
      {
        providerKey: 'agoda_ycs',
        providerName: 'Agoda Supply XML API',
        category: 'OTA_CHANNEL',
        certificationStage: 'SANDBOX_AVAILABLE',
        dualPublishingProtected: true,
        lastPingStatus: 'HEALTHY',
        lastPingAt: new Date().toISOString(),
      },
      {
        providerKey: 'makemytrip_ingot',
        providerName: 'MakeMyTrip Ingot API',
        category: 'OTA_CHANNEL',
        certificationStage: 'ADAPTER_IMPLEMENTED',
        dualPublishingProtected: true,
        lastPingStatus: 'HEALTHY',
        lastPingAt: new Date().toISOString(),
      },
      {
        providerKey: 'stripe_connect',
        providerName: 'Stripe Payments',
        category: 'PAYMENT_GATEWAY',
        certificationStage: 'PROVIDER_APPROVED',
        officialPartnerId: 'acct_hoteljoy_prod_101',
        dualPublishingProtected: true,
        lastPingStatus: 'HEALTHY',
        lastPingAt: new Date().toISOString(),
        certifiedBy: 'Stripe Merchant Compliance',
        certifiedAt: new Date().toISOString(),
      },
      {
        providerKey: 'salto_locks',
        providerName: 'Salto Space Digital Locks',
        category: 'HARDWARE_LOCK',
        certificationStage: 'SANDBOX_AVAILABLE',
        dualPublishingProtected: true,
        lastPingStatus: 'HEALTHY',
        lastPingAt: new Date().toISOString(),
      },
    ];

    defaultProviders.forEach((p) => {
      this.providers.set(p.providerKey, {
        ...p,
        isProductionApproved: p.certificationStage === 'PROVIDER_APPROVED',
      });
    });
  }

  public getProviders(): ProviderCertificationStatus[] {
    return Array.from(this.providers.values());
  }

  public getProvider(providerKey: string): ProviderCertificationStatus | undefined {
    return this.providers.get(providerKey);
  }

  public updateProviderStage(
    providerKey: string,
    stage: CertificationStage,
    certifiedBy?: string
  ): ProviderCertificationStatus {
    const existing = this.providers.get(providerKey);
    if (!existing) {
      throw new Error(`Provider ${providerKey} not found in registry`);
    }

    const updated: ProviderCertificationStatus = {
      ...existing,
      certificationStage: stage,
      isProductionApproved: stage === 'PROVIDER_APPROVED',
      certifiedBy: stage === 'PROVIDER_APPROVED' ? certifiedBy || 'Partner Technical Review' : undefined,
      certifiedAt: stage === 'PROVIDER_APPROVED' ? new Date().toISOString() : undefined,
      lastPingAt: new Date().toISOString(),
    };

    this.providers.set(providerKey, updated);
    return updated;
  }

  public registerAriUpdate(
    channelKey: string,
    propertyId: string,
    options: { isSuccess: boolean; isDlq?: boolean }
  ): AriQueueMetric {
    const key = `${channelKey}:${propertyId}`;
    const existing = this.ariQueues.get(key) || {
      channelKey,
      propertyId,
      pendingDeltas: 0,
      processedDeltas: 0,
      failedRetries: 0,
      dlqCount: 0,
      lastSyncAt: new Date().toISOString(),
    };

    if (options.isSuccess) {
      existing.processedDeltas += 1;
    } else {
      existing.failedRetries += 1;
      if (options.isDlq) {
        existing.dlqCount += 1;
      }
    }
    existing.lastSyncAt = new Date().toISOString();
    this.ariQueues.set(key, existing);
    return existing;
  }

  public getAriMetrics(channelKey?: string, propertyId?: string): AriQueueMetric[] {
    const list = Array.from(this.ariQueues.values());
    return list.filter((m) => {
      if (channelKey && m.channelKey !== channelKey) return false;
      if (propertyId && m.propertyId !== propertyId) return false;
      return true;
    });
  }

  public setForeignPublishers(propertyId: string, channelKey: string, foreignList: string[]): void {
    this.foreignPublishers.set(`${propertyId}:${channelKey}`, foreignList);
  }

  public probeDualPublishing(propertyId: string, channelKey: string): DualPublishingProbeResult {
    const foreign = this.foreignPublishers.get(`${propertyId}:${channelKey}`) || [];
    const isDualPublishing = foreign.length > 0;

    return {
      propertyId,
      channelKey,
      activePublishersFound: ['HotelJoy-Channel-Manager', ...foreign],
      isDualPublishingDetected: isDualPublishing,
      fencingActionTaken: isDualPublishing ? 'QUARANTINE_CHANNEL_PUSH' : 'ALLOW_TRANSMISSION',
      probeTimestamp: new Date().toISOString(),
    };
  }

  public reset(): void {
    this.providers.clear();
    this.ariQueues.clear();
    this.foreignPublishers.clear();
    this.seedDefaultProviders();
  }
}

export const otaCertificationTracker = new OtaCertificationTrackerService();
