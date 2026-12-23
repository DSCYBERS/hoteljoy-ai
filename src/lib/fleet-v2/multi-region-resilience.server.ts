/**
 * Phase 16 V2: Multi-Region Operational Resilience & 5-Customer Synthetic Fleet
 * Simulates regional isolation, control plane outages, and end-to-end multi-hotel operations.
 */

export interface SyntheticHotelInstance {
  hotelCode: 'HOTEL_A' | 'HOTEL_B' | 'HOTEL_C' | 'HOTEL_D' | 'HOTEL_E';
  organizationId: string;
  propertyId: string;
  name: string;
  roomCount: number;
  profile: string;
  region: string;
  modulesEnabled: string[];
  otaApprovalStatus: 'APPROVED' | 'PENDING' | 'BLOCKED';
  liveReservationsAvailable: boolean;
}

class MultiRegionResilienceEngine {
  private centralControlPlaneOnline = true;
  private regionalDataPlanes = new Map<string, boolean>(); // region -> online

  constructor() {
    this.regionalDataPlanes.set('US_EAST', true);
    this.regionalDataPlanes.set('EU_WEST', true);
    this.regionalDataPlanes.set('APAC_SOUTH', true);
  }

  public setCentralControlPlaneStatus(online: boolean): void {
    this.centralControlPlaneOnline = online;
  }

  public isCanonicalBookingAvailable(propertyRegion: string): boolean {
    // Invariant: Even if central control plane is DOWN, regional booking remains available
    const regionalOnline = this.regionalDataPlanes.get(propertyRegion) ?? true;
    return regionalOnline;
  }

  public initializeFiveCustomerFleet(): Map<string, SyntheticHotelInstance> {
    const fleet = new Map<string, SyntheticHotelInstance>();

    fleet.set('HOTEL_A', {
      hotelCode: 'HOTEL_A',
      organizationId: 'org_hotel_a',
      propertyId: 'prop_hotel_a',
      name: 'The Independent Boutique Hotel (80 Rooms)',
      roomCount: 80,
      profile: 'PMS + Direct Booking',
      region: 'US_EAST',
      modulesEnabled: ['PMS', 'DIRECT_BOOKING'],
      otaApprovalStatus: 'APPROVED',
      liveReservationsAvailable: true,
    });

    fleet.set('HOTEL_B', {
      hotelCode: 'HOTEL_B',
      organizationId: 'org_hotel_b',
      propertyId: 'prop_hotel_b',
      name: 'Grand Horizon Three-Property Group',
      roomCount: 350,
      profile: 'OTA + Finance + Group Reporting',
      region: 'EU_WEST',
      modulesEnabled: ['PMS', 'OTA_ARI', 'FINANCE', 'GROUP_REPORTING'],
      otaApprovalStatus: 'APPROVED',
      liveReservationsAvailable: true,
    });

    fleet.set('HOTEL_C', {
      hotelCode: 'HOTEL_C',
      organizationId: 'org_hotel_c',
      propertyId: 'prop_hotel_c',
      name: 'Sapphire Bay Resort (200 Rooms)',
      roomCount: 200,
      profile: 'POS + Guest Services + Workforce',
      region: 'US_EAST',
      modulesEnabled: ['PMS', 'POS', 'GUEST_SERVICES', 'WORKFORCE'],
      otaApprovalStatus: 'APPROVED',
      liveReservationsAvailable: true,
    });

    fleet.set('HOTEL_D', {
      hotelCode: 'HOTEL_D',
      organizationId: 'org_hotel_d',
      propertyId: 'prop_hotel_d',
      name: 'Mirage Airport Suites (New Implementation)',
      roomCount: 120,
      profile: 'Implementation Staging - OTA Approval Pending',
      region: 'APAC_SOUTH',
      modulesEnabled: ['PMS'],
      otaApprovalStatus: 'PENDING',
      liveReservationsAvailable: true, // Internal PMS works, live OTA blocked
    });

    fleet.set('HOTEL_E', {
      hotelCode: 'HOTEL_E',
      organizationId: 'org_hotel_e',
      propertyId: 'prop_hotel_e',
      name: 'Pacific Palm Chalet (Controlled Pilot)',
      roomCount: 45,
      profile: 'Release & Recovery Canary Testing',
      region: 'US_EAST',
      modulesEnabled: ['PMS', 'DIRECT_BOOKING', 'AI_AGENTS'],
      otaApprovalStatus: 'APPROVED',
      liveReservationsAvailable: true,
    });

    return fleet;
  }

  public reset(): void {
    this.centralControlPlaneOnline = true;
  }
}

export const multiRegionResilienceEngine = new MultiRegionResilienceEngine();
