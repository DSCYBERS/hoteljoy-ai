import crypto from 'node:crypto';

export type TwinHealthStatus = 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'DEGRADED' | 'UNKNOWN';
export type TwinTrustStatus = 'VERIFIED' | 'ESTIMATED' | 'DEGRADED' | 'UNKNOWN';

export interface PropertyTwinProjection {
  propertyId: string;
  networkId: string;
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  outOfOrderRooms: number;
  cleanRooms: number;
  dirtyRooms: number;
  openWorkOrders: number;
  housekeepingBacklogHours: number;
  onDutyStaffCount: number;
  energyKwhToday: number;
  healthStatus: TwinHealthStatus;
  trustStatus: TwinTrustStatus;
  observedAt: string;
  freshnessSeconds: number;
  sourceVersion: number;
}

export interface NetworkIncident {
  id: string;
  networkId: string;
  propertyId: string;
  incidentType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  affectedRoomCount: number;
  status: 'OPEN' | 'COORDINATING' | 'CONTAINED' | 'RESOLVED';
  summary: string;
  startedAt: string;
  externalProviderRef?: string;
}

export class NetworkDigitalTwinService {
  private projections = new Map<string, PropertyTwinProjection>(); // key: propertyId
  private incidents = new Map<string, NetworkIncident>(); // key: id
  private processedEvents = new Set<string>(); // eventId idempotency

  public projectPropertyState(
    eventId: string,
    state: Omit<PropertyTwinProjection, 'healthStatus' | 'freshnessSeconds' | 'trustStatus'> & {
      healthStatus?: TwinHealthStatus;
      trustStatus?: TwinTrustStatus;
    }
  ): PropertyTwinProjection {
    if (this.processedEvents.has(eventId)) {
      // Idempotent duplicate event
      const existing = this.projections.get(state.propertyId);
      if (existing) return existing;
    }
    this.processedEvents.add(eventId);

    const now = new Date();
    const obsTime = new Date(state.observedAt);
    const freshnessSeconds = Math.max(0, Math.floor((now.getTime() - obsTime.getTime()) / 1000));

    let health: TwinHealthStatus = state.healthStatus || 'HEALTHY';
    let trust: TwinTrustStatus = state.trustStatus || 'VERIFIED';

    if (freshnessSeconds > 86400) {
      // Over 24 hours stale
      trust = 'DEGRADED';
      health = 'DEGRADED';
    }

    if (state.outOfOrderRooms > state.totalRooms * 0.2) {
      health = 'CRITICAL';
    } else if (state.outOfOrderRooms > 0 || state.dirtyRooms > state.totalRooms * 0.4) {
      health = 'WARNING';
    }

    const projection: PropertyTwinProjection = {
      ...state,
      healthStatus: health,
      trustStatus: trust,
      freshnessSeconds,
    };

    this.projections.set(state.propertyId, projection);
    return projection;
  }

  public getPropertyState(propertyId: string): PropertyTwinProjection {
    const p = this.projections.get(propertyId);
    if (!p) {
      return {
        propertyId,
        networkId: 'UNKNOWN',
        totalRooms: 0,
        availableRooms: 0,
        occupiedRooms: 0,
        outOfOrderRooms: 0,
        cleanRooms: 0,
        dirtyRooms: 0,
        openWorkOrders: 0,
        housekeepingBacklogHours: 0,
        onDutyStaffCount: 0,
        energyKwhToday: 0,
        healthStatus: 'UNKNOWN',
        trustStatus: 'UNKNOWN',
        observedAt: new Date(0).toISOString(),
        freshnessSeconds: 999999,
        sourceVersion: 0,
      };
    }
    return p;
  }

  public registerIncident(
    incident: Omit<NetworkIncident, 'id' | 'startedAt' | 'status'> & { status?: NetworkIncident['status'] }
  ): NetworkIncident {
    const full: NetworkIncident = {
      ...incident,
      id: `inc_${crypto.randomUUID()}`,
      status: incident.status || 'OPEN',
      startedAt: new Date().toISOString(),
    };
    this.incidents.set(full.id, full);

    // Update property twin health
    const p = this.projections.get(incident.propertyId);
    if (p) {
      p.healthStatus = incident.severity === 'CRITICAL' || incident.severity === 'HIGH' ? 'CRITICAL' : 'WARNING';
      p.outOfOrderRooms = Math.max(p.outOfOrderRooms, incident.affectedRoomCount);
      p.availableRooms = Math.max(0, p.totalRooms - p.occupiedRooms - p.outOfOrderRooms);
      this.projections.set(incident.propertyId, p);
    }

    return full;
  }

  public getIncident(id: string): NetworkIncident | undefined {
    return this.incidents.get(id);
  }

  public listActiveIncidents(networkId: string): NetworkIncident[] {
    return Array.from(this.incidents.values()).filter(
      (inc) => inc.networkId === networkId && inc.status !== 'RESOLVED'
    );
  }

  public correlateSharedIncidents(networkId: string): Array<{
    correlationType: string;
    affectedProperties: string[];
    incidents: NetworkIncident[];
  }> {
    const active = this.listActiveIncidents(networkId);
    const byProvider = new Map<string, NetworkIncident[]>();

    for (const inc of active) {
      if (inc.externalProviderRef) {
        const list = byProvider.get(inc.externalProviderRef) || [];
        list.push(inc);
        byProvider.set(inc.externalProviderRef, list);
      }
    }

    const correlations: Array<{
      correlationType: string;
      affectedProperties: string[];
      incidents: NetworkIncident[];
    }> = [];

    for (const [provider, incs] of byProvider.entries()) {
      if (incs.length > 1) {
        correlations.push({
          correlationType: `SHARED_PROVIDER_OUTAGE:${provider}`,
          affectedProperties: incs.map((i) => i.propertyId),
          incidents: incs,
        });
      }
    }

    return correlations;
  }

  public clearAll(): void {
    this.projections.clear();
    this.incidents.clear();
    this.processedEvents.clear();
  }
}

export const networkDigitalTwin = new NetworkDigitalTwinService();
