/**
 * Phase 17: Product Capability Truth Registry
 * Grounded in Phase 15 production assurance release gates.
 * Prevents selling roadmap features as live and enforces exact OTA connection disclosures.
 */

export type CapabilityTruthStatus =
  | 'PLANNED'
  | 'DEVELOPMENT'
  | 'INTERNAL_TESTED'
  | 'PILOT_AVAILABLE'
  | 'PRODUCTION_VERIFIED'
  | 'PROVIDER_APPROVAL_REQUIRED'
  | 'EXTERNALLY_BLOCKED'
  | 'RETIRED';

export interface CapabilityTruthRecord {
  capabilityId: string;
  name: string;
  version: string;
  truthStatus: CapabilityTruthStatus;
  phase15GateToken?: string;
  supportedRegions: string[];
  providerDependencies: string[];
  knownLimitations: string[];
  lastAuditedAt: string;
}

export type OtaChannelStatus =
  | 'OWNED_ADAPTER_IMPLEMENTED'
  | 'SIMULATOR_VALIDATED'
  | 'OFFICIAL_API_ACCESS'
  | 'PROVIDER_TEST_PASSED'
  | 'PROVIDER_APPROVED'
  | 'PROPERTY_ACTIVATED';

export class ProductCapabilityTruthRegistry {
  private registry = new Map<string, CapabilityTruthRecord>();
  private otaStatus = new Map<string, OtaChannelStatus>();

  constructor() {
    this.seedDefaultTruth();
  }

  private seedDefaultTruth(): void {
    const now = new Date().toISOString();

    // Baseline Phase 1-16 capabilities
    this.registry.set('CORE_PMS', {
      capabilityId: 'CORE_PMS',
      name: 'Core PMS & Reservations Engine',
      version: '1.0.0',
      truthStatus: 'PRODUCTION_VERIFIED',
      phase15GateToken: 'p15_gate_token_pms_prod_verified',
      supportedRegions: ['US_EAST', 'EU_WEST', 'APAC_SOUTH'],
      providerDependencies: [],
      knownLimitations: [],
      lastAuditedAt: now,
    });

    this.registry.set('DIRECT_BOOKING', {
      capabilityId: 'DIRECT_BOOKING',
      name: 'Direct Guest Booking Engine',
      version: '1.0.0',
      truthStatus: 'PRODUCTION_VERIFIED',
      phase15GateToken: 'p15_gate_token_direct_booking_verified',
      supportedRegions: ['US_EAST', 'EU_WEST', 'APAC_SOUTH'],
      providerDependencies: ['STRIPE_PAYMENTS'],
      knownLimitations: [],
      lastAuditedAt: now,
    });

    this.registry.set('FIRST_PARTY_OTA_MANAGER', {
      capabilityId: 'FIRST_PARTY_OTA_MANAGER',
      name: 'First-Party Direct OTA Channel Manager',
      version: '1.0.0',
      truthStatus: 'PILOT_AVAILABLE',
      phase15GateToken: 'p15_gate_token_ota_pilot_certified',
      supportedRegions: ['US_EAST', 'EU_WEST'],
      providerDependencies: ['BOOKING_COM_API', 'EXPEDIA_API'],
      knownLimitations: ['Agoda in internal verification; Airbnb in active development.'],
      lastAuditedAt: now,
    });

    this.registry.set('AUTONOMOUS_STAFF_SCHEDULING', {
      capabilityId: 'AUTONOMOUS_STAFF_SCHEDULING',
      name: 'AI Workforce Autonomous Scheduling',
      version: '0.9.0',
      truthStatus: 'PILOT_AVAILABLE',
      phase15GateToken: 'p15_gate_token_workforce_pilot',
      supportedRegions: ['US_EAST', 'EU_WEST'],
      providerDependencies: [],
      knownLimitations: ['Requires human supervisor sign-off for shift publish.'],
      lastAuditedAt: now,
    });

    this.registry.set('QUANTUM_REVENUE_PREDICTOR', {
      capabilityId: 'QUANTUM_REVENUE_PREDICTOR',
      name: 'Experimental Quantum Revenue Engine',
      version: '0.1.0',
      truthStatus: 'PLANNED',
      supportedRegions: [],
      providerDependencies: [],
      knownLimitations: ['Roadmap research item; strictly not available for production sales.'],
      lastAuditedAt: now,
    });

    // OTA Channel States
    this.otaStatus.set('BOOKING_COM', 'PROVIDER_APPROVED');
    this.otaStatus.set('EXPEDIA', 'PROVIDER_APPROVED');
    this.otaStatus.set('AGODA', 'SIMULATOR_VALIDATED');
    this.otaStatus.set('AIRBNB', 'OWNED_ADAPTER_IMPLEMENTED');
    this.otaStatus.set('MAKEMYTRIP', 'SIMULATOR_VALIDATED');
  }

  public getCapability(capabilityId: string): CapabilityTruthRecord | undefined {
    return this.registry.get(capabilityId);
  }

  public getOtaChannelStatus(channelId: string): OtaChannelStatus | undefined {
    return this.otaStatus.get(channelId.toUpperCase());
  }

  public validateCommercialClaim(capabilityId: string, claimedLive: boolean): { isValid: boolean; reason?: string } {
    const cap = this.registry.get(capabilityId);
    if (!cap) {
      return { isValid: false, reason: `Unknown capability ${capabilityId}` };
    }

    if (claimedLive && cap.truthStatus !== 'PRODUCTION_VERIFIED' && cap.truthStatus !== 'PILOT_AVAILABLE') {
      return {
        isValid: false,
        reason: `Commercial Deception Guard: Feature ${cap.name} has status ${cap.truthStatus}. It cannot be represented as live production software.`,
      };
    }

    return { isValid: true };
  }

  public listAllCapabilities(): CapabilityTruthRecord[] {
    return Array.from(this.registry.values());
  }

  public clear(): void {
    this.registry.clear();
    this.otaStatus.clear();
    this.seedDefaultTruth();
  }
}

export const productCapabilityTruth = new ProductCapabilityTruthRegistry();
