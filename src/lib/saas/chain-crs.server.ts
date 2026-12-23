// AI HOTEL OS — PHASE 5 ULTIMATE V3
// Chain-wide Central Reservation System & Itinerary Saga Engine
// All monetary values in integer minor units (cents / paise)

import { DirectBookingEngine } from './direct-booking.server';
import { OperationsEventBus } from '../operations/events.server';

export interface ChainPropertyListing {
  propertyId: string;
  propertyName: string;
  destination: string;
  stars: number;
  availableRooms: Array<{
    roomTypeId: string;
    roomTypeName: string;
    nightlyRateCents: number;
    availableCount: number;
  }>;
}

export interface ChainSearchResult {
  exactMatches: ChainPropertyListing[];
  alternativeOffers: Array<ChainPropertyListing & { recommendationReason: string }>;
}

export interface ItineraryLeg {
  propertyId: string;
  roomTypeId: string;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  nightlyRateCents: number;
}

export interface ChainItinerary {
  id: string;
  organizationId: string;
  itineraryCode: string;
  guestName: string;
  guestEmail: string;
  status: 'PENDING' | 'CONFIRMED' | 'PARTIALLY_CONFIRMED' | 'FAILED' | 'CANCELLED';
  totalAmountCents: number;
  currency: string;
  legs: Array<{
    legId: string;
    propertyId: string;
    reservationId?: string;
    confirmationNumber?: string;
    roomTypeId: string;
    checkInDate: string;
    checkOutDate: string;
    amountCents: number;
    status: 'CONFIRMED' | 'FAILED';
    failureReason?: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export class ChainCrsService {
  private static propertiesCatalog: Map<string, { organizationId: string; name: string; destination: string; stars: number }> = new Map();
  private static itineraries: Map<string, ChainItinerary> = new Map();

  static registerProperty(property: { id: string; organizationId: string; name: string; destination: string; stars?: number }): void {
    this.propertiesCatalog.set(property.id, {
      organizationId: property.organizationId,
      name: property.name,
      destination: property.destination.toLowerCase().trim(),
      stars: property.stars ?? 5,
    });
  }

  static searchChain(params: {
    organizationId: string;
    destination: string;
    checkInDate: string;
    checkOutDate: string;
    preferredPropertyId?: string;
  }): ChainSearchResult {
    const dest = params.destination.toLowerCase().trim();
    const exactMatches: ChainPropertyListing[] = [];
    const alternativeOffers: Array<ChainPropertyListing & { recommendationReason: string }> = [];

    for (const [propId, prop] of this.propertiesCatalog.entries()) {
      if (prop.organizationId !== params.organizationId) continue;

      const avail = DirectBookingEngine.checkAvailability(propId, 'standard_room', params.checkInDate, params.checkOutDate);
      const isDestinationMatch = prop.destination.includes(dest) || dest.includes(prop.destination);
      const isPreferred = params.preferredPropertyId ? propId === params.preferredPropertyId : true;

      const listing: ChainPropertyListing = {
        propertyId: propId,
        propertyName: prop.name,
        destination: prop.destination,
        stars: prop.stars,
        availableRooms: [
          {
            roomTypeId: 'standard_room',
            roomTypeName: 'Standard Deluxe',
            nightlyRateCents: 15000,
            availableCount: avail.minAvailableCount,
          },
        ],
      };

      if (isDestinationMatch) {
        if (isPreferred && avail.isAvailable) {
          exactMatches.push(listing);
        } else if (isPreferred && !avail.isAvailable) {
          // If preferred hotel is sold out, look for alternative in same chain
          for (const [altId, altProp] of this.propertiesCatalog.entries()) {
            if (altId !== propId && altProp.organizationId === params.organizationId) {
              const altAvail = DirectBookingEngine.checkAvailability(altId, 'standard_room', params.checkInDate, params.checkOutDate);
              if (altAvail.isAvailable) {
                alternativeOffers.push({
                  propertyId: altId,
                  propertyName: altProp.name,
                  destination: altProp.destination,
                  stars: altProp.stars,
                  availableRooms: [
                    {
                      roomTypeId: 'standard_room',
                      roomTypeName: 'Executive Alternative',
                      nightlyRateCents: 16500,
                      availableCount: altAvail.minAvailableCount,
                    },
                  ],
                  recommendationReason: `Alternative available in ${altProp.destination} (${altProp.name}) as ${prop.name} is fully booked on requested dates.`,
                });
              }
            }
          }
        } else if (!params.preferredPropertyId && avail.isAvailable) {
          exactMatches.push(listing);
        }
      }
    }

    return { exactMatches, alternativeOffers };
  }

  /**
   * Executes multi-property itinerary booking saga.
   * If any property fails, overall itinerary truthfully reflects PARTIALLY_CONFIRMED.
   */
  static executeItinerarySaga(params: {
    organizationId: string;
    guestName: string;
    guestEmail: string;
    legs: ItineraryLeg[];
    idempotencyKey: string;
  }): ChainItinerary {
    const existing = Array.from(this.itineraries.values()).find((i) => i.id === params.idempotencyKey);
    if (existing) return existing;

    const itineraryId = params.idempotencyKey;
    const itineraryCode = `ITIN-${Date.now().toString().slice(-6)}`;
    const now = new Date().toISOString();

    let totalAmount = 0;
    const processedLegs: ChainItinerary['legs'] = [];
    let successCount = 0;

    for (let i = 0; i < params.legs.length; i++) {
      const leg = params.legs[i];
      const legId = `leg_${i + 1}`;

      try {
        // Attempt canonical quote and confirmation for this specific property
        const quote = DirectBookingEngine.createQuote({
          propertyId: leg.propertyId,
          roomTypeId: leg.roomTypeId,
          roomTypeName: leg.roomTypeName,
          ratePlanId: 'standard_rate',
          ratePlanName: 'Best Flexible',
          checkInDate: leg.checkInDate,
          checkOutDate: leg.checkOutDate,
          adults: 2,
          nightlyRateCents: leg.nightlyRateCents,
        });

        const confirmation = DirectBookingEngine.confirmBooking({
          quoteToken: quote.quoteToken,
          guestName: params.guestName,
          guestEmail: params.guestEmail,
          idempotencyKey: `${itineraryId}_leg_${i + 1}`,
        });

        totalAmount += quote.totalAmountCents;
        successCount++;

        processedLegs.push({
          legId,
          propertyId: leg.propertyId,
          reservationId: confirmation.reservationId,
          confirmationNumber: confirmation.confirmationNumber,
          roomTypeId: leg.roomTypeId,
          checkInDate: leg.checkInDate,
          checkOutDate: leg.checkOutDate,
          amountCents: quote.totalAmountCents,
          status: 'CONFIRMED',
        });
      } catch (err: any) {
        processedLegs.push({
          legId,
          propertyId: leg.propertyId,
          roomTypeId: leg.roomTypeId,
          checkInDate: leg.checkInDate,
          checkOutDate: leg.checkOutDate,
          amountCents: 0,
          status: 'FAILED',
          failureReason: err.message || 'Capacity lock failed at property CRS',
        });
      }
    }

    let overallStatus: ChainItinerary['status'] = 'CONFIRMED';
    if (successCount === 0) {
      overallStatus = 'FAILED';
    } else if (successCount < params.legs.length) {
      overallStatus = 'PARTIALLY_CONFIRMED';
    }

    const itinerary: ChainItinerary = {
      id: itineraryId,
      organizationId: params.organizationId,
      itineraryCode,
      guestName: params.guestName,
      guestEmail: params.guestEmail,
      status: overallStatus,
      totalAmountCents: totalAmount,
      currency: 'USD',
      legs: processedLegs,
      createdAt: now,
      updatedAt: now,
    };

    this.itineraries.set(itineraryId, itinerary);
    return itinerary;
  }

  static getItinerary(itineraryId: string): ChainItinerary | undefined {
    return this.itineraries.get(itineraryId);
  }

  static reset(): void {
    this.propertiesCatalog.clear();
    this.itineraries.clear();
  }
}
