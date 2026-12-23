/**
 * Banquet & Event Operations Service (Phase 4 Enterprise)
 * Manages event venues, banquet event orders (BEO), scheduling conflict checks, and master billing.
 */

export interface BanquetVenue {
  id: string;
  propertyId: string;
  name: string; // e.g. "Grand Ballroom", "Lotus Terrace"
  maxCapacity: number;
  hourlyRentalCents: number;
  isAvailable: boolean;
}

export interface BanquetEventOrder {
  id: string;
  propertyId: string;
  venueId: string;
  venueName: string;
  eventTitle: string;
  clientName: string;
  clientPhone?: string;
  corporateCompanyId?: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  expectedAttendees: number;
  setupType: 'ROUND_TABLES' | 'THEATRE' | 'CLASSROOM' | 'COCKTAIL';
  cateringPackageName: string;
  totalAmountCents: number;
  depositPaidCents: number;
  status: 'DRAFT' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  masterFolioId?: string;
  createdAt: string;
}

export class BanquetOperationsService {
  private static venues: Map<string, BanquetVenue> = new Map();
  private static eventOrders: Map<string, BanquetEventOrder> = new Map();

  /**
   * Registers a banquet venue.
   */
  static registerVenue(venue: BanquetVenue): BanquetVenue {
    this.venues.set(venue.id, venue);
    return venue;
  }

  /**
   * Books a banquet event with strict date/time collision prevention.
   */
  static createEventOrder(params: Omit<BanquetEventOrder, 'id' | 'createdAt' | 'status'>): BanquetEventOrder {
    const venue = this.venues.get(params.venueId);
    if (!venue) throw new Error(`Banquet venue ${params.venueId} not found.`);

    if (params.expectedAttendees > venue.maxCapacity) {
      throw new Error(`Attendee count (${params.expectedAttendees}) exceeds venue capacity (${venue.maxCapacity}).`);
    }

    // Collision check: overlapping time on the same date for the same venue
    const existingEvents = Array.from(this.eventOrders.values()).filter(
      (e) => e.venueId === params.venueId && e.eventDate === params.eventDate && e.status !== 'CANCELLED'
    );

    const hasCollision = existingEvents.some((e) => {
      return (
        (params.startTime >= e.startTime && params.startTime < e.endTime) ||
        (params.endTime > e.startTime && params.endTime <= e.endTime) ||
        (params.startTime <= e.startTime && params.endTime >= e.endTime)
      );
    });

    if (hasCollision) {
      throw new Error(`Venue collision: ${venue.name} is already booked for the requested time slot on ${params.eventDate}.`);
    }

    const id = `beo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const eventOrder: BanquetEventOrder = {
      id,
      ...params,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
    };

    this.eventOrders.set(id, eventOrder);
    return eventOrder;
  }

  /**
   * Lists event bookings for a property and date.
   */
  static getEvents(propertyId: string, date?: string): BanquetEventOrder[] {
    const all = Array.from(this.eventOrders.values()).filter((e) => e.propertyId === propertyId);
    if (!date) return all;
    return all.filter((e) => e.eventDate === date);
  }

  static listOrders(propertyId: string): BanquetEventOrder[] {
    return Array.from(this.eventOrders.values()).filter((e) => e.propertyId === propertyId);
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.venues.clear();
    this.eventOrders.clear();
  }
}
