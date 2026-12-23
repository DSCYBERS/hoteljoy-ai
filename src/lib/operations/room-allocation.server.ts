/**
 * Intelligent Advisory Room Allocation Engine (Phase 4 Enterprise)
 * Evaluates pending arrivals against physical rooms, guest preferences, and readiness to suggest optimal assignments.
 */

import { RoomStateEngine, type PhysicalRoomState } from './room-state.server';

export interface RoomAllocationPreference {
  floorPreference?: 'HIGH' | 'LOW' | 'GROUND';
  accessibilityRequired?: boolean;
  quietZoneRequested?: boolean;
  connectingRoomsNeeded?: boolean;
}

export interface RoomAllocationCandidate {
  room: PhysicalRoomState;
  score: number; // 0 - 100
  reasons: string[];
  isEligible: boolean;
}

export class RoomAllocationEngine {
  /**
   * Generates advisory room assignment recommendations for a reservation.
   */
  static evaluateCandidates(params: {
    targetRoomTypeId: string;
    rooms: PhysicalRoomState[];
    preferences?: RoomAllocationPreference;
    requireSupervisorInspection?: boolean;
  }): RoomAllocationCandidate[] {
    const results: RoomAllocationCandidate[] = [];

    for (const room of params.rooms) {
      const reasons: string[] = [];
      let score = 0;
      let isEligible = true;

      // 1. Basic Readiness Check
      const readiness = RoomStateEngine.evaluateReadiness(room, undefined, {
        requireSupervisorInspection: params.requireSupervisorInspection ?? true,
      });

      if (!readiness.isReady) {
        isEligible = false;
        reasons.push(`Not ready: ${readiness.blockers.join('; ')}`);
        results.push({ room, score: 0, reasons, isEligible });
        continue;
      }

      // Readiness Points
      if (room.housekeeping === 'INSPECTED') {
        score += 45;
        reasons.push('Supervisor inspected and guest-ready (+45)');
      } else if (room.housekeeping === 'CLEAN') {
        score += 25;
        reasons.push('Clean room (+25)');
      }

      // Floor Preferences
      const roomNumInt = parseInt(room.roomNumber, 10);
      const floor = !isNaN(roomNumInt) ? Math.floor(roomNumInt / 100) : 1;

      if (params.preferences?.floorPreference === 'HIGH' && floor >= 3) {
        score += 20;
        reasons.push(`High floor match (Floor ${floor}) (+20)`);
      } else if (params.preferences?.floorPreference === 'GROUND' && floor === 1) {
        score += 20;
        reasons.push('Ground floor match (+20)');
      }

      // Quiet Zone Points
      if (params.preferences?.quietZoneRequested && floor >= 2) {
        score += 15;
        reasons.push('Quiet zone floor (+15)');
      }

      // Base vacant availability
      score += 20;

      results.push({
        room,
        score: Math.min(100, score),
        reasons,
        isEligible,
      });
    }

    // Sort by descending score
    return results.sort((a, b) => b.score - a.score);
  }

  /**
   * Executes atomic assignment to prevent concurrent double-booking.
   */
  static assignRoom(
    room: PhysicalRoomState,
    reservationId: string
  ): PhysicalRoomState {
    if (room.occupancy === 'OCCUPIED') {
      throw new Error(`Room assignment failed: Room ${room.roomNumber} is already occupied.`);
    }

    if (room.assignment === 'ASSIGNED' && room.assignedReservationId && room.assignedReservationId !== reservationId) {
      throw new Error(`Room assignment failed: Room ${room.roomNumber} is already assigned to reservation ${room.assignedReservationId}.`);
    }

    if (room.serviceability !== 'IN_SERVICE') {
      throw new Error(`Room assignment failed: Room ${room.roomNumber} is currently ${room.serviceability}.`);
    }

    return {
      ...room,
      assignment: 'ASSIGNED',
      assignedReservationId: reservationId,
      version: room.version + 1,
    };
  }
}
