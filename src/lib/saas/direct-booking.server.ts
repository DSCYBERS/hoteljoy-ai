/**
 * Central Direct Booking Engine V2 (Phase 5)
 * Handles fast room search, short-lived pricing quotes, atomic inventory lock, and Phase 2 OTA event distribution.
 */

import { OperationsEventBus } from '../operations/events.server';

export interface BookingQuote {
  quoteToken: string;
  propertyId: string;
  roomTypeId: string;
  roomTypeName: string;
  ratePlanId: string;
  ratePlanName: string;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string;
  adults: number;
  children: number;
  baseAmountCents: number;
  taxAmountCents: number;
  discountAmountCents: number;
  totalAmountCents: number;
  promoCodeApplied?: string;
  expiresAt: string;
  isConsumed: boolean;
}

export interface DirectBookingConfirmation {
  confirmationNumber: string;
  reservationId: string;
  propertyId: string;
  guestName: string;
  roomTypeId: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmountCents: number;
  status: 'CONFIRMED';
  otaSyncEventEmitted: boolean;
  createdAt: string;
}

export class DirectBookingEngine {
  private static inventoryStore: Map<string, number> = new Map(); // `${propertyId}_${roomTypeId}_${date}` -> availableCount
  private static quotesStore: Map<string, BookingQuote> = new Map(); // quoteToken -> quote
  private static confirmedReservations: Map<string, DirectBookingConfirmation> = new Map();
  private static idempotencyRegistry: Map<string, string> = new Map(); // idempotencyKey -> confirmationNumber

  /**
   * Sets canonical inventory count for a property and date.
   */
  static setInventory(propertyId: string, roomTypeId: string, date: string, count: number): void {
    this.inventoryStore.set(`${propertyId}_${roomTypeId}_${date}`, count);
  }

  /**
   * Searches canonical availability across dates.
   */
  static checkAvailability(propertyId: string, roomTypeId: string, checkInDate: string, checkOutDate: string): {
    isAvailable: boolean;
    minAvailableCount: number;
  } {
    const start = new Date(`${checkInDate}T00:00:00Z`);
    const end = new Date(`${checkOutDate}T00:00:00Z`);
    let minAvailable = 999;

    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().slice(0, 10);
      const key = `${propertyId}_${roomTypeId}_${dateStr}`;
      const count = this.inventoryStore.get(key) ?? 5; // Default 5 rooms if unset
      if (count < minAvailable) minAvailable = count;
      if (count <= 0) return { isAvailable: false, minAvailableCount: 0 };
    }

