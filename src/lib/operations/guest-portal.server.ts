/**
 * Guest Experience Portal & Room Service Service (Phase 4)
 * Manages tokenized guest sessions, room-service ordering, and in-stay service requests.
 */

import { RestaurantPosService, type PosMenuItem } from './restaurant-pos.server';
import { UnifiedFolioService } from './unified-folio.server';

export interface GuestSession {
  token: string;
  reservationId: string;
  guestId: string;
  guestName: string;
  roomNumber: string;
  propertyId: string;
  checkInDate: string;
  checkOutDate: string;
  expiresAt: string;
}

export interface GuestServiceRequest {
  id: string;
  reservationId: string;
  propertyId: string;
  roomNumber: string;
  category: 'HOUSEKEEPING' | 'MAINTENANCE' | 'CONCIERGE' | 'LUGGAGE' | 'WAKE_UP' | 'MINIBAR' | 'OTHER';
  title: string;
  description?: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
}

export class GuestPortalService {
  private static sessions: Map<string, GuestSession> = new Map();
  private static serviceRequests: Map<string, GuestServiceRequest> = new Map();

  /**
   * Generates a secure, short-lived session token for an authenticated guest.
   */
  static createGuestSession(params: {
    reservationId: string;
    guestId: string;
    guestName: string;
    roomNumber: string;
    propertyId: string;
    checkInDate: string;
    checkOutDate: string;
  }): GuestSession {
    const token = `gst_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    const expiresAt = new Date(`${params.checkOutDate}T12:00:00Z`).toISOString();

    const session: GuestSession = {
      token,
      reservationId: params.reservationId,
      guestId: params.guestId,
      guestName: params.guestName,
      roomNumber: params.roomNumber,
      propertyId: params.propertyId,
      checkInDate: params.checkInDate,
      checkOutDate: params.checkOutDate,
      expiresAt,
    };

    this.sessions.set(token, session);
    return session;
  }

  /**
   * Validates guest session token and prevents cross-stay access.
   */
  static validateGuestSession(token: string): GuestSession {
    const session = this.sessions.get(token);
    if (!session) {
      throw new Error('Unauthorized: Invalid or expired guest session.');
    }

    if (new Date() > new Date(session.expiresAt)) {
      this.sessions.delete(token);
      throw new Error('Guest session has expired following check-out.');
    }

    return session;
  }

  /**
   * Places an authenticated room-service order and posts charge to folio.
   */
  static submitRoomServiceOrder(params: {
    sessionToken: string;
    items: Array<{
      itemId: string;
      itemName: string;
      quantity: number;
      unitPriceCents: number;
      kitchenStation: PosMenuItem['kitchenStation'];
      modifiers?: Array<{ name: string; extraPriceCents: number }>;
      specialInstructions?: string;
    }>;
    idempotencyKey: string;
    isStayActive: boolean;
  }): { orderId: string; totalCents: number; folioChargeId: string } {
    const session = this.validateGuestSession(params.sessionToken);

    if (!params.isStayActive) {
      throw new Error('Room service denied: Stay is not currently checked-in.');
    }

    // 1. Create POS order for Room Service
    const { order } = RestaurantPosService.createOrder({
      propertyId: session.propertyId,
      outletId: 'outlet_rs_central',
      outletName: 'Central In-Room Dining',
      orderType: 'ROOM_SERVICE',
      reservationId: session.reservationId,
      roomNumber: session.roomNumber,
      lines: params.items,
      idempotencyKey: params.idempotencyKey,
      taxRatePct: 5.0, // 5% GST
      serviceChargePct: 0.0,
    });

    // 2. Post directly to Unified Folio
    const { charge } = UnifiedFolioService.postDepartmentCharge({
      reservationId: session.reservationId,
      category: 'ROOM_SERVICE',
      description: `In-Room Dining order #${order.id.slice(0, 8)} for Room ${session.roomNumber}`,
      amountCents: order.subtotalCents,
      taxCents: order.taxCents,
      sourceDepartment: 'IN_ROOM_DINING',
      sourceTransactionId: order.id,
      idempotencyKey: `folio_rs_${params.idempotencyKey}`,
      postedByStaffId: 'system_guest_portal',
    });

    // 3. Mark POS order as ROOM_CHARGED
    RestaurantPosService.applyPayment(order.id, 'ROOM_CHARGE', charge.id);

    // 4. Send KOT to kitchen
    RestaurantPosService.confirmAndSendToKitchen(order.id);

    return {
      orderId: order.id,
      totalCents: order.totalCents,
      folioChargeId: charge.id,
    };
  }

  /**
   * Submits a guest service request (towels, maintenance, wake up call, etc).
   */
  static submitServiceRequest(params: {
    sessionToken: string;
    category: GuestServiceRequest['category'];
    title: string;
    description?: string;
    priority?: GuestServiceRequest['priority'];
  }): GuestServiceRequest {
    const session = this.validateGuestSession(params.sessionToken);

    const reqId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const request: GuestServiceRequest = {
      id: reqId,
      reservationId: session.reservationId,
      propertyId: session.propertyId,
      roomNumber: session.roomNumber,
      category: params.category,
      title: params.title,
      description: params.description,
      priority: params.priority ?? 'NORMAL',
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };

    this.serviceRequests.set(reqId, request);
    return request;
  }

  /**
   * Lists requests for a reservation.
   */
  static getRequestsForReservation(reservationId: string): GuestServiceRequest[] {
    return Array.from(this.serviceRequests.values()).filter((r) => r.reservationId === reservationId);
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.sessions.clear();
    this.serviceRequests.clear();
  }
}
