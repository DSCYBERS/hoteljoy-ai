// AI HOTEL OS — PHASE 5 ULTIMATE V3
// B2B Travel Agency Distribution & Private Contract Engine
// All monetary values in integer minor units (cents / paise)

export interface AgencyContract {
  id: string;
  agencyId: string;
  propertyId: string;
  allocatedRoomsCount: number;
  privateNegotiatedRateCents: number;
  commissionPercentage: number;
  isPublicRate: boolean; // Must always be false for private B2B contracts
  validFrom: string;
  validTo: string;
}

export interface AgencyBookingRecord {
  id: string;
  agencyId: string;
  propertyId: string;
  reservationId: string;
  travelerName: string;
  amountCents: number;
  commissionCents: number;
  status: 'CONFIRMED' | 'MODIFIED' | 'CANCELLED';
  createdAt: string;
}

export class B2bAgencyDistributionService {
  private static contracts: Map<string, AgencyContract> = new Map();
  private static agencyBookings: Map<string, AgencyBookingRecord> = new Map();

  static createContract(contract: AgencyContract): AgencyContract {
    // Invariant: B2B contracted agency rates are confidential and never public by default
    contract.isPublicRate = false;
    this.contracts.set(contract.id, contract);
    return contract;
  }

  static getPrivateRate(agencyId: string, propertyId: string): AgencyContract | undefined {
    for (const c of this.contracts.values()) {
      if (c.agencyId === agencyId && c.propertyId === propertyId) {
        return c;
      }
    }
    return undefined;
  }

  static recordAgencyBooking(booking: {
    agencyId: string;
    propertyId: string;
    reservationId: string;
    travelerName: string;
    amountCents: number;
  }): AgencyBookingRecord {
    const contract = this.getPrivateRate(booking.agencyId, booking.propertyId);
    const commPct = contract?.commissionPercentage ?? 10;
    const commission = Math.round((booking.amountCents * commPct) / 100);

    const record: AgencyBookingRecord = {
      id: `abk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      agencyId: booking.agencyId,
      propertyId: booking.propertyId,
      reservationId: booking.reservationId,
      travelerName: booking.travelerName,
      amountCents: booking.amountCents,
      commissionCents: commission,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
    };

    this.agencyBookings.set(record.id, record);
    return record;
  }

  /**
   * Retrieves bookings strictly scoped to the requesting agency ID.
   * Invariant: Cross-agency booking access is rejected.
   */
  static listAgencyBookings(agencyId: string, requestingAgencyId: string): AgencyBookingRecord[] {
    if (agencyId !== requestingAgencyId) {
      throw new Error(`Security Violation: Agency '${requestingAgencyId}' cannot access confidential bookings of Agency '${agencyId}'`);
    }

    return Array.from(this.agencyBookings.values()).filter((b) => b.agencyId === agencyId);
  }

  static reset(): void {
    this.contracts.clear();
    this.agencyBookings.clear();
  }
}
