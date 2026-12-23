export type CxRuleCode =
  | 'CX_01_SIMULTANEOUS_HEAT_COOL'
  | 'CX_02_STUCK_DAMPER'
  | 'CX_03_SENSOR_DRIFT'
  | 'CX_04_MANUAL_OVERRIDE'
  | 'CX_05_SHORT_CYCLING';

export type CxSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ContinuousCommissioningFinding {
  id: string;
  propertyId: string;
  ruleCode: CxRuleCode;
  severity: CxSeverity;
  equipmentId: string;
  title: string;
  description: string;
  estimatedWasteKwh: number;
  estimatedCostWasteUsd: number;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  detectedAt: string;
  resolvedAt?: string;
  ticketId?: string;
}

export interface TelemetrySnapshotPoint {
  equipmentId: string;
  heatingValvePct?: number;
  coolingValvePct?: number;
  damperCommandPct?: number;
  mixedAirTemp?: number;
  outdoorAirTemp?: number;
  returnAirTemp?: number;
  sensorReadingA?: number;
  sensorReadingB?: number;
  manualOverrideHours?: number;
  compressorStartsPerHour?: number;
}

const cxFindings: ContinuousCommissioningFinding[] = [];

export function resetContinuousCommissioning(): void {
  cxFindings.length = 0;
}

/**
 * Evaluates high-frequency telemetry snapshots against Automated Fault Detection & Diagnostic rules.
 */
