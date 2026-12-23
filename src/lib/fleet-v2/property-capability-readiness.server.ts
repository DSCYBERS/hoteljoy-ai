/**
 * Phase 16 V2: Property Capability Readiness Engine
 * Evaluates 13 operational capabilities per hotel across 11 deterministic readiness states with Phase 15 gate integration.
 */

export type HotelCapability =
  | 'PMS'
  | 'DIRECT_BOOKING'
  | 'OTA_ARI'
  | 'OTA_RESERVATIONS'
  | 'PAYMENTS'
  | 'POS'
  | 'FINANCE'
  | 'GUEST_PORTAL'
  | 'DIGITAL_KEYS'
  | 'WORKFORCE'
  | 'AI_AGENTS'
  | 'SMART_PROPERTY'
  | 'ENTERPRISE_ANALYTICS';

export type CapabilityReadinessStatus =
  | 'NOT_CONFIGURED'
  | 'CONFIGURING'
  | 'TESTING'
  | 'EXTERNAL_APPROVAL_PENDING'
  | 'PHASE15_BLOCKED'
  | 'PILOT_READY'
  | 'PILOT_ACTIVE'
  | 'PRODUCTION_APPROVED'
  | 'PRODUCTION_ACTIVE'
  | 'SUSPENDED'
  | 'UNKNOWN';

export interface CapabilityReadinessRecord {
  propertyId: string;
  capability: HotelCapability;
  status: CapabilityReadinessStatus;
  phase15GateToken?: string;
  notes?: string;
  updatedAt: string;
}

const ALL_CAPABILITIES: HotelCapability[] = [
  'PMS', 'DIRECT_BOOKING', 'OTA_ARI', 'OTA_RESERVATIONS', 'PAYMENTS',
  'POS', 'FINANCE', 'GUEST_PORTAL', 'DIGITAL_KEYS', 'WORKFORCE',
  'AI_AGENTS', 'SMART_PROPERTY', 'ENTERPRISE_ANALYTICS',
];

class PropertyCapabilityReadinessEngine {
  private readiness = new Map<string, CapabilityReadinessRecord>(); // key = propertyId:capability

  private getKey(propertyId: string, capability: HotelCapability): string {
    return `${propertyId}:${capability}`;
  }

  public initPropertyCapabilities(propertyId: string): void {
    const nowIso = new Date().toISOString();
    for (const cap of ALL_CAPABILITIES) {
      const key = this.getKey(propertyId, cap);
      if (!this.readiness.has(key)) {
        this.readiness.set(key, {
          propertyId,
          capability: cap,
          status: 'NOT_CONFIGURED',
          updatedAt: nowIso,
        });
      }
    }
  }

  public updateStatus(params: {
    propertyId: string;
    capability: HotelCapability;
    toStatus: CapabilityReadinessStatus;
    phase15GateToken?: string;
    notes?: string;
  }): CapabilityReadinessRecord {
    const key = this.getKey(params.propertyId, params.capability);
    let record = this.readiness.get(key);

    if (!record) {
      record = {
        propertyId: params.propertyId,
        capability: params.capability,
        status: params.toStatus,
        phase15GateToken: params.phase15GateToken,
        notes: params.notes,
        updatedAt: new Date().toISOString(),
      };
      this.readiness.set(key, record);
    }

    // Gate: Production activation requires Phase 15 gate token
    if (['PRODUCTION_APPROVED', 'PRODUCTION_ACTIVE'].includes(params.toStatus)) {
      const token = params.phase15GateToken ?? record.phase15GateToken;
      if (!token || !token.startsWith('P15_TOKEN_')) {
        record.status = 'PHASE15_BLOCKED';
        record.notes = `Activation blocked: Valid Phase 15 release gate token required for ${params.capability}`;
        record.updatedAt = new Date().toISOString();
        throw new Error(
          `Launch Gate Error: Capability ${params.capability} cannot be activated for property ${params.propertyId} without verified Phase 15 token!`
        );
      }
      record.phase15GateToken = token;
    }

    record.status = params.toStatus;
    if (params.notes) record.notes = params.notes;
    record.updatedAt = new Date().toISOString();
    return record;
  }

  public getCapabilityStatus(propertyId: string, capability: HotelCapability): CapabilityReadinessRecord {
    const key = this.getKey(propertyId, capability);
    return this.readiness.get(key) ?? {
      propertyId,
      capability,
      status: 'UNKNOWN',
      updatedAt: new Date().toISOString(),
    };
  }

  public getAllCapabilities(propertyId: string): CapabilityReadinessRecord[] {
    return ALL_CAPABILITIES.map((cap) => this.getCapabilityStatus(propertyId, cap));
  }

  public reset(): void {
    this.readiness.clear();
  }
}

export const propertyCapabilityReadinessEngine = new PropertyCapabilityReadinessEngine();