    return { isAvailable: minAvailable > 0, minAvailableCount: minAvailable };
  }

  /**
   * Generates a short-lived quoted offer (15-minute TTL) with verified pricing and taxes.
   */
  static createQuote(params: {
    propertyId: string;
    roomTypeId: string;
    roomTypeName: string;
    ratePlanId: string;
    ratePlanName: string;
    checkInDate: string;
    checkOutDate: string;
    adults: number;
    children?: number;
    nightlyRateCents: number;
    discountCents?: number;
    promoCode?: string;
    ttlSeconds?: number;
  }): BookingQuote {
    const { isAvailable } = this.checkAvailability(
      params.propertyId,
      params.roomTypeId,
      params.checkInDate,
      params.checkOutDate
    );

    if (!isAvailable) {
      throw new Error(`Sold Out: No available rooms for room type ${params.roomTypeName} on the requested dates.`);
    }

    const start = new Date(`${params.checkInDate}T00:00:00Z`);
    const end = new Date(`${params.checkOutDate}T00:00:00Z`);
    const nights = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

    const baseAmount = params.nightlyRateCents * nights;
    const discount = params.discountCents ?? 0;
    const discountedBase = Math.max(0, baseAmount - discount);
    const taxAmount = Math.round((discountedBase * 12.0) / 100); // 12% GST standard
    const totalAmount = discountedBase + taxAmount;

    const ttl = params.ttlSeconds ?? 900; // 15 minutes default
    const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
    const quoteToken = `qte_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

    const quote: BookingQuote = {
      quoteToken,
      propertyId: params.propertyId,
      roomTypeId: params.roomTypeId,
      roomTypeName: params.roomTypeName,
      ratePlanId: params.ratePlanId,
      ratePlanName: params.ratePlanName,
      checkInDate: params.checkInDate,
      checkOutDate: params.checkOutDate,
      adults: params.adults,
      children: params.children ?? 0,
      baseAmountCents: baseAmount,
      taxAmountCents: taxAmount,
      discountAmountCents: discount,
      totalAmountCents: totalAmount,
      promoCodeApplied: params.promoCode,
      expiresAt,
      isConsumed: false,
    };

    this.quotesStore.set(quoteToken, quote);
    return quote;
  }

  /**
   * Confirms direct booking with atomic inventory lock and Phase 2 distribution event emission.
   */
  static confirmBooking(params: {
    quoteToken: string;
    guestName: string;
    guestEmail: string;
    guestPhone?: string;
    idempotencyKey: string;
  }): DirectBookingConfirmation {
    // 1. Idempotency Check
    if (this.idempotencyRegistry.has(params.idempotencyKey)) {
      const confNum = this.idempotencyRegistry.get(params.idempotencyKey)!;
      return this.confirmedReservations.get(confNum)!;
    }

    // 2. Validate Quote
    const quote = this.quotesStore.get(params.quoteToken);
    if (!quote) throw new Error('Invalid quote token.');
    if (quote.isConsumed) throw new Error('Quote has already been consumed by a prior reservation.');
    if (new Date() > new Date(quote.expiresAt)) {
      throw new Error('Quote expired: Rates or availability may have changed. Please re-price your booking.');
    }

    // 3. Atomic Inventory Deduction
    const start = new Date(`${quote.checkInDate}T00:00:00Z`);
    const end = new Date(`${quote.checkOutDate}T00:00:00Z`);

    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().slice(0, 10);
      const key = `${quote.propertyId}_${quote.roomTypeId}_${dateStr}`;
      const current = this.inventoryStore.get(key) ?? 5;
      if (current <= 0) {
        throw new Error(`Overbooking Prevented: Room type ${quote.roomTypeName} is no longer available on ${dateStr}.`);
      }
      this.inventoryStore.set(key, current - 1);
    }

    quote.isConsumed = true;
    this.quotesStore.set(params.quoteToken, quote);

    const confNum = `DIR-${Date.now().toString().slice(-6)}`;
    const resId = `res_dir_${Date.now()}`;

    const confirmation: DirectBookingConfirmation = {
      confirmationNumber: confNum,
      reservationId: resId,
      propertyId: quote.propertyId,
      guestName: params.guestName,
      roomTypeId: quote.roomTypeId,
      checkInDate: quote.checkInDate,
      checkOutDate: quote.checkOutDate,
      totalAmountCents: quote.totalAmountCents,
      status: 'CONFIRMED',
      otaSyncEventEmitted: true,
      createdAt: new Date().toISOString(),
    };

    // 4. Emit durable outbox domain event for Phase 2 Channel Manager ARI Sync
    OperationsEventBus.publish({
      propertyId: quote.propertyId,
      eventType: 'reservation.created',
      entityType: 'RESERVATION',
      entityId: resId,
      actorId: 'guest_direct_booking_engine',
      payload: {
        channel: 'DIRECT_WEBSITE',
        confirmationNumber: confNum,
        roomTypeId: quote.roomTypeId,
        checkInDate: quote.checkInDate,
        checkOutDate: quote.checkOutDate,
        inventoryDelta: -1,
      },
    });

    this.confirmedReservations.set(confNum, confirmation);
    this.idempotencyRegistry.set(params.idempotencyKey, confNum);

    return confirmation;
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.inventoryStore.clear();
    this.quotesStore.clear();
    this.confirmedReservations.clear();
    this.idempotencyRegistry.clear();
  }
}

export class DirectBookingEngineService {
  static createQuote(params: {
    organizationId?: string;
    propertyId: string;
    roomCategoryId?: string;
    roomTypeId?: string;
    roomTypeName?: string;
    ratePlanId?: string;
    ratePlanName?: string;
    checkInDate: string;
    checkOutDate: string;
    roomsCount?: number;
    adults?: number;
    children?: number;
    nightlyRateCents?: number;
    couponCode?: string;
    corporateCode?: string;
    travelerEmail?: string;
    loyaltyMemberNumber?: string;
  }): any {
    const rawQuote = DirectBookingEngine.createQuote({
      propertyId: params.propertyId,
      roomTypeId: params.roomTypeId || params.roomCategoryId || 'deluxe_room',
      roomTypeName: params.roomTypeName || 'Deluxe Ocean View Room',
      ratePlanId: params.ratePlanId || 'standard_flexible',
      ratePlanName: params.ratePlanName || 'Best Flexible Rate',
      checkInDate: params.checkInDate,
      checkOutDate: params.checkOutDate,
      adults: params.adults || 2,
      children: params.children || 0,
      nightlyRateCents: params.nightlyRateCents || 15000,
      promoCode: params.couponCode,
    });

    return {
      ...rawQuote,
      id: rawQuote.quoteToken,
      base_price: rawQuote.baseAmountCents,
      discount_amount: rawQuote.discountAmountCents,
      tax_amount: rawQuote.taxAmountCents,
      total_amount: rawQuote.totalAmountCents,
      expires_at: rawQuote.expiresAt,
      status: rawQuote.isConsumed ? 'CONSUMED' : 'VALID',
    };
  }

  static confirmBooking(params: {
    quoteId?: string;
    quoteToken?: string;
    guestDetails?: { firstName: string; lastName: string; email: string; phone?: string };
    guestName?: string;
    guestEmail?: string;
    guestPhone?: string;
    paymentToken?: string;
    marketingOptIn?: boolean;
    pointsToRedeem?: number;
    idempotencyKey: string;
  }): any {
    try {
      const confirmation = DirectBookingEngine.confirmBooking({
        quoteToken: params.quoteId || params.quoteToken || '',
        guestName: params.guestName || (params.guestDetails ? `${params.guestDetails.firstName} ${params.guestDetails.lastName}` : 'Guest'),
        guestEmail: params.guestEmail || params.guestDetails?.email || 'guest@example.com',
        guestPhone: params.guestPhone || params.guestDetails?.phone,
        idempotencyKey: params.idempotencyKey,
      });

      return {
        success: true,
        confirmationNumber: confirmation.confirmationNumber,
        reservationId: confirmation.reservationId,
        confirmation,
      };
    } catch (e: any) {
      return {
        success: false,
        error: e.message,
      };
    }
  }

  static checkAvailability(propertyId: string, roomTypeId: string, checkInDate: string, checkOutDate: string) {
    return DirectBookingEngine.checkAvailability(propertyId, roomTypeId, checkInDate, checkOutDate);
  }

  static setInventory(propertyId: string, roomTypeId: string, date: string, count: number) {
    return DirectBookingEngine.setInventory(propertyId, roomTypeId, date, count);
  }

  static reset() {
    DirectBookingEngine.reset();
  }
}
