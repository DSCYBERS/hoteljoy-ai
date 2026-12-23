/**
 * Phase 13 V2: Attendance Integrity 2.0 & Evidence Dispute Center
 * Multi-source punches, offline sync drift, 3-minute dedup, and employee timesheet disputes.
 */

export type AttendanceSourceType =
  | 'APPROVED_WEB_CLOCK'
  | 'LOCAL_ATTENDANCE_TERMINAL'
  | 'EMPLOYEE_ATTESTATION'
  | 'AUTHORIZED_MANAGER_CORRECTION'
  | 'APPROVED_PROVIDER_IMPORT';

export interface AttendancePunchEvent {
  id: string;
  tenantId: string;
  propertyId: string;
  employeeId: string;
  eventType: 'CLOCK_IN' | 'CLOCK_OUT' | 'BREAK_START' | 'BREAK_END';
  source: AttendanceSourceType;
  deviceOrTerminalId: string;
  timestamp: string; // ISO
  receivedAt: string;
  clockDriftSeconds?: number;
  geofenceVerified?: boolean;
}

export interface TimesheetDispute {
  id: string;
  tenantId: string;
  timesheetId: string;
  employeeId: string;
  propertyId: string;
  disputedField: 'CLOCKED_START' | 'CLOCKED_END' | 'BREAK_DURATION';
  attestedValue: string;
  evidenceNotes: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
}

export interface VersionedTimesheet {
  id: string;
  tenantId: string;
  propertyId: string;
  employeeId: string;
  shiftDate: string; // YYYY-MM-DD
  versionNumber: number;
  scheduledHours: number;
  clockedHours: number;
  reviewedWorkedHours: number;
  paidBreakMinutes: number;
  unpaidBreakMinutes: number;
  overtimeEligibleHours: number;
  status: 'DRAFT' | 'SUBMITTED' | 'REVIEWED' | 'DISPUTED' | 'APPROVED';
  sourcePunchEventIds: string[];
  correctionAuditTrail: string[];
  createdAt: string;
  updatedAt: string;
}

export class AttendanceIntegrityV2Service {
  private punchEvents: Map<string, AttendancePunchEvent> = new Map();
  private disputes: Map<string, TimesheetDispute> = new Map();
  private timesheetVersions: Map<string, VersionedTimesheet[]> = new Map(); // key: `${employeeId}:${shiftDate}`

  public reset(): void {
    this.punchEvents.clear();
    this.disputes.clear();
    this.timesheetVersions.clear();
  }

