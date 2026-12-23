/**
 * Advanced Front Desk Operations Service (Phase 4)
 * Handles check-in validation, checkout policies, folio settlement checks, and turnover events.
 */

import { RoomStateEngine, type PhysicalRoomState } from './room-state.server';

export interface FrontDeskReservation {
  id: string;
  propertyId: string;
  guestId: string;
  guestName: string;
  roomTypeId: string;
  assignedRoomId?: string | null;
  status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
  checkInDate: string;
  checkOutDate: string;
  unsettledFolioBalanceCents: number;
  isCorporateBillingAuthorized?: boolean;
}

export interface CheckInResult {
  success: boolean;
  reservationId: string;
  roomId: string;
  roomState: PhysicalRoomState;
  message: string;
  keyCardStatus: 'ISSUED' | 'NOT_ISSUED';
}

export interface CheckOutResult {
  success: boolean;
  reservationId: string;
  roomId: string;
  roomState: PhysicalRoomState;
  turnoverEventEmitted: boolean;
  message: string;
}

export class FrontDeskService {
  /**
   * Validates and executes guest check-in with strict room readiness checks.
   */
  static processCheckIn(params: {
    reservation: FrontDeskReservation;
    room: PhysicalRoomState;
    guestVerified: boolean;
    issueKeyCard?: boolean;
    policy?: { requireSupervisorInspection: boolean };
  }): CheckInResult {
    const { reservation, room, guestVerified, issueKeyCard } = params;

    // 0. Idempotency Check: Already checked-in to this room
    if (room.occupancy === 'OCCUPIED' && room.assignedReservationId === reservation.id) {
      return {
        success: true,
        reservationId: reservation.id,
        roomId: room.roomId,
        roomState: room,
        message: `Guest ${reservation.guestName} is already checked into Room ${room.roomNumber}.`,
        keyCardStatus: issueKeyCard ? 'ISSUED' : 'NOT_ISSUED',
      };
    }

    // 1. Verify Guest Identity
    if (!guestVerified) {
      throw new Error('Check-in denied: Guest identity must be verified according to property compliance regulations.');
    }

    // 2. Verify Reservation Status
    if (reservation.status !== 'confirmed') {
      throw new Error(`Check-in denied: Reservation is currently in '${reservation.status}' state (must be 'confirmed').`);
    }

    // 3. Verify Physical Room Readiness
    const readiness = RoomStateEngine.evaluateReadiness(room, reservation.id, params.policy);
    if (!readiness.isReady) {
      throw new Error(`Check-in denied: Room ${room.roomNumber} is not ready. Blockers: ${readiness.blockers.join(' ')}`);
    }

    // 4. Transition Room to OCCUPIED and ASSIGNED
    const updatedRoom: PhysicalRoomState = {
      ...room,
      occupancy: 'OCCUPIED',
      assignment: 'ASSIGNED',
      assignedReservationId: reservation.id,
      version: room.version + 1,
    };

    return {
      success: true,
      reservationId: reservation.id,
      roomId: room.roomId,
      roomState: updatedRoom,
      message: `Guest ${reservation.guestName} successfully checked into Room ${room.roomNumber}.`,
      keyCardStatus: issueKeyCard ? 'ISSUED' : 'NOT_ISSUED',
    };
  }

  /**
   * Validates and executes guest checkout with folio balance enforcement and housekeeping turnover.
   */
  static processCheckOut(params: {
    reservation: FrontDeskReservation;
    room: PhysicalRoomState;
    forceOverrideUnsettledBalance?: boolean;
    authorizedByUserId?: string;
  }): CheckOutResult {
    const { reservation, room, forceOverrideUnsettledBalance } = params;

    // 1. Verify Reservation Status
    if (reservation.status !== 'checked_in') {
      throw new Error(`Checkout denied: Reservation is in '${reservation.status}' state (must be 'checked_in').`);
    }

    // 2. Evaluate Folio Balances
    if (reservation.unsettledFolioBalanceCents > 0 && !reservation.isCorporateBillingAuthorized && !forceOverrideUnsettledBalance) {
      throw new Error(
        `Checkout blocked: Outstanding folio balance of ₹${(reservation.unsettledFolioBalanceCents / 100).toFixed(2)} must be settled prior to departure.`
      );
    }

    // 3. Process Turnover on Physical Room (transitions to VACANT and DIRTY)
    const turnoverRoom = RoomStateEngine.processCheckoutTurnover(room);

    return {
      success: true,
      reservationId: reservation.id,
      roomId: room.roomId,
      roomState: turnoverRoom,
      turnoverEventEmitted: true,
      message: `Guest ${reservation.guestName} checked out successfully. Room ${room.roomNumber} marked DIRTY and queued for housekeeping turnover.`,
    };
  }
}
