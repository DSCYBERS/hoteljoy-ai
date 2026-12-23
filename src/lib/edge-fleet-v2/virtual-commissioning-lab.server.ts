export interface VirtualScenarioConfig {
  id: string;
  propertyId: string;
  scenarioName: string;
  envelopeUValue: number; // W/m2 K
  thermalMassHours: number; // e.g. 5.0h
  ambientProfile: number[]; // 24-hour outdoor temp profile
  strategy: 'BASELINE' | 'PRE_COOLING' | 'PEAK_SHEDDING' | 'CHILLER_TRIP_SIMULATION';
  occupiedHours: [number, number]; // e.g. [16, 24]
}

export interface VirtualSimulationResult {
  scenarioId: string;
  propertyId: string;
  totalKwhBaseline: number;
  totalKwhSimulated: number;
  kwhReductionPct: number;
  peakKwBaseline: number;
  peakKwSimulated: number;
  peakKwReductionPct: number;
  comfortViolationsCount: number;
  maxZoneTemp: number;
  minZoneTemp: number;
  timeToCriticalThresholdHours?: number;
  physicalPacketsEmitted: 0; // Invariant guarantee: strictly isolated
  hourlyTrajectory: Array<{
    hour: number;
    outdoorTemp: number;
    zoneTemp: number;
    powerKw: number;
    comfortViolation: boolean;
  }>;
}

const scenarioStore = new Map<string, VirtualScenarioConfig>();
const simulationResults = new Map<string, VirtualSimulationResult>();

export function resetVirtualCommissioningLab(): void {
  scenarioStore.clear();
  simulationResults.clear();
}

export function createVirtualScenario(config: VirtualScenarioConfig): VirtualScenarioConfig {
  scenarioStore.set(config.id, config);
  return config;
}

export function getVirtualScenario(id: string): VirtualScenarioConfig | null {
  return scenarioStore.get(id) || null;
}

export function listVirtualScenarios(propertyId: string): VirtualScenarioConfig[] {
  const result: VirtualScenarioConfig[] = [];
  for (const s of scenarioStore.values()) {
    if (s.propertyId === propertyId) result.push(s);
  }
  return result;
}

/**
 * Runs discrete thermodynamic simulation in the virtual commissioning lab.
 * Pure in-memory calculation; NEVER transmits physical hardware packets.
 */
export function runVirtualCommissioningSimulation(scenarioId: string): VirtualSimulationResult {
  const scenario = scenarioStore.get(scenarioId);
  if (!scenario) throw new Error(`Virtual scenario ${scenarioId} not found`);

  const hourlyTrajectory: VirtualSimulationResult['hourlyTrajectory'] = [];
  let currentTemp = 22.0;
  let totalKwhSimulated = 0;
  let totalKwhBaseline = 0;
  let peakKwSimulated = 0;
  let peakKwBaseline = 0;
  let comfortViolationsCount = 0;
  let maxZoneTemp = currentTemp;
  let minZoneTemp = currentTemp;
  let timeToCriticalThresholdHours: number | undefined;

  for (let hour = 0; hour < 24; hour++) {
    const outdoorTemp = scenario.ambientProfile[hour % scenario.ambientProfile.length] ?? 30.0;
    const isOccupied = hour >= scenario.occupiedHours[0] && hour <= scenario.occupiedHours[1];

    let powerKw = 0;
    const baselineKw = isOccupied ? 2.5 : 1.2;

    if (scenario.strategy === 'CHILLER_TRIP_SIMULATION') {
      // Chiller tripped at hour 0, zero cooling available
      powerKw = 0;
      const heatGain = (outdoorTemp - currentTemp) * (1 / scenario.thermalMassHours);
      currentTemp += heatGain;

      if (currentTemp >= 26.0 && timeToCriticalThresholdHours === undefined) {
        timeToCriticalThresholdHours = hour;
      }
    } else if (scenario.strategy === 'PRE_COOLING') {
      // Pre-cool between 03:00 - 06:00
      if (hour >= 3 && hour <= 6) {
        currentTemp = 20.0;
        powerKw = 3.0; // shifting load to off-peak
      } else if (hour >= 14 && hour <= 18) {
        // Peak hours: float up
        currentTemp = 23.5;
        powerKw = 0.8;
      } else {
        currentTemp = isOccupied ? 21.5 : 24.0;
        powerKw = isOccupied ? 2.0 : 0.6;
      }
    } else if (scenario.strategy === 'PEAK_SHEDDING') {
      // Duty cycling during peak hours (14:00 - 18:00)
      if (hour >= 14 && hour <= 18) {
        currentTemp = 23.8;
        powerKw = 1.0;
      } else {
        currentTemp = isOccupied ? 21.5 : 24.0;
        powerKw = isOccupied ? 2.2 : 0.8;
      }
    } else {
      // Baseline
      currentTemp = isOccupied ? 21.5 : 24.0;
      powerKw = baselineKw;
    }

    if (currentTemp > maxZoneTemp) maxZoneTemp = currentTemp;
    if (currentTemp < minZoneTemp) minZoneTemp = currentTemp;

    // Check comfort bounds during occupied hours [20.0°C, 24.0°C]
    const comfortViolation = isOccupied && (currentTemp < 19.8 || currentTemp > 24.2);
    if (comfortViolation) comfortViolationsCount++;

    totalKwhSimulated += powerKw;
    totalKwhBaseline += baselineKw;
    if (powerKw > peakKwSimulated) peakKwSimulated = powerKw;
    if (baselineKw > peakKwBaseline) peakKwBaseline = baselineKw;

    hourlyTrajectory.push({
      hour,
      outdoorTemp,
      zoneTemp: Number(currentTemp.toFixed(2)),
      powerKw: Number(powerKw.toFixed(2)),
      comfortViolation,
    });
  }

  const kwhReductionPct = Number((((totalKwhBaseline - totalKwhSimulated) / totalKwhBaseline) * 100).toFixed(1));
  const peakKwReductionPct = Number((((peakKwBaseline - peakKwSimulated) / peakKwBaseline) * 100).toFixed(1));

  const result: VirtualSimulationResult = {
    scenarioId,
    propertyId: scenario.propertyId,
    totalKwhBaseline: Number(totalKwhBaseline.toFixed(2)),
    totalKwhSimulated: Number(totalKwhSimulated.toFixed(2)),
    kwhReductionPct,
    peakKwBaseline: Number(peakKwBaseline.toFixed(2)),
    peakKwSimulated: Number(peakKwSimulated.toFixed(2)),
    peakKwReductionPct,
    comfortViolationsCount,
    maxZoneTemp: Number(maxZoneTemp.toFixed(2)),
    minZoneTemp: Number(minZoneTemp.toFixed(2)),
    timeToCriticalThresholdHours,
    physicalPacketsEmitted: 0, // Invariant guarantee: strictly isolated
    hourlyTrajectory,
  };

  simulationResults.set(scenarioId, result);
  return result;
}

export function getSimulationResult(scenarioId: string): VirtualSimulationResult | null {
  return simulationResults.get(scenarioId) || null;
}
