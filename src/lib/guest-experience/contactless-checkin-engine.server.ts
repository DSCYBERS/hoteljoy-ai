/**
 * Phase 12: Deterministic Digital Check-In Eligibility Engine & Canonical PMS Transition
 * Strict Operational Verification: Housekeeping Readiness, ID Approval & Payment Guarantee
 */

export type CheckinEligibilityStatus =
  | 'NOT_ELIGIBLE'
  | 'AWAITING_GUEST_INFORMATION'
  | 'AWAITING_ID_VERIFICATION'
  | 'AWAITING_PAYMENT'
  | 'AWAITING_ROOM'
  | 'AWAITING_STAFF_APPROVAL'
  | 'ELIGIBLE'
  | 'CHECKED_IN'
  | 'BLOCKED';

export interface CheckinEligibilitySnapshot {
  reservationId: string;
  status: CheckinEligibilityStatus;
  reasons: string[];
  evaluatedAt: string;
}

export interface StayOperationalContext {
  reservationId: string;
  reservationStatus: 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
  arrivalDate: string; // YYYY-MM-DD
  departureDate: string;
  hasPrearrivalSubmission: boolean;
  identityStatus: 'NOT_SUBMITTED' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  isPaymentGuaranteed: boolean; // Deposit paid or valid card pre-auth
  assignedRoomNumber?: string;
  housekeepingStatus?: 'DIRTY' | 'CLEANING' | 'CLEAN' | 'INSPECTED';
  isMaintenanceBlocked?: boolean;
  requiresInPersonRegistration?: boolean;
  isBlacklisted?: boolean;
}

export class ContactlessCheckinEngine {
  private eligibilitySnapshots: Map<string, CheckinEligibilitySnapshot> = new Map();
  private checkedInStays: Set<string> = new Set();

  public reset(): void {
    this.eligibilitySnapshots.clear();
    this.checkedInStays.clear();
  }

  /**
   * Deterministically evaluates check-in eligibility based on real operational inputs.
   */
  public evaluateEligibility(
    context: StayOperationalContext,
    asOfDate?: string
  ): CheckinEligibilitySnapshot {
    const today = asOfDate || new Date().toISOString().split('T')[0];
    const reasons: string[] = [];

    // Already checked in check
    if (context.reservationStatus === 'CHECKED_IN' || this.checkedInStays.has(context.reservationId)) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'CHECKED_IN',
        reasons: ['Guest is already checked in to room ' + (context.assignedRoomNumber || '')],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Cancelled / No show
    if (context.reservationStatus === 'CANCELLED' || context.reservationStatus === 'NO_SHOW') {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'NOT_ELIGIBLE',
        reasons: [`Reservation is in ${context.reservationStatus} state.`],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Blacklist check
    if (context.isBlacklisted) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'BLOCKED',
        reasons: ['Security hold or property blacklist alert.'],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Date check: must be on or after arrivalDate
    if (context.arrivalDate > today) {
      reasons.push(`Digital check-in opens on arrival day (${context.arrivalDate}).`);
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'NOT_ELIGIBLE',
        reasons,
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Pre-arrival submission check
    if (!context.hasPrearrivalSubmission) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_GUEST_INFORMATION',
        reasons: ['Pre-arrival registration details required.'],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Identity check
    if (context.identityStatus !== 'APPROVED') {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_ID_VERIFICATION',
        reasons: [`Identity verification is ${context.identityStatus}. Staff review required.`],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Payment check
    if (!context.isPaymentGuaranteed) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_PAYMENT',
        reasons: ['Deposit or valid payment guarantee required before arrival.'],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Room assignment & readiness checks
    if (!context.assignedRoomNumber) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_ROOM',
        reasons: ['Physical room has not yet been assigned by front desk.'],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    if (context.isMaintenanceBlocked) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_ROOM',
        reasons: [`Room ${context.assignedRoomNumber} has an active maintenance out-of-order block.`],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    if (context.housekeepingStatus !== 'CLEAN' && context.housekeepingStatus !== 'INSPECTED') {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_ROOM',
        reasons: [`Room ${context.assignedRoomNumber} is currently ${context.housekeepingStatus || 'DIRTY'}. Housekeeping inspection pending.`],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // Staff in-person requirement check
    if (context.requiresInPersonRegistration) {
      const snap: CheckinEligibilitySnapshot = {
        reservationId: context.reservationId,
        status: 'AWAITING_STAFF_APPROVAL',
        reasons: ['Local jurisdiction requires in-person guest registration card signing at front desk.'],
        evaluatedAt: new Date().toISOString()
      };
      this.eligibilitySnapshots.set(context.reservationId, snap);
      return snap;
    }

    // All conditions satisfied!
    const eligibleSnap: CheckinEligibilitySnapshot = {
      reservationId: context.reservationId,
      status: 'ELIGIBLE',
      reasons: ['All criteria satisfied. Ready for contactless check-in.'],
      evaluatedAt: new Date().toISOString()
    };
    this.eligibilitySnapshots.set(context.reservationId, eligibleSnap);
    return eligibleSnap;
  }

  /**
   * Authoritative PMS Check-in execution:
   * Transitions stay to CHECKED_IN. Ensures strict idempotency.
   */
  public executeCheckin(
    context: StayOperationalContext,
    actor: { userId: string; role: string }
  ): { success: boolean; status: CheckinEligibilityStatus; message: string } {
    // Check if already checked in (idempotency)
    if (this.checkedInStays.has(context.reservationId) || context.reservationStatus === 'CHECKED_IN') {
      return {
        success: true,
        status: 'CHECKED_IN',
        message: `Stay ${context.reservationId} is already checked in to room ${context.assignedRoomNumber}. Idempotent return.`
      };
    }

    const evaluation = this.evaluateEligibility(context);
    if (evaluation.status !== 'ELIGIBLE') {
      throw new Error(`CANNOT_CHECK_IN: Reservation is not eligible for check-in. Current status: ${evaluation.status}. Reasons: ${evaluation.reasons.join(', ')}`);
    }

    // Transition in canonical state
    this.checkedInStays.add(context.reservationId);
    context.reservationStatus = 'CHECKED_IN';

    return {
      success: true,
      status: 'CHECKED_IN',
      message: `Successfully completed contactless check-in to Room ${context.assignedRoomNumber} by ${actor.role}:${actor.userId}.`
    };
  }

  public isCheckedIn(reservationId: string): boolean {
    return this.checkedInStays.has(reservationId);
  }
}

export const contactlessCheckinEngine = new ContactlessCheckinEngine();