  /**
   * Records a punch event with 3-minute rapid deduplication.
   */
  public recordPunch(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    employeeId: string;
    eventType: 'CLOCK_IN' | 'CLOCK_OUT' | 'BREAK_START' | 'BREAK_END';
    source: AttendanceSourceType;
    deviceOrTerminalId: string;
    timestamp: string;
    clockDriftSeconds?: number;
    geofenceVerified?: boolean;
  }): AttendancePunchEvent {
    const punchTime = new Date(params.timestamp).getTime();

    // Check 3-minute deduplication window for same employee and eventType
    for (const existing of this.punchEvents.values()) {
      if (
        existing.tenantId === params.tenantId &&
        existing.employeeId === params.employeeId &&
        existing.eventType === params.eventType
      ) {
        const existingTime = new Date(existing.timestamp).getTime();
        const diffMinutes = Math.abs(punchTime - existingTime) / (1000 * 60);
        if (diffMinutes < 3.0) {
          throw new Error(
            `Rapid punch deduplication triggered: ${params.eventType} already recorded within 3 minutes (${diffMinutes.toFixed(1)}m ago).`
          );
        }
      }
    }

    const event: AttendancePunchEvent = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employeeId: params.employeeId,
      eventType: params.eventType,
      source: params.source,
      deviceOrTerminalId: params.deviceOrTerminalId,
      timestamp: params.timestamp,
      receivedAt: new Date().toISOString(),
      clockDriftSeconds: params.clockDriftSeconds || 0,
      geofenceVerified: params.geofenceVerified ?? true,
    };

    this.punchEvents.set(params.id, event);
    return event;
  }

  public getPunch(id: string): AttendancePunchEvent | undefined {
    return this.punchEvents.get(id);
  }

  // --- Timesheet Creation & Versioning ---
  public createTimesheet(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    employeeId: string;
    shiftDate: string;
    scheduledHours: number;
    clockedHours: number;
    paidBreakMinutes?: number;
    unpaidBreakMinutes?: number;
    sourcePunchEventIds: string[];
  }): VersionedTimesheet {
    const key = `${params.employeeId}:${params.shiftDate}`;
    const paidBreaks = params.paidBreakMinutes ?? 0;
    const unpaidBreaks = params.unpaidBreakMinutes ?? 0;
    const netWorkedHours = Math.max(0, params.clockedHours - unpaidBreaks / 60);
    const overtimeHours = netWorkedHours > 8.0 ? netWorkedHours - 8.0 : 0;

    const timesheet: VersionedTimesheet = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employeeId: params.employeeId,
      shiftDate: params.shiftDate,
      versionNumber: 1,
      scheduledHours: params.scheduledHours,
      clockedHours: params.clockedHours,
      reviewedWorkedHours: netWorkedHours,
      paidBreakMinutes: paidBreaks,
      unpaidBreakMinutes: unpaidBreaks,
      overtimeEligibleHours: overtimeHours,
      status: 'SUBMITTED',
      sourcePunchEventIds: params.sourcePunchEventIds,
      correctionAuditTrail: [`Created initial timesheet version 1 from source punches.`],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.timesheetVersions.set(key, [timesheet]);
    return timesheet;
  }

  public getLatestTimesheet(employeeId: string, shiftDate: string): VersionedTimesheet | undefined {
    const key = `${employeeId}:${shiftDate}`;
    const list = this.timesheetVersions.get(key) || [];
    return list[list.length - 1];
  }

  // --- Dispute Center & Versioned Corrections ---
  public submitDispute(params: {
    id: string;
    tenantId: string;
    timesheetId: string;
    employeeId: string;
    propertyId: string;
    disputedField: 'CLOCKED_START' | 'CLOCKED_END' | 'BREAK_DURATION';
    attestedValue: string;
    evidenceNotes: string;
  }): TimesheetDispute {
    const dispute: TimesheetDispute = {
      id: params.id,
      tenantId: params.tenantId,
      timesheetId: params.timesheetId,
      employeeId: params.employeeId,
      propertyId: params.propertyId,
      disputedField: params.disputedField,
      attestedValue: params.attestedValue,
      evidenceNotes: params.evidenceNotes,
      status: 'SUBMITTED',
      createdAt: new Date().toISOString(),
    };

    this.disputes.set(params.id, dispute);
    return dispute;
  }

  public resolveDispute(params: {
    disputeId: string;
    reviewerUserId: string;
    approved: boolean;
    resolutionNotes: string;
    correctedWorkedHours?: number;
  }): VersionedTimesheet | undefined {
    const dispute = this.disputes.get(params.disputeId);
    if (!dispute) throw new Error(`Dispute not found: ${params.disputeId}`);

    dispute.reviewedBy = params.reviewerUserId;
    dispute.reviewedAt = new Date().toISOString();
    dispute.resolutionNotes = params.resolutionNotes;
    dispute.status = params.approved ? 'APPROVED' : 'REJECTED';

    if (params.approved && params.correctedWorkedHours !== undefined) {
      // Find the existing timesheet and create a new immutable version
      for (const [key, versions] of this.timesheetVersions.entries()) {
        const current = versions[versions.length - 1];
        if (current.id === dispute.timesheetId) {
          const newVersion: VersionedTimesheet = {
            ...current,
            id: `${current.id}_v${current.versionNumber + 1}`,
            versionNumber: current.versionNumber + 1,
            reviewedWorkedHours: params.correctedWorkedHours,
            overtimeEligibleHours:
              params.correctedWorkedHours > 8.0 ? params.correctedWorkedHours - 8.0 : 0,
            status: 'APPROVED',
            correctionAuditTrail: [
              ...current.correctionAuditTrail,
              `Version ${current.versionNumber + 1} approved by supervisor ${params.reviewerUserId}. Reason: ${params.resolutionNotes}`,
            ],
            updatedAt: new Date().toISOString(),
          };
          versions.push(newVersion);
          this.timesheetVersions.set(key, versions);
          return newVersion;
        }
      }
    }
    return undefined;
  }
}

export const attendanceIntegrityV2 = new AttendanceIntegrityV2Service();
