/**
 * Booking Pace & Historical As-Of Snapshots Service
 * Computes booking curves, lead time distribution, and pickup velocity compared to STLY (Same Time Last Year).
 */

export interface BookingPaceSnapshot {
  daysBeforeArrival: number; // DBA: 60, 30, 14, 7, 3, 1, 0
  asOfDate: string;
  roomsOnTheBooks: number;
  occupancyPct: number;
  revenueCents: number;
  adrCents: number;
}

export interface TargetDatePaceReport {
  targetArrivalDate: string;
  roomTypeId?: string;
  totalSellableRooms: number;
  currentOtbRooms: number;
  currentOtbRevenueCents: number;
  currentOccupancyPct: number;
  historicalPaceSnapshots: BookingPaceSnapshot[];
  stlyOtbRooms: number; // Same Time Last Year OTB
  stlyFinalOccupancyPct: number;
  paceVarianceRooms: number; // current - stly
  paceVariancePct: number;
  pickupVelocityLast7Days: number; // net rooms booked in the last 7 days for this arrival date
  paceStatus: 'AHEAD' | 'ON_TRACK' | 'BEHIND' | 'CRITICAL_LAG';
}

export class BookingPaceService {
  /**
   * Evaluates pace for a target arrival date compared to historical lead time curves.
   */
  static calculateDatePace(params: {
    targetArrivalDate: string;
    totalSellableRooms: number;
    currentOtbRooms: number;
    currentOtbRevenueCents: number;
    stlyOtbRooms: number;
    stlyFinalOccupancyPct: number;
    pickupVelocityLast7Days: number;
    roomTypeId?: string;
  }): TargetDatePaceReport {
    const currentOcc = params.totalSellableRooms > 0
      ? Math.round((params.currentOtbRooms / params.totalSellableRooms) * 10000) / 100
      : 0;

    const paceVarianceRooms = params.currentOtbRooms - params.stlyOtbRooms;
    const paceVariancePct = params.stlyOtbRooms > 0
      ? Math.round(((params.currentOtbRooms - params.stlyOtbRooms) / params.stlyOtbRooms) * 10000) / 100
      : 0;

    let paceStatus: 'AHEAD' | 'ON_TRACK' | 'BEHIND' | 'CRITICAL_LAG' = 'ON_TRACK';
    if (paceVariancePct >= 10) {
      paceStatus = 'AHEAD';
    } else if (paceVariancePct < -20) {
      paceStatus = 'CRITICAL_LAG';
    } else if (paceVariancePct < -5) {
      paceStatus = 'BEHIND';
    }

    // Construct synthetic lead time milestones (60, 30, 14, 7, 3, 0 days out)
    const arrival = new Date(params.targetArrivalDate);
    const dbaMilestones = [60, 30, 14, 7, 3, 0];
    const historicalPaceSnapshots: BookingPaceSnapshot[] = dbaMilestones.map((dba) => {
      const snapDate = new Date(arrival.getTime() - dba * 24 * 60 * 60 * 1000);
      // Lead curve ratio modeling
      const curveRatio = dba === 0 ? 1.0 : Math.max(0.1, 1 - (dba / 70));
      const simulatedRooms = Math.min(params.currentOtbRooms, Math.round(params.currentOtbRooms * curveRatio));
      const simulatedRev = simulatedRooms * (params.currentOtbRooms > 0 ? Math.round(params.currentOtbRevenueCents / params.currentOtbRooms) : 15000);
      return {
        daysBeforeArrival: dba,
        asOfDate: snapDate.toISOString().split('T')[0],
        roomsOnTheBooks: simulatedRooms,
        occupancyPct: params.totalSellableRooms > 0 ? Math.round((simulatedRooms / params.totalSellableRooms) * 10000) / 100 : 0,
        revenueCents: simulatedRev,
        adrCents: simulatedRooms > 0 ? Math.round(simulatedRev / simulatedRooms) : 0,
      };
    });

    return {
      targetArrivalDate: params.targetArrivalDate,
      roomTypeId: params.roomTypeId,
      totalSellableRooms: params.totalSellableRooms,
      currentOtbRooms: params.currentOtbRooms,
      currentOtbRevenueCents: params.currentOtbRevenueCents,
      currentOccupancyPct: currentOcc,
      historicalPaceSnapshots,
      stlyOtbRooms: params.stlyOtbRooms,
      stlyFinalOccupancyPct: params.stlyFinalOccupancyPct,
      paceVarianceRooms,
      paceVariancePct,
      pickupVelocityLast7Days: params.pickupVelocityLast7Days,
      paceStatus,
    };
  }
}
