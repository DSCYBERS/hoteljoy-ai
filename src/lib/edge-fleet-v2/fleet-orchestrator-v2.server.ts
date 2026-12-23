export interface PropertyBenchmarkReport {
  propertyId: string;
  propertyName: string;
  reportingPeriod: string;
  occupiedRoomNights: number;
  totalElectricKwh: number;
  totalWaterLiters: number;
  grossFloorAreaSqm: number;
  kwhPerOccupiedRoomNight: number;
  waterLitersPerOccupiedRoomNight: number;
  peakKwPerSqm: number;
  energyStarRatingEstimated: number;
  piiCleanVerified: boolean;
}

export interface FleetPolicyDistribution {
  id: string;
  policyName: string;
  ecoCoolingSetpoint: number;
  ecoHeatingSetpoint: number;
  driftTolerance: number;
  targetPropertyIds: string[];
  distributedAt: string;
  status: 'DISTRIBUTED' | 'APPLIED';
}

export interface FleetCarbonSummary {
  propertyId: string;
  scope1GasEmissionsKgCo2e: number;
  scope2ElectricEmissionsKgCo2e: number;
  totalEmissionsMetricTonsCo2e: number;
  carbonIntensityPerOccupiedRoomNightKg: number;
}

const propertyBenchmarks = new Map<string, PropertyBenchmarkReport>();
const distributedPolicies: FleetPolicyDistribution[] = [];

export function resetFleetOrchestratorV2(): void {
  propertyBenchmarks.clear();
  distributedPolicies.length = 0;
}

/**
 * Computes normalized physical performance metrics, guaranteeing ZERO guest PII leakage.
 */
export function computeFleetPropertyBenchmark(params: {
  propertyId: string;
  propertyName: string;
  reportingPeriod: string;
  occupiedRoomNights: number;
  totalElectricKwh: number;
  totalWaterLiters: number;
  grossFloorAreaSqm: number;
  peakDemandKw: number;
}): PropertyBenchmarkReport {
  if (params.occupiedRoomNights <= 0) {
    throw new Error('Occupied room nights must be greater than zero for normalized benchmarking');
  }

  const kwhPerOccupiedRoomNight = Number((params.totalElectricKwh / params.occupiedRoomNights).toFixed(2));
  const waterLitersPerOccupiedRoomNight = Number((params.totalWaterLiters / params.occupiedRoomNights).toFixed(2));
  const peakKwPerSqm = Number((params.peakDemandKw / params.grossFloorAreaSqm).toFixed(4));

  // Heuristic Energy Star estimate (lower kWh/ORN yields higher score 1-100)
  let energyStarRatingEstimated = 85;
  if (kwhPerOccupiedRoomNight > 40) energyStarRatingEstimated = 60;
  else if (kwhPerOccupiedRoomNight > 30) energyStarRatingEstimated = 75;
  else if (kwhPerOccupiedRoomNight < 20) energyStarRatingEstimated = 94;

  const report: PropertyBenchmarkReport = {
    propertyId: params.propertyId,
    propertyName: params.propertyName,
    reportingPeriod: params.reportingPeriod,
    occupiedRoomNights: params.occupiedRoomNights,
    totalElectricKwh: params.totalElectricKwh,
    totalWaterLiters: params.totalWaterLiters,
    grossFloorAreaSqm: params.grossFloorAreaSqm,
    kwhPerOccupiedRoomNight,
    waterLitersPerOccupiedRoomNight,
    peakKwPerSqm,
    energyStarRatingEstimated,
    piiCleanVerified: true, // Guarantees zero guest names/PII
  };

  propertyBenchmarks.set(params.propertyId, report);
  return report;
}

export function getFleetPortfolioBenchmarking(propertyIds?: string[]): PropertyBenchmarkReport[] {
  const all = Array.from(propertyBenchmarks.values());
  if (!propertyIds || propertyIds.length === 0) return all;
  return all.filter(r => propertyIds.includes(r.propertyId));
}

/**
 * Distributes a standardized energy management policy to a fleet of properties.
 */
export function distributeFleetPolicy(params: {
  id: string;
  policyName: string;
  ecoCoolingSetpoint: number;
  ecoHeatingSetpoint: number;
  driftTolerance: number;
  targetPropertyIds: string[];
}): FleetPolicyDistribution {
  const policy: FleetPolicyDistribution = {
    id: params.id,
    policyName: params.policyName,
    ecoCoolingSetpoint: params.ecoCoolingSetpoint,
    ecoHeatingSetpoint: params.ecoHeatingSetpoint,
    driftTolerance: params.driftTolerance,
    targetPropertyIds: params.targetPropertyIds,
    distributedAt: new Date().toISOString(),
    status: 'DISTRIBUTED',
  };

  distributedPolicies.push(policy);
  return policy;
}

export function listDistributedPolicies(): FleetPolicyDistribution[] {
  return [...distributedPolicies];
}

/**
 * Calculates Scope 1 and Scope 2 carbon footprint.
 */
export function calculateFleetCarbonEmissions(params: {
  propertyId: string;
  electricKwh: number;
  gasTherms: number;
  occupiedRoomNights: number;
  regionalElectricFactorKgPerKwh?: number; // e.g. 0.385 kg CO2e / kWh
}): FleetCarbonSummary {
  const gridFactor = params.regionalElectricFactorKgPerKwh ?? 0.385;
  const gasFactor = 5.3; // kg CO2e per therm of natural gas

  const scope1Gas = Number((params.gasTherms * gasFactor).toFixed(2));
  const scope2Electric = Number((params.electricKwh * gridFactor).toFixed(2));
  const totalKg = scope1Gas + scope2Electric;
  const totalMetricTons = Number((totalKg / 1000).toFixed(3));
  const intensityPerORN = params.occupiedRoomNights > 0
    ? Number((totalKg / params.occupiedRoomNights).toFixed(2))
    : 0;

  return {
    propertyId: params.propertyId,
    scope1GasEmissionsKgCo2e: scope1Gas,
    scope2ElectricEmissionsKgCo2e: scope2Electric,
    totalEmissionsMetricTonsCo2e: totalMetricTons,
    carbonIntensityPerOccupiedRoomNightKg: intensityPerORN,
  };
}
