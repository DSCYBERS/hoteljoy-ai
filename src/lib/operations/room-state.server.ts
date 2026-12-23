/**
 * Physical Room State Engine for AI Hotel OS (Phase 4)
 * Disentangles Occupancy, Housekeeping, Serviceability, and Assignment states.
 */

export type OccupancyStatus = 'VACANT' | 'OCCUPIED';
export type HousekeepingStatus = 'DIRTY' | 'IN_PROGRESS' | 'CLEAN' | 'INSPECTED';
export type ServiceabilityStatus = 'IN_SERVICE' | 'OUT_OF_ORDER' | 'OUT_OF_SERVICE';
export type AssignmentStatus = 'UNASSIGNED' | 'ASSIGNED';

export interface PhysicalRoomState {
  roomId: string;
  roomNumber: string;
  propertyId: string;
  occupancy: OccupancyStatus;
  housekeeping: HousekeepingStatus;
  serviceability: ServiceabilityStatus;
  assignment: AssignmentStatus;
  assignedReservationId?: string | null;
  lastCleanedAt?: string | null;
  lastInspectedAt?: string | null;
  inspectorId?: string | null;
  version: number;
}

export interface ReadinessEvaluation {
  isReady: boolean;
  blockers: string[];
  requiresInspectionOverride?: boolean;
}

export class RoomStateEngine {
  /**
   * Computes room readiness for guest check-in adhering to strict property policies.
   */
  static evaluateReadiness(
    room: PhysicalRoomState,
    targetReservationId?: string,
    policy: { requireSupervisorInspection: boolean } = { requireSupervisorInspection: true }
  ): ReadinessEvaluation {
    const blockers: string[] = [];

    if (room.occupancy !== 'VACANT') {
      blockers.push(`Room is currently OCCUPIED.`);
    }

    if (room.serviceability === 'OUT_OF_SERVICE') {
      blockers.push(`Room is OUT OF SERVICE due to structural outage or long-term renovation.`);
    } else if (room.serviceability === 'OUT_OF_ORDER') {
      blockers.push(`Room is OUT OF ORDER pending active maintenance repair.`);
    }

    if (room.housekeeping === 'DIRTY') {
      blockers.push(`Room is DIRTY and requires housekeeping turnover.`);
    } else if (room.housekeeping === 'IN_PROGRESS') {
      blockers.push(`Housekeeping cleaning is currently IN PROGRESS.`);
    } else if (room.housekeeping === 'CLEAN' && policy.requireSupervisorInspection) {
      blockers.push(`Room is CLEAN but pending mandatory supervisor inspection.`);
    }

    if (room.assignment === 'ASSIGNED' && room.assignedReservationId && targetReservationId) {
      if (room.assignedReservationId !== targetReservationId) {
        blockers.push(`Room is already assigned to a different reservation (${room.assignedReservationId}).`);
      }
    }

    return {
      isReady: blockers.length === 0,
      blockers,
      requiresInspectionOverride: room.housekeeping === 'CLEAN' && policy.requireSupervisorInspection,
    };
  }

  /**
   * Transitions room to DIRTY upon guest checkout.
   */
  static processCheckoutTurnover(room: PhysicalRoomState): PhysicalRoomState {
    return {
      ...room,
      occupancy: 'VACANT',
      housekeeping: 'DIRTY',
      assignment: 'UNASSIGNED',
      assignedReservationId: null,
      version: room.version + 1,
    };
  }

  /**
   * Records supervisor room inspection result.
   */
  static processInspection(
    room: PhysicalRoomState,
    passed: boolean,
    inspectorId: string
  ): PhysicalRoomState {
    if (!passed) {
      return {
        ...room,
        housekeeping: 'DIRTY', // Failed inspection returns room to rework
        inspectorId,
        version: room.version + 1,
      };
    }

    return {
      ...room,
      housekeeping: 'INSPECTED',
      lastInspectedAt: new Date().toISOString(),
      inspectorId,
      version: room.version + 1,
    };
  }

  /**
   * Blocks room for maintenance outage.
   */
  static processMaintenanceOutage(
    room: PhysicalRoomState,
    outageType: 'OUT_OF_ORDER' | 'OUT_OF_SERVICE'
  ): PhysicalRoomState {
    return {
      ...room,
      serviceability: outageType,
      version: room.version + 1,
    };
  }

  /**
   * Restores room to service after repair completion and supervisor sign-off.
   */
  static restoreToService(room: PhysicalRoomState): PhysicalRoomState {
    return {
      ...room,
      serviceability: 'IN_SERVICE',
      version: room.version + 1,
    };
  }

  /**
   * Applies an atomic state transition to a room state.
   */
  static transition(
    room: PhysicalRoomState,
    event: { type: 'ASSIGN_ROOM'; reservationId: string; actorId?: string }
  ): { room: PhysicalRoomState } {
    return {
      room: {
        ...room,
        assignment: 'ASSIGNED',
        assignedReservationId: event.reservationId,
        version: room.version + 1,
      },
    };
  }
}
