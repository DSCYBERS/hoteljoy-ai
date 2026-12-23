/**
 * Phase 12 V2: Predictive Arrival Readiness & Housekeeping Risk Intelligence
 * Telemetry Feed from Phases 9 & 10, Turnaround Risk Pacing & 1-Click Reassignments
 */

export type ArrivalReadinessStatus = 'READY_FOR_CHECKIN' | 'ON_TRACK' | 'AT_RISK';

export interface ArrivalReadinessAssessment {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  roomNumber: string;
  roomType: string;
  status: ArrivalReadinessStatus;
  guestEta: string;
  estimatedCleanTime: string;
  housekeepingStatus: 'DIRTY' | 'IN_PROGRESS' | 'INSPECTED';
  iotClimatePreconditioned: boolean;
  riskFactors: string[];
  alternativeCleanRooms: string[];
  mitigationActionTaken?: string;
  assessedAt: string;
}

export class PredictiveArrivalReadinessService {
  private assessments: Map<string, ArrivalReadinessAssessment> = new Map();
  private availableCleanRooms: Map<string, { roomNumber: string; roomType: string }[]> = new Map();
  private priorityDispatchLog: Array<{ reservationId: string; roomNumber: string; dispatchedAt: string }> = [];

  public reset(): void {
    this.assessments.clear();
    this.availableCleanRooms.clear();
    this.priorityDispatchLog = [];
  }

  public registerCleanCandidateRooms(tenantId: string, rooms: { roomNumber: string; roomType: string }[]): void {
    this.availableCleanRooms.set(tenantId, rooms);
  }

  /**
   * Assesses arrival readiness based on telemetry, housekeeping status, and guest ETA.
   */
  public evaluateArrivalReadiness(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    roomNumber: string;
    roomType: string;
    guestEtaMinutesFromNow: number;
    housekeepingMinutesRemaining: number;
    housekeepingStatus: 'DIRTY' | 'IN_PROGRESS' | 'INSPECTED';
    iotClimatePreconditioned?: boolean;
    isVipGuest?: boolean;
  }): ArrivalReadinessAssessment {
    const now = Date.now();
    const guestEta = new Date(now + params.guestEtaMinutesFromNow * 60000).toISOString();
    const estimatedCleanTime = new Date(now + params.housekeepingMinutesRemaining * 60000).toISOString();
    const riskFactors: string[] = [];

    let status: ArrivalReadinessStatus = 'ON_TRACK';

    if (params.housekeepingStatus === 'INSPECTED') {
      status = 'READY_FOR_CHECKIN';
    } else {
      const bufferMinutes = params.guestEtaMinutesFromNow - params.housekeepingMinutesRemaining;
      if (bufferMinutes < 30) {
        status = 'AT_RISK';
        riskFactors.push(
          `Housekeeping turnaround buffer is tight (${bufferMinutes} mins until ETA, threshold: 30 mins)`
        );
      }
      if (params.housekeepingStatus === 'DIRTY' && params.guestEtaMinutesFromNow <= 60) {
        riskFactors.push('Room still marked DIRTY with guest arriving in under 60 minutes');
        status = 'AT_RISK';
      }
    }

    if (params.isVipGuest && status === 'AT_RISK') {
      riskFactors.push('VIP Arrival Priority Flagged');
      // Automatically trigger priority housekeeping dispatch
      this.priorityDispatchLog.push({
        reservationId: params.reservationId,
        roomNumber: params.roomNumber,
        dispatchedAt: new Date().toISOString(),
      });
    }

    // Find candidate clean rooms of same room type
    const candidates = (this.availableCleanRooms.get(params.tenantId) || [])
      .filter((r) => r.roomType === params.roomType && r.roomNumber !== params.roomNumber)
      .map((r) => r.roomNumber);

    const assessment: ArrivalReadinessAssessment = {
      id: `readiness_${params.reservationId}`,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      roomNumber: params.roomNumber,
      roomType: params.roomType,
      status,
      guestEta,
      estimatedCleanTime,
      housekeepingStatus: params.housekeepingStatus,
      iotClimatePreconditioned: params.iotClimatePreconditioned ?? (status === 'READY_FOR_CHECKIN'),
      riskFactors,
      alternativeCleanRooms: candidates,
      assessedAt: new Date().toISOString(),
    };

    this.assessments.set(params.reservationId, assessment);
    return assessment;
  }

  public getAssessment(reservationId: string): ArrivalReadinessAssessment | undefined {
    return this.assessments.get(reservationId);
  }

  public applyMitigation(
    reservationId: string,
    action: 'REASSIGN_CLEAN_ROOM' | 'DISPATCH_PRIORITY_CLEANING' | 'OFFER_LOUNGE_VOUCHER',
    reassignedRoomNumber?: string
  ): ArrivalReadinessAssessment {
    const assessment = this.assessments.get(reservationId);
    if (!assessment) {
      throw new Error(`Assessment not found for reservation: ${reservationId}`);
    }

    if (action === 'REASSIGN_CLEAN_ROOM' && reassignedRoomNumber) {
      assessment.roomNumber = reassignedRoomNumber;
      assessment.status = 'READY_FOR_CHECKIN';
      assessment.housekeepingStatus = 'INSPECTED';
      assessment.riskFactors = [];
      assessment.mitigationActionTaken = `Reassigned to clean inspected room ${reassignedRoomNumber}`;
    } else {
      assessment.mitigationActionTaken = `Mitigation applied: ${action}`;
    }

    assessment.assessedAt = new Date().toISOString();
    this.assessments.set(reservationId, assessment);
    return assessment;
  }

  public getPriorityDispatchLog(): Array<{ reservationId: string; roomNumber: string; dispatchedAt: string }> {
    return this.priorityDispatchLog;
  }
}

export const predictiveArrivalReadiness = new PredictiveArrivalReadinessService();
