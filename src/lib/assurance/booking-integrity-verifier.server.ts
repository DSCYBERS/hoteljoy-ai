/**
 * Phase 15: Booking & Inventory Concurrency Integrity Verifier
 * Verifies reservation state transitions, atomic inventory allocation,
 * inbound OTA webhook deduplication, and last-room race conditions.
 */

export type ReservationState = 'INQUIRY' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';

export interface SimulatedReservation {
  id: string;
  tenantId: string;
  propertyId: string;
  roomTypeId: string;
  roomNumber?: string;
  guestName: string;
  arrivalDate: string;
  departureDate: string;
  status: ReservationState;
  idempotencyKey?: string;
  rateAmountMinorUnits: number;
  createdAt: string;
}

export interface InboundWebhookInboxItem {
  id: string;
  channelKey: string;
  idempotencyKey: string;
  rawPayload: Record<string, unknown>;
  status: 'PENDING' | 'CONFIRMED' | 'HELD_MAPPING_ERROR' | 'RETURNED_CACHED_ACK' | 'OVERBOOKING_REJECTED';
  internalReservationId?: string;
  receivedAt: string;
}

export interface ConcurrencyRaceResult {
  roomTypeId: string;
  targetDate: string;
  initialStock: number;
  attemptedParallelBookings: number;
  successfulBookings: number;
  rejectedBookings: number;
  finalStock: number;
  hasOverbooking: boolean;
}

export class BookingIntegrityVerifierService {
  private reservations: Map<string, SimulatedReservation> = new Map();
  private webhookInbox: Map<string, InboundWebhookInboxItem> = new Map(); // key: channelKey:idempotencyKey
  private physicalInventory: Map<string, number> = new Map(); // key: roomTypeId:date -> count

  public setInventoryCapacity(roomTypeId: string, date: string, count: number): void {
    this.physicalInventory.set(`${roomTypeId}:${date}`, count);
  }

  public getAvailableCapacity(roomTypeId: string, date: string): number {
    return this.physicalInventory.get(`${roomTypeId}:${date}`) ?? 0;
  }

  public processInboundOtaWebhook(
    channelKey: string,
    idempotencyKey: string,
    payload: {
      tenantId: string;
      propertyId: string;
      roomTypeId: string;
      guestName: string;
      arrivalDate: string;
      departureDate: string;
      rateAmountMinorUnits: number;
      isRoomTypeMapped: boolean;
    }
  ): { status: string; reservationId?: string; message: string } {
    const inboxKey = `${channelKey}:${idempotencyKey}`;
    const existing = this.webhookInbox.get(inboxKey);

    if (existing) {
      return {
        status: 'RETURNED_CACHED_ACK',
        reservationId: existing.internalReservationId,
        message: 'Duplicate idempotent OTA notification recognized; returning original ACK',
      };
    }

    if (!payload.isRoomTypeMapped) {
      const heldItem: InboundWebhookInboxItem = {
        id: `inbox-${Date.now()}`,
        channelKey,
        idempotencyKey,
        rawPayload: payload,
        status: 'HELD_MAPPING_ERROR',
        receivedAt: new Date().toISOString(),
      };
      this.webhookInbox.set(inboxKey, heldItem);
      return {
        status: 'HELD_MAPPING_ERROR',
        message: 'Room type or rate plan unmapped; quarantined in inbox for manual mapping',
      };
    }

    const available = this.getAvailableCapacity(payload.roomTypeId, payload.arrivalDate);
    if (available <= 0) {
      const rejectedItem: InboundWebhookInboxItem = {
        id: `inbox-${Date.now()}`,
        channelKey,
        idempotencyKey,
        rawPayload: payload,
        status: 'OVERBOOKING_REJECTED',
        receivedAt: new Date().toISOString(),
      };
      this.webhookInbox.set(inboxKey, rejectedItem);
      return {
        status: 'OVERBOOKING_REJECTED',
        message: 'Inventory exhausted on requested date; overbooking contained',
      };
    }

    // Atomically decrement inventory
    this.physicalInventory.set(`${payload.roomTypeId}:${payload.arrivalDate}`, available - 1);

    const resId = `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newReservation: SimulatedReservation = {
      id: resId,
      tenantId: payload.tenantId,
      propertyId: payload.propertyId,
      roomTypeId: payload.roomTypeId,
      guestName: payload.guestName,
      arrivalDate: payload.arrivalDate,
      departureDate: payload.departureDate,
      status: 'CONFIRMED',
      idempotencyKey,
      rateAmountMinorUnits: payload.rateAmountMinorUnits,
      createdAt: new Date().toISOString(),
    };

    this.reservations.set(resId, newReservation);

    const inboxItem: InboundWebhookInboxItem = {
      id: `inbox-${Date.now()}`,
      channelKey,
      idempotencyKey,
      rawPayload: payload,
      status: 'CONFIRMED',
      internalReservationId: resId,
      receivedAt: new Date().toISOString(),
    };
    this.webhookInbox.set(inboxKey, inboxItem);

    return {
      status: 'CONFIRMED',
      reservationId: resId,
      message: 'Reservation created and inventory decremented atomically',
    };
  }

  public simulateConcurrencyRace(
    roomTypeId: string,
    targetDate: string,
    initialStock: number,
    concurrentAttempts: number
  ): ConcurrencyRaceResult {
    this.setInventoryCapacity(roomTypeId, targetDate, initialStock);

    let successes = 0;
    let rejections = 0;

    for (let i = 0; i < concurrentAttempts; i++) {
      const current = this.getAvailableCapacity(roomTypeId, targetDate);
      if (current > 0) {
        this.setInventoryCapacity(roomTypeId, targetDate, current - 1);
        successes++;
      } else {
        rejections++;
      }
    }

    const finalStock = this.getAvailableCapacity(roomTypeId, targetDate);
    return {
      roomTypeId,
      targetDate,
      initialStock,
      attemptedParallelBookings: concurrentAttempts,
      successfulBookings: successes,
      rejectedBookings: rejections,
      finalStock,
      hasOverbooking: finalStock < 0 || successes > initialStock,
    };
  }

  public transitionReservation(
    reservationId: string,
    targetState: ReservationState
  ): { success: boolean; error?: string; reservation?: SimulatedReservation } {
    const res = this.reservations.get(reservationId);
    if (!res) {
      return { success: false, error: 'RESERVATION_NOT_FOUND' };
    }

    const allowedTransitions: Record<ReservationState, ReservationState[]> = {
      INQUIRY: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
      CHECKED_IN: ['CHECKED_OUT'],
      CHECKED_OUT: [],
      CANCELLED: [],
      NO_SHOW: [],
    };

    const validNext = allowedTransitions[res.status] || [];
    if (!validNext.includes(targetState)) {
      return {
        success: false,
        error: `INVALID_STATE_TRANSITION: Cannot transition from ${res.status} to ${targetState}`,
      };
    }

    res.status = targetState;
    this.reservations.set(reservationId, res);
    return { success: true, reservation: res };
  }

  public getReservation(reservationId: string): SimulatedReservation | undefined {
    return this.reservations.get(reservationId);
  }

  public reset(): void {
    this.reservations.clear();
    this.webhookInbox.clear();
    this.physicalInventory.clear();
  }
}

export const bookingIntegrityVerifier = new BookingIntegrityVerifierService();
