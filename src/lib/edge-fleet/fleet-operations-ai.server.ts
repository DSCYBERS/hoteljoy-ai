/**
 * Phase 10 — Fleet Operations AI & Multi-Property Benchmarking
 * Central headquarters analytics comparing energy intensity, operational efficiency, and equipment health across hotels.
 * Enforces strict multi-tenant boundary isolation and privacy-preserving recommendations.
 */

export interface FleetPropertySummary {
  propertyId: string;
  propertyName: string;
  tenantId: string;
  roomCount: number;
  occupancyPct: number;
  kwhPerOrn: number;
  waterLitersPerOrn: number;
  carbonKgPerOrn: number;
  equipmentHealthScorePct: number;
  activeGatewayStatus: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  nightSetbackPolicyCelsius: number;
}

export interface FleetRecommendation {
  recommendationId: string;
  targetPropertyId: string;
  benchmarkPropertyId: string;
  category: 'ENERGY_SETBACK' | 'EQUIPMENT_MAINTENANCE' | 'WATER_CONSERVATION';
  title: string;
  description: string;
  projectedAnnualSavingsUsd: number;
  projectedCarbonSavingsKg: number;
  privacyGuarantee: 'ANONYMIZED_AGGREGATE_ONLY — NO GUEST PII';
}

class FleetOperationsAIStore {
  private fleetProperties = new Map<string, FleetPropertySummary>();

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.fleetProperties.clear();
    this.seedDefaults();
  }

  private seedDefaults(): void {
    // Grand Horizon Organization (Tenant: tenant_grand_horizon)
    this.fleetProperties.set('prop_grand_horizon', {
      propertyId: 'prop_grand_horizon',
      propertyName: 'Grand Horizon Resort & Spa',
      tenantId: 'tenant_grand_horizon',
      roomCount: 120,
      occupancyPct: 78.5,
      kwhPerOrn: 18.4,
      waterLitersPerOrn: 340,
      carbonKgPerOrn: 7.08,
      equipmentHealthScorePct: 94.0,
      activeGatewayStatus: 'ONLINE',
      nightSetbackPolicyCelsius: 23.5
    });

    this.fleetProperties.set('prop_horizon_city', {
      propertyId: 'prop_horizon_city',
      propertyName: 'Horizon City Suites Downtown',
      tenantId: 'tenant_grand_horizon',
      roomCount: 85,
      occupancyPct: 84.0,
      kwhPerOrn: 14.1,
      waterLitersPerOrn: 290,
      carbonKgPerOrn: 5.81,
      equipmentHealthScorePct: 98.5,
      activeGatewayStatus: 'ONLINE',
      nightSetbackPolicyCelsius: 24.5 // More efficient setback!
    });

    // Azure Coastal Organization (Tenant: tenant_azure_coastal)
    this.fleetProperties.set('prop_azure_bay', {
      propertyId: 'prop_azure_bay',
      propertyName: 'Azure Bay Boutique Inn',
      tenantId: 'tenant_azure_coastal',
      roomCount: 45,
      occupancyPct: 65.0,
      kwhPerOrn: 22.0,
      waterLitersPerOrn: 380,
      carbonKgPerOrn: 6.49,
      equipmentHealthScorePct: 91.0,
      activeGatewayStatus: 'ONLINE',
      nightSetbackPolicyCelsius: 22.0
    });
  }

  /**
   * Headquarters Fleet Multi-Property Query.
   * INVARIANT: Strictly filters by tenantId; zero cross-tenant property leakage.
   */
  public getFleetOverview(tenantId: string): {
    properties: FleetPropertySummary[];
    totalRooms: number;
    averageKwhPerOrn: number;
    averageWaterPerOrn: number;
    averageCarbonPerOrn: number;
    fleetHealthScorePct: number;
  } {
    const props = Array.from(this.fleetProperties.values()).filter(p => p.tenantId === tenantId);

    if (props.length === 0) {
      return {
        properties: [],
        totalRooms: 0,
        averageKwhPerOrn: 0,
        averageWaterPerOrn: 0,
        averageCarbonPerOrn: 0,
        fleetHealthScorePct: 0
      };
    }

    const totalRooms = props.reduce((sum, p) => sum + p.roomCount, 0);
    const avgKwh = props.reduce((sum, p) => sum + p.kwhPerOrn, 0) / props.length;
    const avgWater = props.reduce((sum, p) => sum + p.waterLitersPerOrn, 0) / props.length;
    const avgCarbon = props.reduce((sum, p) => sum + p.carbonKgPerOrn, 0) / props.length;
    const avgHealth = props.reduce((sum, p) => sum + p.equipmentHealthScorePct, 0) / props.length;

    return {
      properties: props,
      totalRooms,
      averageKwhPerOrn: Math.round(avgKwh * 100) / 100,
      averageWaterPerOrn: Math.round(avgWater * 10) / 10,
      averageCarbonPerOrn: Math.round(avgCarbon * 100) / 100,
      fleetHealthScorePct: Math.round(avgHealth * 10) / 10
    };
  }

  /**
   * Generates cross-property policy optimization recommendations.
   * Compares properties in the same organization to find high-performing practices.
   * INVARIANT: No guest PII or reservation secrets transferred.
   */
  public generateFleetRecommendations(tenantId: string): FleetRecommendation[] {
    const props = Array.from(this.fleetProperties.values()).filter(p => p.tenantId === tenantId);
    if (props.length < 2) return [];

    // Sort by energy efficiency
    const sorted = [...props].sort((a, b) => a.kwhPerOrn - b.kwhPerOrn);
    const best = sorted[0];
    const lagger = sorted[sorted.length - 1];

    const recommendations: FleetRecommendation[] = [];

    if (lagger.kwhPerOrn > best.kwhPerOrn * 1.15) {
      const deltaKwhPerOrn = lagger.kwhPerOrn - best.kwhPerOrn;
      const annualOrnEst = lagger.roomCount * 365 * (lagger.occupancyPct / 100);
      const annualKwhSavings = annualOrnEst * deltaKwhPerOrn * 0.6; // conservative 60% capture
      const annualSavingsUsd = Math.round(annualKwhSavings * 0.16);
      const carbonSavingsKg = Math.round(annualKwhSavings * 0.385);

      recommendations.push({
        recommendationId: `rec_fleet_setback_${lagger.propertyId}`,
        targetPropertyId: lagger.propertyId,
        benchmarkPropertyId: best.propertyId,
        category: 'ENERGY_SETBACK',
        title: `Adopt Peer-Optimized Night Setback (+1.0°C) from ${best.propertyName}`,
        description: `${best.propertyName} achieves ${best.kwhPerOrn} kWh/ORN using a ${best.nightSetbackPolicyCelsius}°C unoccupied setback, compared to ${lagger.kwhPerOrn} kWh/ORN at ${lagger.propertyName}. Adopting this policy would conserve ~${annualKwhSavings.toLocaleString()} kWh annually.`,
        projectedAnnualSavingsUsd: annualSavingsUsd,
        projectedCarbonSavingsKg: carbonSavingsKg,
        privacyGuarantee: 'ANONYMIZED_AGGREGATE_ONLY — NO GUEST PII'
      });
    }

    return recommendations;
  }
}

export const FleetOperationsAI = new FleetOperationsAIStore();
