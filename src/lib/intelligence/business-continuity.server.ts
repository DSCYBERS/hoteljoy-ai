/**
 * Phase 14: Business Continuity & Operational Resilience
 * Critical hospitality system dependency mapping, health observations, and recovery drill records.
 */

export interface SystemServiceDependency {
  serviceId: string;
  name: string;
  tier: 'TIER_0_MISSION_CRITICAL' | 'TIER_1_BUSINESS_CRITICAL' | 'TIER_2_OPERATIONAL';
  targetRtoMinutes: number; // Recovery Time Objective
  targetRpoMinutes: number; // Recovery Point Objective
  currentHealth: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  lastHealthPingIso: string;
}

export interface DisasterRecoveryDrill {
  id: string;
  serviceId: string;
  drillDate: string;
  scenarioDescription: string;
  achievedRtoMinutes: number;
  achievedRpoMinutes: number;
  passed: boolean;
  auditorId: string;
  notes?: string;
}

export class BusinessContinuityService {
  private services: Map<string, SystemServiceDependency> = new Map();
  private drills: Map<string, DisasterRecoveryDrill[]> = new Map(); // key: serviceId

  constructor() {
    this.seedDefaultServices();
  }

  public reset(): void {
    this.services.clear();
    this.drills.clear();
    this.seedDefaultServices();
  }

  private seedDefaultServices(): void {
    const defaults: SystemServiceDependency[] = [
      {
        serviceId: 'srv-pms-core',
        name: 'PMS Core & Reservations Database',
        tier: 'TIER_0_MISSION_CRITICAL',
        targetRtoMinutes: 15,
        targetRpoMinutes: 0,
        currentHealth: 'HEALTHY',
        lastHealthPingIso: new Date().toISOString(),
      },
      {
        serviceId: 'srv-pos-fnb',
        name: 'POS & Dining Transaction Engine',
        tier: 'TIER_1_BUSINESS_CRITICAL',
        targetRtoMinutes: 30,
        targetRpoMinutes: 5,
        currentHealth: 'HEALTHY',
        lastHealthPingIso: new Date().toISOString(),
      },
      {
        serviceId: 'srv-finance-gl',
        name: 'General Ledger & Financial Accounting',
        tier: 'TIER_1_BUSINESS_CRITICAL',
        targetRtoMinutes: 60,
        targetRpoMinutes: 15,
        currentHealth: 'HEALTHY',
        lastHealthPingIso: new Date().toISOString(),
      },
      {
        serviceId: 'srv-ota-channel-hub',
        name: 'OTA Distribution & CRS Hub',
        tier: 'TIER_1_BUSINESS_CRITICAL',
        targetRtoMinutes: 45,
        targetRpoMinutes: 5,
        currentHealth: 'HEALTHY',
        lastHealthPingIso: new Date().toISOString(),
      },
    ];

    for (const s of defaults) {
      this.services.set(s.serviceId, s);
    }
  }

  public registerService(service: SystemServiceDependency): SystemServiceDependency {
    this.services.set(service.serviceId, { ...service });
    return service;
  }

  public updateServiceHealth(
    serviceId: string,
    health: 'HEALTHY' | 'DEGRADED' | 'DOWN'
  ): SystemServiceDependency {
    const service = this.services.get(serviceId);
    if (!service) {
      throw new Error(`Service ${serviceId} not found`);
    }

    service.currentHealth = health;
    service.lastHealthPingIso = new Date().toISOString();
    return service;
  }

  public recordDrill(drill: DisasterRecoveryDrill): DisasterRecoveryDrill {
    const service = this.services.get(drill.serviceId);
    if (!service) {
      throw new Error(`Service ${drill.serviceId} not found for DR drill`);
    }

    // Drill passes if achieved RTO <= target RTO and achieved RPO <= target RPO
    const passed =
      drill.achievedRtoMinutes <= service.targetRtoMinutes &&
      drill.achievedRpoMinutes <= service.targetRpoMinutes;

    const record: DisasterRecoveryDrill = {
      ...drill,
      passed,
    };

    const list = this.drills.get(drill.serviceId) || [];
    list.push(record);
    this.drills.set(drill.serviceId, list);

    return record;
  }

  public getContinuityStatus(): {
    totalServices: number;
    healthyCount: number;
    degradedCount: number;
    downCount: number;
    overallResilienceScore: number;
  } {
    const all = Array.from(this.services.values());
    const total = all.length;
    const healthy = all.filter((s) => s.currentHealth === 'HEALTHY').length;
    const degraded = all.filter((s) => s.currentHealth === 'DEGRADED').length;
    const down = all.filter((s) => s.currentHealth === 'DOWN').length;

    const score = total > 0 ? Number((((healthy + degraded * 0.5) / total) * 100).toFixed(1)) : 100;

    return {
      totalServices: total,
      healthyCount: healthy,
      degradedCount: degraded,
      downCount: down,
      overallResilienceScore: score,
    };
  }

  public listServices(): SystemServiceDependency[] {
    return Array.from(this.services.values());
  }

  public getDrills(serviceId: string): DisasterRecoveryDrill[] {
    return this.drills.get(serviceId) || [];
  }
}

export const businessContinuityService = new BusinessContinuityService();
