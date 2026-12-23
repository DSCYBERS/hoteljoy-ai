// AI HOTEL OS — PHASE 8
// Regional Governance, Data Residency, Leader Fencing & GDPR Transfer Controls

export interface DeploymentRegion {
  id: string; // e.g. "us-east-1", "eu-central-1", "ap-southeast-1"
  name: string;
  isEuSovereign: boolean;
  isActive: boolean;
}

export interface PropertyHomeRegionConfig {
  propertyId: string;
  organizationId: string;
  homeRegionId: string;
  operatingTimezone: string;
  accountingCurrency: string;
  writeFencingEpoch: number; // leader epoch
  isWriteAuthoritative: boolean;
}

export interface CrossBorderTransferRequest {
  id: string;
  sourceRegionId: string;
  destinationRegionId: string;
  legalBasis: 'EU_SCC' | 'ADEQUACY_DECISION' | 'EXPLICIT_CONSENT' | 'UNAUTHORIZED';
  dataSubjectCount: number;
  approved: boolean;
  auditRef: string;
}

export class RegionalGovernanceService {
  private static regions: Map<string, DeploymentRegion> = new Map();
  private static propertyConfigs: Map<string, PropertyHomeRegionConfig> = new Map();
  private static transferAudits: CrossBorderTransferRequest[] = [];

  public static reset(): void {
    this.regions.clear();
    this.propertyConfigs.clear();
    this.transferAudits = [];
    this.seedDefaultRegions();
  }

  private static seedDefaultRegions(): void {
    this.regions.set('us-east-1', { id: 'us-east-1', name: 'US East (N. Virginia)', isEuSovereign: false, isActive: true });
    this.regions.set('eu-central-1', { id: 'eu-central-1', name: 'EU Central (Frankfurt)', isEuSovereign: true, isActive: true });
    this.regions.set('ap-southeast-1', { id: 'ap-southeast-1', name: 'Asia Pacific (Singapore)', isEuSovereign: false, isActive: true });
  }

  /**
   * Pinhole home region for a hotel property
   */
  public static setPropertyHomeRegion(params: {
    propertyId: string;
    organizationId: string;
    homeRegionId: string;
    operatingTimezone?: string;
    accountingCurrency?: string;
  }): PropertyHomeRegionConfig {
    if (this.regions.size === 0) this.seedDefaultRegions();

    if (!this.regions.has(params.homeRegionId)) {
      throw new Error(`Invalid Region: Region '${params.homeRegionId}' is not an active deployment region.`);
    }

    const config: PropertyHomeRegionConfig = {
      propertyId: params.propertyId,
      organizationId: params.organizationId,
      homeRegionId: params.homeRegionId,
      operatingTimezone: params.operatingTimezone || 'UTC',
      accountingCurrency: params.accountingCurrency || 'USD',
      writeFencingEpoch: 1,
      isWriteAuthoritative: true,
    };

    this.propertyConfigs.set(params.propertyId, config);
    return config;
  }

  /**
   * Promotes secondary region to leader during failover with Monotonic Leader Fencing
   */
  public static failoverPrimaryRegion(propertyId: string, newRegionId: string): PropertyHomeRegionConfig {
    const config = this.propertyConfigs.get(propertyId);
    if (!config) throw new Error(`Property ${propertyId} regional config not found.`);

    if (!this.regions.has(newRegionId)) {
      throw new Error(`Invalid Region: Region '${newRegionId}' not found.`);
    }

    config.homeRegionId = newRegionId;
    config.writeFencingEpoch++; // Increment epoch to fence stale writes
    config.isWriteAuthoritative = true;
    return config;
  }

  /**
   * Checks write authority with fencing epoch verification
   */
  public static assertWriteAuthority(propertyId: string, requestEpoch: number): boolean {
    const config = this.propertyConfigs.get(propertyId);
    if (!config) return true;

    if (!config.isWriteAuthoritative || requestEpoch < config.writeFencingEpoch) {
      throw new Error(
        `LeaderFencingViolation: Stale write rejected for property '${propertyId}'. Current epoch: ${config.writeFencingEpoch}, request epoch: ${requestEpoch}.`
      );
    }
    return true;
  }

  /**
   * GDPR Cross-Border Data Transfer Gatekeeper
   */
  public static evaluateDataTransfer(params: {
    sourceRegionId: string;
    destinationRegionId: string;
    legalBasis: 'EU_SCC' | 'ADEQUACY_DECISION' | 'EXPLICIT_CONSENT' | 'UNAUTHORIZED';
    dataSubjectCount: number;
  }): CrossBorderTransferRequest {
    if (this.regions.size === 0) this.seedDefaultRegions();

    const src = this.regions.get(params.sourceRegionId);
    const dst = this.regions.get(params.destinationRegionId);

    if (!src || !dst) throw new Error('Invalid region in transfer request.');

    let approved = true;
    // If source is EU sovereign and target is non-EU sovereign, require valid transfer basis
    if (src.isEuSovereign && !dst.isEuSovereign) {
      if (params.legalBasis === 'UNAUTHORIZED') {
        approved = false;
      }
    }

    const req: CrossBorderTransferRequest = {
      id: `xfer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sourceRegionId: params.sourceRegionId,
      destinationRegionId: params.destinationRegionId,
      legalBasis: params.legalBasis,
      dataSubjectCount: params.dataSubjectCount,
      approved,
      auditRef: `audit_xfer_${Date.now()}`,
    };

    this.transferAudits.push(req);
    return req;
  }

  /**
   * Calculates local business date based on hotel operational timezone
   */
  public static calculateBusinessDate(propertyId: string, dateInput?: Date): string {
    const config = this.propertyConfigs.get(propertyId);
    const tz = config?.operatingTimezone || 'UTC';
    const now = dateInput || new Date();

    try {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      return formatter.format(now);
    } catch {
      return now.toISOString().slice(0, 10);
    }
  }

  public static getPropertyConfig(propertyId: string): PropertyHomeRegionConfig | undefined {
    return this.propertyConfigs.get(propertyId);
  }

  public static listRegions(): DeploymentRegion[] {
    if (this.regions.size === 0) this.seedDefaultRegions();
    return Array.from(this.regions.values());
  }
}
