import { TelemetryReadingProcessed } from './telemetry-integrity-pipeline.server';

export interface TwinZoneState {
  zoneId: string;
  propertyId: string;
  name: string;
  currentTemp: number;
  currentHumidity: number;
  targetCoolingSetpoint: number;
  targetHeatingSetpoint: number;
  occupancyStatus: 'OCCUPIED' | 'VACANT' | 'PRE_ARRIVAL';
  pmsRoomStatus: 'OCCUPIED' | 'VACANT_CLEAN' | 'VACANT_DIRTY' | 'RESERVED_ARRIVING_TODAY';
  thermalInertiaTauHours: number;
  healthStatus: 'HEALTHY' | 'SERVICE_DEGRADED' | 'OUT_OF_SERVICE';
  solarExposure: 'NORTH' | 'SOUTH' | 'EAST' | 'WEST' | 'INTERNAL';
  internalPlugLoadKw: number;
  lastUpdated: string;
}

export interface SimulationTrajectoryStep {
  hourOffset: number;
  predictedTemp: number;
  setpoint: number;
  powerDemandKw: number;
  comfortCompliant: boolean;
}

const twinZones = new Map<string, TwinZoneState>();

export function resetDigitalTwin(): void {
  twinZones.clear();
}

export function registerTwinZone(zone: {
  zoneId: string;
  propertyId: string;
  name: string;
  initialTemp?: number;
  initialHumidity?: number;
  targetCoolingSetpoint?: number;
  targetHeatingSetpoint?: number;
  occupancyStatus?: 'OCCUPIED' | 'VACANT' | 'PRE_ARRIVAL';
  pmsRoomStatus?: 'OCCUPIED' | 'VACANT_CLEAN' | 'VACANT_DIRTY' | 'RESERVED_ARRIVING_TODAY';
  thermalInertiaTauHours?: number;
  solarExposure?: 'NORTH' | 'SOUTH' | 'EAST' | 'WEST' | 'INTERNAL';
}): TwinZoneState {
  const state: TwinZoneState = {
    zoneId: zone.zoneId,
    propertyId: zone.propertyId,
    name: zone.name,
    currentTemp: zone.initialTemp ?? 22.0,
    currentHumidity: zone.initialHumidity ?? 45.0,
    targetCoolingSetpoint: zone.targetCoolingSetpoint ?? 22.0,
    targetHeatingSetpoint: zone.targetHeatingSetpoint ?? 20.0,
    occupancyStatus: zone.occupancyStatus ?? 'VACANT',
    pmsRoomStatus: zone.pmsRoomStatus ?? 'VACANT_CLEAN',
    thermalInertiaTauHours: zone.thermalInertiaTauHours ?? 4.0,
    healthStatus: 'HEALTHY',
    solarExposure: zone.solarExposure ?? 'SOUTH',
    internalPlugLoadKw: 0.15,
    lastUpdated: new Date().toISOString(),
  };

  twinZones.set(zone.zoneId, state);
  return state;
}

export function getTwinZoneState(zoneId: string): TwinZoneState | null {
  return twinZones.get(zoneId) || null;
}

export function getAllTwinZones(propertyId: string): TwinZoneState[] {
  const result: TwinZoneState[] = [];
  for (const zone of twinZones.values()) {
    if (zone.propertyId === propertyId) {
      result.push(zone);
    }
  }
  return result;
}

/**
 * Updates the twin zone state from incoming valid telemetry.
 */
export function syncTwinTelemetry(zoneId: string, reading: TelemetryReadingProcessed): TwinZoneState {
  let zone = twinZones.get(zoneId);
  if (!zone) {
    zone = registerTwinZone({
      zoneId,
      propertyId: 'default-prop',
      name: `Zone ${zoneId}`,
    });
  }

  // Only update if reading is valid and not quarantined
  if (!reading.quarantined && reading.qualityScore === 'VALID') {
    if (reading.metricKey.includes('temp')) {
      zone.currentTemp = Number(reading.value);
    } else if (reading.metricKey.includes('humidity')) {
      zone.currentHumidity = Number(reading.value);
    }
    zone.lastUpdated = reading.timestamp;
  }

  twinZones.set(zoneId, zone);
  return zone;
}

