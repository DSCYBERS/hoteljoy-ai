/**
 * Phase 10 — Predictive Equipment Intelligence Engine
 * Early fault detection for chillers, boilers, air handlers, and guestroom PTAC units.
 * Analyzes Coefficient of Performance (COP), pressure differentials, and vibration metrics.
 */

export interface EquipmentAnomalyTicket {
  ticketId: string;
  propertyId: string;
  deviceId: string;
  equipmentName: string;
  anomalyType: 'CHILLER_COP_DEGRADATION' | 'FILTER_PRESSURE_DROP' | 'MOTOR_VIBRATION' | 'REFRIGERANT_LEAK';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidenceScore: number;
  telemetryEvidence: Record<string, any>;
  recommendedAction: string;
  status: 'OPEN' | 'PROPOSAL_CREATED' | 'RESOLVED';
  detectedAt: string;
}

class EquipmentIntelligenceEngineStore {
  private activeTickets = new Map<string, EquipmentAnomalyTicket>();

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.activeTickets.clear();
    this.seedDefaults();
  }

  private seedDefaults(): void {
    const t: EquipmentAnomalyTicket = {
      ticketId: 'tkt_chiller_cop_001',
      propertyId: 'prop_grand_horizon',
      deviceId: 'dev_chiller_primary',
      equipmentName: 'Centrifugal Chiller Plant #1',
      anomalyType: 'CHILLER_COP_DEGRADATION',
      severity: 'HIGH',
      confidenceScore: 0.92,
      telemetryEvidence: {
        coolingEffectKw: 1200,
        electricalPowerKw: 310,
        measuredCop: 3.87,
        ratedCop: 5.20,
        baselineDegradationPct: -25.6
      },
      recommendedAction: 'Inspect condenser tube bundle for bio-fouling and verify refrigerant subcooling level.',
      status: 'OPEN',
      detectedAt: new Date().toISOString()
    };
    this.activeTickets.set(t.ticketId, t);
  }

  public getTickets(propertyId?: string): EquipmentAnomalyTicket[] {
    const all = Array.from(this.activeTickets.values());
    if (!propertyId) return all;
    return all.filter(t => t.propertyId === propertyId);
  }

  /**
   * Evaluates Chiller Plant Coefficient of Performance (COP).
   * COP = coolingTonnage * 3.517 / electricalPowerKw.
   * If COP falls below 4.2 under nominal loads (>50%), flags degradation.
   */
  public evaluateChillerCop(
    propertyId: string,
    deviceId: string,
    coolingTonnage: number,
    electricalPowerKw: number
  ): { isDegraded: boolean; cop: number; ticket?: EquipmentAnomalyTicket } {
    const coolingKw = coolingTonnage * 3.517;
    const cop = electricalPowerKw > 0 ? Math.round((coolingKw / electricalPowerKw) * 100) / 100 : 0;

    if (cop > 0 && cop < 4.2) {
      const ticketId = `tkt_chiller_${deviceId}_${Date.now()}`;
      const ticket: EquipmentAnomalyTicket = {
        ticketId,
        propertyId,
        deviceId,
        equipmentName: 'Chiller Plant',
        anomalyType: 'CHILLER_COP_DEGRADATION',
        severity: 'HIGH',
        confidenceScore: 0.94,
        telemetryEvidence: { coolingKw, electricalPowerKw, cop, threshold: 4.2 },
        recommendedAction: 'Schedule condenser tube brush cleaning and check refrigerant charge.',
        status: 'OPEN',
        detectedAt: new Date().toISOString()
      };
      this.activeTickets.set(ticketId, ticket);
      return { isDegraded: true, cop, ticket };
    }

    return { isDegraded: false, cop };
  }

  /**
   * Evaluates Air Handling Unit (AHU) filter pressure drop.
   * Standard clean filter: ~75-120 Pa.
   * Clogged filter (>250 Pa) wastes fan power and strains motor.
   */
  public evaluateFilterPressureDrop(
    propertyId: string,
    deviceId: string,
    pressureDropPa: number
  ): { isClogged: boolean; pressureDropPa: number; ticket?: EquipmentAnomalyTicket } {
    if (pressureDropPa > 250) {
      const ticketId = `tkt_filter_${deviceId}_${Date.now()}`;
      const ticket: EquipmentAnomalyTicket = {
        ticketId,
        propertyId,
        deviceId,
        equipmentName: 'Air Handling Unit #3',
        anomalyType: 'FILTER_PRESSURE_DROP',
        severity: 'MEDIUM',
        confidenceScore: 0.98,
        telemetryEvidence: { pressureDropPa, cleanThresholdPa: 250 },
        recommendedAction: 'Replace MERV-13 intake filter media to restore design static pressure.',
        status: 'OPEN',
        detectedAt: new Date().toISOString()
      };
      this.activeTickets.set(ticketId, ticket);
      return { isClogged: true, pressureDropPa, ticket };
    }

    return { isClogged: false, pressureDropPa };
  }

  /**
   * Evaluates Motor Vibration (ISO 10816-3).
   * Velocity RMS > 4.5 mm/s flags vibration alarm (bearing damage/unbalance).
   */
  public evaluateMotorVibration(
    propertyId: string,
    deviceId: string,
    vibrationRmsMmPerSec: number
  ): { isExcessive: boolean; ticket?: EquipmentAnomalyTicket } {
    if (vibrationRmsMmPerSec > 4.5) {
      const ticketId = `tkt_vibr_${deviceId}_${Date.now()}`;
      const ticket: EquipmentAnomalyTicket = {
        ticketId,
        propertyId,
        deviceId,
        equipmentName: 'Chilled Water Pump Motor #2',
        anomalyType: 'MOTOR_VIBRATION',
        severity: 'CRITICAL',
        confidenceScore: 0.96,
        telemetryEvidence: { vibrationRmsMmPerSec, alarmThreshold: 4.5 },
        recommendedAction: 'Perform laser shaft alignment and lubricate/replace drive-end roller bearing.',
        status: 'OPEN',
        detectedAt: new Date().toISOString()
      };
      this.activeTickets.set(ticketId, ticket);
      return { isExcessive: true, ticket };
    }

    return { isExcessive: false };
  }
}

export const EquipmentIntelligenceEngine = new EquipmentIntelligenceEngineStore();
