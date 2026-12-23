/**
 * Phase 16 V2: Fleet Digital Operations Twin
 * Derived operational twin tracking 9 operational dimensions, incident overrides, and cross-tenant query containment.
 */

export type OperationalDimension =
  | 'INFRASTRUCTURE_HEALTH'
  | 'BOOKING_INTEGRITY'
  | 'OTA_CONNECTIVITY'
  | 'FINANCIAL_INTEGRITY'
  | 'GUEST_ACCESS_HEALTH'
  | 'WORKFORCE_SERVICE_HEALTH'
  | 'SECURITY_HEALTH'
  | 'RECOVERY_READINESS'
  | 'SUPPORT_READINESS';

export type DimensionStatus = 'HEALTHY' | 'WARNING' | 'DEGRADED' | 'CRITICAL' | 'UNKNOWN';

export interface FleetDigitalTwinRecord {
  propertyId: string;
  organizationId: string;
  region: string;
  deployedVersion: string;
  dimensions: Record<OperationalDimension, {
    status: DimensionStatus;
    score: number;
    lastObservation?: string;
    detail?: string;
  }>;
  activeP1IncidentCount: number;
  overallStatus: DimensionStatus;
  overallScore: number;
  isStale: boolean;
  projectionVersion: number;
  updatedAt: string;
}

class FleetDigitalTwinEngine {
  private twins = new Map<string, FleetDigitalTwinRecord>(); // propertyId -> twin

  public getOrCreateTwin(params: {
    propertyId: string;
    organizationId: string;
    region?: string;
    deployedVersion?: string;
  }): FleetDigitalTwinRecord {
    let twin = this.twins.get(params.propertyId);
    if (!twin) {
      const defaultDims: any = {};
      const dimList: OperationalDimension[] = [
        'INFRASTRUCTURE_HEALTH', 'BOOKING_INTEGRITY', 'OTA_CONNECTIVITY',
        'FINANCIAL_INTEGRITY', 'GUEST_ACCESS_HEALTH', 'WORKFORCE_SERVICE_HEALTH',
        'SECURITY_HEALTH', 'RECOVERY_READINESS', 'SUPPORT_READINESS',
      ];
      for (const d of dimList) {
        defaultDims[d] = { status: 'UNKNOWN', score: 0 };
      }

      twin = {
        propertyId: params.propertyId,
        organizationId: params.organizationId,
        region: params.region ?? 'US_EAST',
        deployedVersion: params.deployedVersion ?? 'v2.4.0',
        dimensions: defaultDims,
        activeP1IncidentCount: 0,
        overallStatus: 'UNKNOWN',
        overallScore: 0,
        isStale: false,
        projectionVersion: 1,
        updatedAt: new Date().toISOString(),
      };
      this.twins.set(params.propertyId, twin);
    }
    return twin;
  }

  public updateDimension(params: {
    propertyId: string;
    organizationId: string;
    dimension: OperationalDimension;
    status: DimensionStatus;
    score: number;
    detail?: string;
  }): FleetDigitalTwinRecord {
    const twin = this.getOrCreateTwin(params);
    twin.dimensions[params.dimension] = {
      status: params.status,
      score: params.score,
      lastObservation: new Date().toISOString(),
      detail: params.detail,
    };
    twin.updatedAt = new Date().toISOString();
    this.recomputeOverallStatus(twin);
    return twin;
  }

  public setP1IncidentCount(propertyId: string, count: number): FleetDigitalTwinRecord {
    let twin = this.twins.get(propertyId);
    if (!twin) {
      twin = this.getOrCreateTwin({ propertyId, organizationId: 'org_unknown' });
    }
    twin.activeP1IncidentCount = count;
    twin.updatedAt = new Date().toISOString();
    this.recomputeOverallStatus(twin);
    return twin;
  }

  public markStale(propertyId: string): void {
    const twin = this.twins.get(propertyId);
    if (twin) {
      twin.isStale = true;
      twin.overallStatus = 'UNKNOWN';
    }
  }

  private recomputeOverallStatus(twin: FleetDigitalTwinRecord): void {
    const dims = Object.values(twin.dimensions);
    const hasCritical = dims.some((d) => d.status === 'CRITICAL');
    const hasDegraded = dims.some((d) => d.status === 'DEGRADED');
    const hasWarning = dims.some((d) => d.status === 'WARNING');
    const allUnknown = dims.every((d) => d.status === 'UNKNOWN');

    // Rule: Incident override or booking/finance failure overrides infrastructure health
    if (twin.activeP1IncidentCount > 0) {
      twin.overallStatus = 'CRITICAL';
      twin.overallScore = Math.min(twin.overallScore, 45);
      return;
    }

    if (twin.dimensions.BOOKING_INTEGRITY.status === 'CRITICAL' || twin.dimensions.FINANCIAL_INTEGRITY.status === 'CRITICAL') {
      twin.overallStatus = 'CRITICAL';
      twin.overallScore = Math.min(twin.overallScore, 40);
      return;
    }

    if (hasCritical) {
      twin.overallStatus = 'CRITICAL';
    } else if (hasDegraded) {
      twin.overallStatus = 'DEGRADED';
    } else if (hasWarning) {
      twin.overallStatus = 'WARNING';
    } else if (allUnknown) {
      twin.overallStatus = 'UNKNOWN';
    } else {
      twin.overallStatus = 'HEALTHY';
    }

    const scoredDims = dims.filter((d) => d.status !== 'UNKNOWN');
    if (scoredDims.length > 0) {
      twin.overallScore = Math.round(scoredDims.reduce((acc, d) => acc + d.score, 0) / scoredDims.length);
    }
  }

  public queryTwinWithAuth(params: {
    propertyId: string;
    callerOrgId: string;
    callerRegion?: string;
  }): FleetDigitalTwinRecord {
    const twin = this.twins.get(params.propertyId);
    if (!twin) {
      throw new Error(`Property twin ${params.propertyId} not found`);
    }

    // Security check: Cross-tenant query denied
    if (twin.organizationId !== params.callerOrgId) {
      throw new Error(
        `Cross-Tenant Access Denied: Tenant ${params.callerOrgId} cannot access property twin for ${params.propertyId}`
      );
    }

    // Security check: Cross-region data query containment
    if (params.callerRegion && twin.region !== params.callerRegion) {
      throw new Error(
        `Regional Privacy Boundary Denied: Caller in ${params.callerRegion} cannot access data plane for property in ${twin.region}`
      );
    }

    return twin;
  }

  public reset(): void {
    this.twins.clear();
  }
}

export const fleetDigitalTwinEngine = new FleetDigitalTwinEngine();