/**
 * Reconciles PMS room reservation and occupancy context.
 */
export function updateTwinPMSContext(
  propertyId: string,
  zoneId: string,
  status: 'OCCUPIED' | 'VACANT_CLEAN' | 'VACANT_DIRTY' | 'RESERVED_ARRIVING_TODAY',
  guestPreference?: { preferredTemp?: number; isVip?: boolean }
): TwinZoneState {
  let zone = twinZones.get(zoneId);
  if (!zone) {
    zone = registerTwinZone({ zoneId, propertyId, name: `Room ${zoneId}` });
  }

  zone.pmsRoomStatus = status;

  if (status === 'OCCUPIED') {
    zone.occupancyStatus = 'OCCUPIED';
    zone.targetCoolingSetpoint = guestPreference?.preferredTemp ?? 21.5;
    zone.targetHeatingSetpoint = (guestPreference?.preferredTemp ?? 21.5) - 2.0;
  } else if (status === 'RESERVED_ARRIVING_TODAY') {
    zone.occupancyStatus = 'PRE_ARRIVAL';
    // Pre-condition room to comfortable arrival temperature
    zone.targetCoolingSetpoint = guestPreference?.preferredTemp ?? 22.0;
  } else {
    zone.occupancyStatus = 'VACANT';
    // Eco-drift setback for vacant rooms
    zone.targetCoolingSetpoint = 25.5; // summer eco cooling
    zone.targetHeatingSetpoint = 18.5; // winter eco heating
  }

  zone.lastUpdated = new Date().toISOString();
  twinZones.set(zoneId, zone);
  return zone;
}

/**
 * Propagates mechanical equipment fault to affected downstream zones.
 */
export function propagateEquipmentFault(
  equipmentId: string,
  faultStatus: 'HEALTHY' | 'SERVICE_DEGRADED' | 'OUT_OF_SERVICE',
  impactedZoneIds: string[]
): { updatedZonesCount: number; affectedZones: TwinZoneState[] } {
  const affected: TwinZoneState[] = [];

  for (const zoneId of impactedZoneIds) {
    const zone = twinZones.get(zoneId);
    if (zone) {
      zone.healthStatus = faultStatus;
      zone.lastUpdated = new Date().toISOString();
      twinZones.set(zoneId, zone);
      affected.push(zone);
    }
  }

  return {
    updatedZonesCount: affected.length,
    affectedZones: affected,
  };
}

/**
 * Evaluates thermal inertia time constant tau and forward trajectory.
 */
export function simulateTrajectory(
  zoneId: string,
  horizonHours: number,
  controlStrategy: 'DRIFT_BAND' | 'PRE_COOLING' | 'MAINTAIN_COMFORT',
  ambientForecastTemp: number = 32.0
): SimulationTrajectoryStep[] {
  const zone = twinZones.get(zoneId);
  if (!zone) throw new Error(`Zone ${zoneId} not found in Digital Twin`);

  const steps: SimulationTrajectoryStep[] = [];
  let temp = zone.currentTemp;
  const tau = zone.thermalInertiaTauHours; // Hours required for 63.2% decay toward ambient

  for (let h = 1; h <= horizonHours; h++) {
    let targetSetpoint = zone.targetCoolingSetpoint;
    let powerKw = 0.5;

    if (controlStrategy === 'PRE_COOLING' && h <= 2) {
      targetSetpoint = 20.0;
      powerKw = 1.8;
      temp = Math.max(20.0, temp - 0.8);
    } else if (controlStrategy === 'DRIFT_BAND') {
      // Float towards ambient based on thermal inertia
      const delta = (ambientForecastTemp - temp) * (1 - Math.exp(-1 / tau));
      temp = temp + delta * 0.4;
      targetSetpoint = 25.5;
      powerKw = 0.1;
    } else {
      // Maintain comfort
      temp = zone.targetCoolingSetpoint;
      powerKw = 1.0;
    }

    const comfortCompliant = temp >= 19.5 && temp <= 25.5;
    steps.push({
      hourOffset: h,
      predictedTemp: Number(temp.toFixed(2)),
      setpoint: targetSetpoint,
      powerDemandKw: Number(powerKw.toFixed(2)),
      comfortCompliant,
    });
  }

  return steps;
}
