// Overbooking Resolution Desk Engine — Phase 2.2
// Detects conflicts, investigates suspected root causes, and manages operational staff resolution workflows.

export type OverbookingCause =
  | "SIMULTANEOUS_BOOKING_RACE"
  | "OTA_AUTO_REPLENISHMENT"
  | "DELAYED_DELIVERY_NOTIFICATION"
  | "INCORRECT_ROOM_MAPPING"
  | "CHANNEL_STALE_CACHE"
  | "MANUAL_HOLD_CONFLICT";

export type OverbookingResolutionAction =
  | "UPGRADE_COMPLIMENTARY"
  | "REASSIGN_ROOM"
  | "RELEASE_EXPIRED_HOLD"
  | "RELOCATE_GUEST_PARTNER_HOTEL"
  | "INVESTIGATE_PROVIDER_DISCREPANCY"
  | "CLOSE_INCIDENT";

export interface OverbookingCase {
  id: string;
  propertyId: string;
  roomTypeId: string;
  roomTypeName: string;
  stayDate: string;
  externalBookingReference: string;
  internalReservationReference?: string;
  channelName: string;
  inventoryDeficitUnits: number;
  suspectedCause: OverbookingCause;
  detectedAt: string;
  status: "OPEN" | "INVESTIGATING" | "RESOLVED" | "RELOCATED";
  assignedStaffId?: string | null;
  resolutionAction?: OverbookingResolutionAction;
  resolutionNotes?: string;
  resolvedAt?: string;
}

/**
 * Investigates the likely root cause of an overbooking based on timing and channel telemetry.
 */
export function diagnoseOverbookingCause(telemetry: {
  secondsBetweenBookings: number;
  providerAutoReplenishReported?: boolean;
  minutesDelayInDelivery: number;
  mappingVerified: boolean;
}): OverbookingCause {
  if (!telemetry.mappingVerified) {
    return "INCORRECT_ROOM_MAPPING";
  }
  if (telemetry.providerAutoReplenishReported) {
    return "OTA_AUTO_REPLENISHMENT";
  }
  if (telemetry.secondsBetweenBookings < 120) {
    return "SIMULTANEOUS_BOOKING_RACE";
  }
  if (telemetry.minutesDelayInDelivery > 10) {
    return "DELAYED_DELIVERY_NOTIFICATION";
  }
  return "CHANNEL_STALE_CACHE";
}

/**
 * Executes an authorized resolution action on an open overbooking incident.
 */
export function resolveOverbookingCase(
  overbookingCase: OverbookingCase,
  action: OverbookingResolutionAction,
  staffId: string,
  notes: string
): OverbookingCase {
  return {
    ...overbookingCase,
    status: action === "RELOCATE_GUEST_PARTNER_HOTEL" ? "RELOCATED" : "RESOLVED",
    resolutionAction: action,
    resolutionNotes: notes,
    assignedStaffId: staffId,
    resolvedAt: new Date().toISOString(),
  };
}
