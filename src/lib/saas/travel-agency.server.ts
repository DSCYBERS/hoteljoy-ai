// AI HOTEL OS - PHASE 5
// Travel Agency & B2B Partner Portal Service
// All monetary values in integer minor units (cents / paise)

export interface TravelAgency {
  id: string;
  organization_id: string;
  agency_name: string;
  iata_number: string;
  contact_person: string;
  contact_email: string;
  commission_percentage: number; // e.g. 10 for 10%
  payout_details: {
    bank_name: string;
    account_number: string;
    swift_bic?: string;
    routing_number?: string;
  };
  is_approved: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AgencyBookingAttribution {
  id: string;
  agency_id: string;
  reservation_id: string;
  booking_amount: number; // minor units
  commission_amount: number; // minor units
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REVERSED';
  created_at: string;
}

export interface AgencyStatement {
  agency_id: string;
  period: string; // e.g. "2026-11"
  total_bookings: number;
  total_booking_volume: number; // minor units
  total_commission: number; // minor units
  status: 'UNPAID' | 'SETTLED';
  attributions: AgencyBookingAttribution[];
}

export class TravelAgencyService {
  private static agencies = new Map<string, TravelAgency>();
  private static attributions = new Map<string, AgencyBookingAttribution>();

  public static validateIATA(iataNumber: string): boolean {
    const cleaned = iataNumber.replace(/\s+/g, '');
    return /^\d{7,8}$/.test(cleaned);
  }

  public static registerAgency(params: {
    organizationId: string;
    agencyName: string;
    iataNumber: string;
    contactPerson: string;
    contactEmail: string;
    commissionPercentage?: number;
    payoutDetails: {
      bankName: string;
      accountNumber: string;
      swiftBic?: string;
      routingNumber?: string;
    };
  }): TravelAgency {
    if (!this.validateIATA(params.iataNumber)) {
      throw new Error(`Invalid IATA number format: ${params.iataNumber}. Must be 7-8 numeric digits.`);
    }

    const id = `ta_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const agency: TravelAgency = {
      id,
      organization_id: params.organizationId,
      agency_name: params.agencyName,
      iata_number: params.iataNumber.replace(/\s+/g, ''),
      contact_person: params.contactPerson,
      contact_email: params.contactEmail,
      commission_percentage: params.commissionPercentage ?? 10,
      payout_details: {
        bank_name: params.payoutDetails.bankName,
        account_number: params.payoutDetails.accountNumber,
        swift_bic: params.payoutDetails.swiftBic,
        routing_number: params.payoutDetails.routingNumber,
      },
      is_approved: false,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    this.agencies.set(id, agency);
    return agency;
  }

  public static approveAgency(id: string): TravelAgency {
    const agency = this.agencies.get(id);
    if (!agency) throw new Error('Travel agency not found');
    agency.is_approved = true;
    agency.updated_at = new Date().toISOString();
    return agency;
  }

  public static attributeBooking(params: {
    agencyId: string;
    reservationId: string;
    bookingAmount: number; // minor units
  }): AgencyBookingAttribution {
    const agency = this.agencies.get(params.agencyId);
    if (!agency || !agency.is_active || !agency.is_approved) {
      throw new Error('Agency is inactive or not approved for commission attribution');
    }

    const commissionAmount = Math.round((params.bookingAmount * agency.commission_percentage) / 100);
    const id = `attr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const attr: AgencyBookingAttribution = {
      id,
      agency_id: agency.id,
      reservation_id: params.reservationId,
      booking_amount: params.bookingAmount,
      commission_amount: commissionAmount,
      status: 'PENDING',
      created_at: new Date().toISOString(),
    };
    this.attributions.set(id, attr);
    return attr;
  }

  public static reverseCommission(reservationId: string, reason: string): boolean {
    for (const attr of this.attributions.values()) {
      if (attr.reservation_id === reservationId && attr.status !== 'REVERSED') {
        attr.status = 'REVERSED';
        return true;
      }
    }
    return false;
  }

  public static generateStatement(agencyId: string, period: string): AgencyStatement {
    const agency = this.agencies.get(agencyId);
    if (!agency) throw new Error('Agency not found');

    const relevant = Array.from(this.attributions.values()).filter(
      attr => attr.agency_id === agencyId && attr.created_at.startsWith(period) && attr.status !== 'REVERSED'
    );

    const totalVolume = relevant.reduce((sum, a) => sum + a.booking_amount, 0);
    const totalCommission = relevant.reduce((sum, a) => sum + a.commission_amount, 0);

    return {
      agency_id: agencyId,
      period,
      total_bookings: relevant.length,
      total_booking_volume: totalVolume,
      total_commission: totalCommission,
      status: 'UNPAID',
      attributions: relevant,
    };
  }

  public static listAgencies(organizationId: string): TravelAgency[] {
    return Array.from(this.agencies.values()).filter(a => a.organization_id === organizationId);
  }

  public static findByIata(iataNumber: string): TravelAgency | undefined {
    const cleaned = iataNumber.replace(/\s+/g, '');
    for (const a of this.agencies.values()) {
      if (a.iata_number === cleaned) return a;
    }
    return undefined;
  }

  public static clear(): void {
    this.agencies.clear();
    this.attributions.clear();
  }
}
