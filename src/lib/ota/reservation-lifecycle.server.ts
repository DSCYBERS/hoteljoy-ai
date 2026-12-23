// Reservation Lifecycle & Change Management Engine — Phase 2.2
// Handles complex OTA events, date modifications, partial cancellations, sequence versioning, and conflict alerts.

export type OtaReservationAction =
  | "NEW_BOOKING"
  | "MODIFICATION_DATES"
  | "MODIFICATION_ROOM_TYPE"
  | "MODIFICATION_GUESTS"
  | "PARTIAL_CANCELLATION"
  | "FULL_CANCELLATION"
  | "NO_SHOW"
  | "STAY_EXTENSION"
  | "REINSTATEMENT";

export interface InboundOtaLifecycleEvent {
  eventId: string;
  externalBookingId: string;
  connectionId: string;
  action: OtaReservationAction;
  eventSequence: number;
  eventTimestamp: string;
  guestName: string;
  guestEmail?: string | null;
  guestPhone?: string | null;
  previousCheckIn?: string;
  previousCheckOut?: string;
  newCheckIn: string;
  newCheckOut: string;
  roomTypeCode: string;
  roomsCount: number;
  adultsCount: number;
  childrenCount: number;
  grossAmount: number;
  currency: string;
  rawPayload: Record<string, unknown>;
}

export interface LifecycleProcessingResult {
  status: "APPLIED" | "CONFLICT_OVERBOOKED" | "OUT_OF_ORDER_IGNORED" | "CANCELLED_SUCCESS";
  action: OtaReservationAction;
  externalBookingId: string;
  inventoryImpact: {
    datesAffected: string[];
    netDeltaUnits: number; // e.g. -1 for new booking, +1 for cancellation
  };
  financialImpact: {
    previousGross: number;
    newGross: number;
    deltaAmount: number;
  };
  requiresOverbookingInvestigation: boolean;
  message: string;
}

/**
 * Calculates intermediate dates between start and end (exclusive of check-out day).
 */
function getDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const cur = new Date(startDate);
  const end = new Date(endDate);
  while (cur < end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

/**
 * Processes an inbound OTA lifecycle event, validating sequence numbers,
 * calculating inventory and financial consequences, and flagging conflicts.
 */
export function processReservationLifecycleEvent(
  event: InboundOtaLifecycleEvent,
  existingState: {
    currentSequence: number;
    currentStatus: string;
    currentGross: number;
    currentCheckIn: string;
    currentCheckOut: string;
    currentRoomsCount: number;
  } | null,
  availableUnitsOnDates: Record<string, number>
): LifecycleProcessingResult {
  // 1. Guard against out-of-order stale events
  if (existingState && event.eventSequence <= existingState.currentSequence) {
    return {
      status: "OUT_OF_ORDER_IGNORED",
      action: event.action,
      externalBookingId: event.externalBookingId,
      inventoryImpact: { datesAffected: [], netDeltaUnits: 0 },
      financialImpact: { previousGross: existingState.currentGross, newGross: existingState.currentGross, deltaAmount: 0 },
      requiresOverbookingInvestigation: false,
      message: `Ignored stale event #${event.eventSequence}; current state is at version #${existingState.currentSequence}.`,
    };
  }

  const newDates = getDatesInRange(event.newCheckIn, event.newCheckOut);
  const previousGross = existingState ? existingState.currentGross : 0;
  const deltaGross = event.grossAmount - previousGross;

  // 2. Cancellation handling
  if (event.action === "FULL_CANCELLATION") {
    const datesToFree = existingState
      ? getDatesInRange(existingState.currentCheckIn, existingState.currentCheckOut)
      : newDates;

    return {
      status: "CANCELLED_SUCCESS",
      action: "FULL_CANCELLATION",
      externalBookingId: event.externalBookingId,
      inventoryImpact: { datesAffected: datesToFree, netDeltaUnits: +(existingState?.currentRoomsCount ?? event.roomsCount) },
      financialImpact: { previousGross, newGross: 0, deltaAmount: -previousGross },
      requiresOverbookingInvestigation: false,
      message: `Reservation ${event.externalBookingId} cancelled; ${datesToFree.length} room-night(s) returned to inventory.`,
    };
  }

  // 3. Check for inventory availability deficit on all required dates
  let hasDeficit = false;
  for (const date of newDates) {
    const available = availableUnitsOnDates[date] ?? 0;
    if (available < event.roomsCount) {
      hasDeficit = true;
      break;
    }
  }

  if (hasDeficit) {
    return {
      status: "CONFLICT_OVERBOOKED",
      action: event.action,
      externalBookingId: event.externalBookingId,
      inventoryImpact: { datesAffected: newDates, netDeltaUnits: -event.roomsCount },
      financialImpact: { previousGross, newGross: event.grossAmount, deltaAmount: deltaGross },
      requiresOverbookingInvestigation: true,
      message: `External booking confirmed by OTA, but inventory has 0 available rooms on requested dates! Escalated to Overbooking Resolution Desk.`,
    };
  }

  return {
    status: "APPLIED",
    action: event.action,
    externalBookingId: event.externalBookingId,
    inventoryImpact: { datesAffected: newDates, netDeltaUnits: -event.roomsCount },
    financialImpact: { previousGross, newGross: event.grossAmount, deltaAmount: deltaGross },
    requiresOverbookingInvestigation: false,
    message: `Reservation ${event.externalBookingId} successfully processed and synchronized with PMS.`,
  };
}