export function evaluateCommissioningRules(
  propertyId: string,
  snapshot: TelemetrySnapshotPoint
): ContinuousCommissioningFinding[] {
  const newFindings: ContinuousCommissioningFinding[] = [];
  const now = new Date().toISOString();

  // Rule Cx-01: Simultaneous Heating and Cooling
  if (
    snapshot.heatingValvePct !== undefined &&
    snapshot.coolingValvePct !== undefined &&
    snapshot.heatingValvePct > 15 &&
    snapshot.coolingValvePct > 15
  ) {
    // Waste calculation: 4.2 kJ/kg C * flow * deltaT -> approx 12.5 kWh per hour of simultaneous fighting
    const wasteKwh = 18.5;
    const costUsd = Number((wasteKwh * 0.16).toFixed(2));

    const finding: ContinuousCommissioningFinding = {
      id: `cx-${Date.now()}-heatcool-${Math.floor(Math.random() * 1000)}`,
      propertyId,
      ruleCode: 'CX_01_SIMULTANEOUS_HEAT_COOL',
      severity: 'HIGH',
      equipmentId: snapshot.equipmentId,
      title: `Simultaneous Heating and Cooling on ${snapshot.equipmentId}`,
      description: `Heating valve at ${snapshot.heatingValvePct}% and cooling valve at ${snapshot.coolingValvePct}% are open simultaneously.`,
      estimatedWasteKwh: wasteKwh,
      estimatedCostWasteUsd: costUsd,
      status: 'OPEN',
      detectedAt: now,
      ticketId: `WO-CX-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    newFindings.push(finding);
    cxFindings.push(finding);
  }

  // Rule Cx-02: Stuck Economizer Outdoor Air Damper
  if (
    snapshot.damperCommandPct !== undefined &&
    snapshot.damperCommandPct === 0 &&
    snapshot.outdoorAirTemp !== undefined &&
    snapshot.outdoorAirTemp > 30.0 &&
    snapshot.mixedAirTemp !== undefined &&
    Math.abs(snapshot.mixedAirTemp - snapshot.outdoorAirTemp) < 3.0
  ) {
    const finding: ContinuousCommissioningFinding = {
      id: `cx-${Date.now()}-damper-${Math.floor(Math.random() * 1000)}`,
      propertyId,
      ruleCode: 'CX_02_STUCK_DAMPER',
      severity: 'CRITICAL',
      equipmentId: snapshot.equipmentId,
      title: `Stuck Economizer Damper on ${snapshot.equipmentId}`,
      description: `Damper commanded 0% (closed), but mixed air temperature (${snapshot.mixedAirTemp}°C) closely tracks hot outdoor air (${snapshot.outdoorAirTemp}°C).`,
      estimatedWasteKwh: 45.0,
      estimatedCostWasteUsd: 7.2,
      status: 'OPEN',
      detectedAt: now,
      ticketId: `WO-CX-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    newFindings.push(finding);
    cxFindings.push(finding);
  }

  // Rule Cx-03: Sensor Calibration Drift
  if (
    snapshot.sensorReadingA !== undefined &&
    snapshot.sensorReadingB !== undefined &&
    Math.abs(snapshot.sensorReadingA - snapshot.sensorReadingB) > 2.0
  ) {
    const driftDelta = Math.abs(snapshot.sensorReadingA - snapshot.sensorReadingB).toFixed(1);
    const finding: ContinuousCommissioningFinding = {
      id: `cx-${Date.now()}-drift-${Math.floor(Math.random() * 1000)}`,
      propertyId,
      ruleCode: 'CX_03_SENSOR_DRIFT',
      severity: 'MEDIUM',
      equipmentId: snapshot.equipmentId,
      title: `Sensor Calibration Drift on ${snapshot.equipmentId}`,
      description: `Co-located sensors diverge by ${driftDelta}°C (>2.0°C threshold). Requires field recalibration.`,
      estimatedWasteKwh: 5.0,
      estimatedCostWasteUsd: 0.8,
      status: 'OPEN',
      detectedAt: now,
      ticketId: `WO-CX-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    newFindings.push(finding);
    cxFindings.push(finding);
  }

  // Rule Cx-04: Unauthorized Manual Override Lockout
  if (snapshot.manualOverrideHours !== undefined && snapshot.manualOverrideHours > 24) {
    const finding: ContinuousCommissioningFinding = {
      id: `cx-${Date.now()}-override-${Math.floor(Math.random() * 1000)}`,
      propertyId,
      ruleCode: 'CX_04_MANUAL_OVERRIDE',
      severity: 'MEDIUM',
      equipmentId: snapshot.equipmentId,
      title: `Continuous Manual Override Lockout on ${snapshot.equipmentId}`,
      description: `Unit has remained locked in manual override for ${snapshot.manualOverrideHours} continuous hours without active engineering ticket.`,
      estimatedWasteKwh: 12.0,
      estimatedCostWasteUsd: 1.92,
      status: 'OPEN',
      detectedAt: now,
      ticketId: `WO-CX-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    newFindings.push(finding);
    cxFindings.push(finding);
  }

  // Rule Cx-05: Chiller Short-Cycling
  if (snapshot.compressorStartsPerHour !== undefined && snapshot.compressorStartsPerHour > 6) {
    const finding: ContinuousCommissioningFinding = {
      id: `cx-${Date.now()}-shortcycle-${Math.floor(Math.random() * 1000)}`,
      propertyId,
      ruleCode: 'CX_05_SHORT_CYCLING',
      severity: 'CRITICAL',
      equipmentId: snapshot.equipmentId,
      title: `Chiller Compressor Short-Cycling on ${snapshot.equipmentId}`,
      description: `Compressor started ${snapshot.compressorStartsPerHour} times in 1 hour (>6 threshold). Immediate risk of motor contactor burnout.`,
      estimatedWasteKwh: 30.0,
      estimatedCostWasteUsd: 4.8,
      status: 'OPEN',
      detectedAt: now,
      ticketId: `WO-CX-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    newFindings.push(finding);
    cxFindings.push(finding);
  }

  return newFindings;
}

export function listCommissioningFindings(
  propertyId: string,
  status?: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED'
): ContinuousCommissioningFinding[] {
  return cxFindings.filter(f => f.propertyId === propertyId && (!status || f.status === status));
}

export function resolveFinding(
  findingId: string,
  resolutionNotes?: string
): ContinuousCommissioningFinding {
  const finding = cxFindings.find(f => f.id === findingId);
  if (!finding) throw new Error(`Commissioning finding ${findingId} not found`);

  finding.status = 'RESOLVED';
  finding.resolvedAt = new Date().toISOString();
  if (resolutionNotes) {
    finding.description += ` | Resolution: ${resolutionNotes}`;
  }

  return finding;
}
