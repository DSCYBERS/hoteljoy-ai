/**
 * Distribution Incident Center for Revenue Command Center V2
 * Tracks OTA synchronization failures, rate disparities, circuit breakers, and channel quarantines.
 */

export type IncidentSeverity = 'WARNING' | 'ERROR' | 'CRITICAL';
export type IncidentResolutionStatus = 'OPEN' | 'IN_RETRY' | 'RESOLVED' | 'QUARANTINED';

export interface DistributionIncident {
  id: string;
  propertyId: string;
  channelSlug: string;
  channelName: string;
  roomTypeId: string;
  ratePlanId?: string;
  targetDate: string;
  pmsRateCents: number;
  otaRateCents?: number;
  disparityCents?: number;
  severity: IncidentSeverity;
  status: IncidentResolutionStatus;
  retryCount: number;
  maxRetries: number;
  lastErrorCode?: string;
  lastErrorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export class DistributionIncidentCenter {
  private static incidents: Map<string, DistributionIncident> = new Map();
  private static quarantinedChannels: Set<string> = new Set(); // propertyId:channelSlug

  /**
   * Records or updates a distribution incident.
   */
  static recordIncident(params: {
    propertyId: string;
    channelSlug: string;
    channelName: string;
    roomTypeId: string;
    targetDate: string;
    pmsRateCents: number;
    otaRateCents?: number;
    errorCode?: string;
    errorMessage?: string;
  }): DistributionIncident {
    const id = `inc_${params.propertyId}_${params.channelSlug}_${params.roomTypeId}_${params.targetDate}`;
    const existing = this.incidents.get(id);

    const disparityCents = params.otaRateCents !== undefined
      ? Math.abs(params.pmsRateCents - params.otaRateCents)
      : undefined;

    let severity: IncidentSeverity = 'WARNING';
    if (params.errorCode && (params.errorCode.startsWith('5') || params.errorCode === 'AUTH_FAILED')) {
      severity = 'CRITICAL';
    } else if (disparityCents && disparityCents > 2000) {
      severity = 'ERROR';
    }

    const retryCount = existing ? existing.retryCount + 1 : 1;
    const isQuarantined = this.quarantinedChannels.has(`${params.propertyId}:${params.channelSlug}`);
    let status: IncidentResolutionStatus = isQuarantined ? 'QUARANTINED' : (existing ? existing.status : 'OPEN');

    // Auto-quarantine if consecutive retries exceed 3
    if (retryCount >= 3 && status !== 'RESOLVED') {
      status = 'QUARANTINED';
      this.quarantinedChannels.add(`${params.propertyId}:${params.channelSlug}`);
    }

    const incident: DistributionIncident = {
      id,
      propertyId: params.propertyId,
      channelSlug: params.channelSlug,
      channelName: params.channelName,
      roomTypeId: params.roomTypeId,
      targetDate: params.targetDate,
      pmsRateCents: params.pmsRateCents,
      otaRateCents: params.otaRateCents,
      disparityCents,
      severity,
      status,
      retryCount,
      maxRetries: 5,
      lastErrorCode: params.errorCode || existing?.lastErrorCode,
      lastErrorMessage: params.errorMessage || existing?.lastErrorMessage,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.incidents.set(id, incident);
    return incident;
  }

  /**
   * Retrieves active incidents for a property.
   */
  static getIncidents(propertyId: string): DistributionIncident[] {
    return Array.from(this.incidents.values()).filter((i) => i.propertyId === propertyId);
  }

  /**
   * Retries an incident synchronization job.
   */
  static retryIncident(incidentId: string): { success: boolean; incident?: DistributionIncident; message: string } {
    const incident = this.incidents.get(incidentId);
    if (!incident) {
      return { success: false, message: 'Incident not found' };
    }

    if (incident.status === 'QUARANTINED' || this.isChannelQuarantined(incident.propertyId, incident.channelSlug)) {
      return {
        success: false,
        incident,
        message: 'Channel is currently quarantined. Unquarantine the channel before initiating sync retries.',
      };
    }

    incident.status = 'IN_RETRY';
    incident.retryCount += 1;
    incident.updatedAt = new Date().toISOString();
    this.incidents.set(incidentId, incident);

    return {
      success: true,
      incident,
      message: `Sync retry initiated for ${incident.channelName} (${incident.targetDate})`,
    };
  }

  /**
   * Manually quarantines a channel for a property to prevent publishing incorrect rates.
   */
  static quarantineChannel(propertyId: string, channelSlug: string): boolean {
    this.quarantinedChannels.add(`${propertyId}:${channelSlug}`);
    for (const incident of this.incidents.values()) {
      if (incident.propertyId === propertyId && incident.channelSlug === channelSlug) {
        incident.status = 'QUARANTINED';
        incident.updatedAt = new Date().toISOString();
      }
    }
    return true;
  }

  /**
   * Unquarantines a channel after issue resolution.
   */
  static unquarantineChannel(propertyId: string, channelSlug: string): boolean {
    this.quarantinedChannels.delete(`${propertyId}:${channelSlug}`);
    for (const incident of this.incidents.values()) {
      if (incident.propertyId === propertyId && incident.channelSlug === channelSlug && incident.status === 'QUARANTINED') {
        incident.status = 'OPEN';
        incident.updatedAt = new Date().toISOString();
      }
    }
    return true;
  }

  /**
   * Checks if a channel is quarantined.
   */
  static isChannelQuarantined(propertyId: string, channelSlug: string): boolean {
    return this.quarantinedChannels.has(`${propertyId}:${channelSlug}`);
  }

  /**
   * Clears mock/in-memory records for test resetting.
   */
  static reset(): void {
    this.incidents.clear();
    this.quarantinedChannels.clear();
  }
}
