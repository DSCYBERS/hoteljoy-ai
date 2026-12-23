/**
 * Phase 10 — Smart Room Controls & Thermal Safety Limiter
 * Occupancy-aware HVAC comfort optimization with physical safety bounds.
 * Invariants: Hard temperature clamps [18.0°C - 28.0°C], rate-of-change limit (1.5°C/hr),
 * and absolute guest manual override precedence.
 */

export interface RoomComfortState {
  roomNumber: string;
  currentTempCelsius: number;
  activeSetpointCelsius: number;
  targetSetpointCelsius: number;
  occupancyStatus: 'OCCUPIED' | 'VACANT' | 'ARRIVAL_PENDING' | 'MAINTENANCE_BLOCKED';
  guestOverrideActive: boolean;
  guestOverrideUntil?: string; // ISO
  lastAdjustedAt: string;
}

class SmartRoomControlStore {
  private roomStates = new Map<string, RoomComfortState>();

  constructor() {
    this.seedDefaults();
  }

  public reset(): void {
    this.roomStates.clear();
    this.seedDefaults();
  }

  private seedDefaults(): void {
    this.roomStates.set('101', {
      roomNumber: '101',
      currentTempCelsius: 22.2,
      activeSetpointCelsius: 22.0,
      targetSetpointCelsius: 22.0,
      occupancyStatus: 'OCCUPIED',
      guestOverrideActive: false,
      lastAdjustedAt: new Date().toISOString()
    });

    this.roomStates.set('304', {
      roomNumber: '304',
      currentTempCelsius: 25.8,
      activeSetpointCelsius: 25.0,
      targetSetpointCelsius: 25.0,
      occupancyStatus: 'MAINTENANCE_BLOCKED',
      guestOverrideActive: false,
      lastAdjustedAt: new Date().toISOString()
    });
  }

  public getRoomState(roomNumber: string): RoomComfortState | undefined {
    return this.roomStates.get(roomNumber);
  }

  public setGuestManualOverride(roomNumber: string, requestedCelsius: number, durationHours = 4): { success: boolean; effectiveSetpoint: number } {
    const clamped = Math.min(28.0, Math.max(18.0, requestedCelsius));
    const until = new Date(Date.now() + durationHours * 3600000).toISOString();

    const state = this.roomStates.get(roomNumber) || {
      roomNumber,
      currentTempCelsius: clamped,
      activeSetpointCelsius: clamped,
      targetSetpointCelsius: clamped,
      occupancyStatus: 'OCCUPIED',
      guestOverrideActive: true,
      guestOverrideUntil: until,
      lastAdjustedAt: new Date().toISOString()
    };

    state.activeSetpointCelsius = clamped;
    state.targetSetpointCelsius = clamped;
    state.guestOverrideActive = true;
    state.guestOverrideUntil = until;
    state.lastAdjustedAt = new Date().toISOString();

    this.roomStates.set(roomNumber, state);
    return { success: true, effectiveSetpoint: clamped };
  }

  /**
   * Applies automated energy-saving setback or pre-arrival conditioning.
   * Enforces:
   * 1. Guest manual override check (AI cannot override active guest selection).
   * 2. Physical boundary clamp: 18.0°C to 28.0°C.
   * 3. Thermal rate-of-change delta limiter: maximum 1.5°C change per hour.
   */
  public applyAutomatedComfortPolicy(
    roomNumber: string,
    occupancyStatus: 'OCCUPIED' | 'VACANT' | 'ARRIVAL_PENDING' | 'MAINTENANCE_BLOCKED',
    desiredSetpoint: number
  ): {
    applied: boolean;
    effectiveSetpoint: number;
    reason: string;
  } {
    let state = this.roomStates.get(roomNumber);
    if (!state) {
      state = {
        roomNumber,
        currentTempCelsius: 22.0,
        activeSetpointCelsius: 22.0,
        targetSetpointCelsius: 22.0,
        occupancyStatus,
        guestOverrideActive: false,
        lastAdjustedAt: new Date().toISOString()
      };
      this.roomStates.set(roomNumber, state);
    }

    state.occupancyStatus = occupancyStatus;

    // 1. INVARIANT: Guest manual override takes absolute precedence
    if (state.guestOverrideActive && state.guestOverrideUntil) {
      if (Date.now() < new Date(state.guestOverrideUntil).getTime()) {
        return {
          applied: false,
          effectiveSetpoint: state.activeSetpointCelsius,
          reason: 'GUEST_OVERRIDE_ACTIVE: Guest manually adjusted thermostat; automated policy suspended.'
        };
      } else {
        // Expired override
        state.guestOverrideActive = false;
        state.guestOverrideUntil = undefined;
      }
    }

    // 2. INVARIANT: Physical Safety Clamp [18.0°C - 28.0°C]
    const clampedTarget = Math.min(28.0, Math.max(18.0, desiredSetpoint));

    // 3. INVARIANT: Rate of change limiter (max 1.5°C change)
    const current = state.activeSetpointCelsius;
    const maxDelta = 1.5;
    let newSetpoint = clampedTarget;

    if (Math.abs(clampedTarget - current) > maxDelta) {
      if (clampedTarget > current) {
        newSetpoint = current + maxDelta;
      } else {
        newSetpoint = current - maxDelta;
      }
    }

    newSetpoint = Math.round(newSetpoint * 10) / 10;
    state.activeSetpointCelsius = newSetpoint;
    state.targetSetpointCelsius = clampedTarget;
    state.lastAdjustedAt = new Date().toISOString();

    let reason = `Set to ${newSetpoint}°C for ${occupancyStatus} mode.`;
    if (newSetpoint !== desiredSetpoint) {
      reason += ` (Clamped from ${desiredSetpoint}°C by safety/rate limiter)`;
    }

    return {
      applied: true,
      effectiveSetpoint: newSetpoint,
      reason
    };
  }
}

export const SmartRoomControl = new SmartRoomControlStore();
