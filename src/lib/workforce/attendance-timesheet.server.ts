/**
 * Phase 13: Time & Attendance Engine & Timesheet Reconciliation
 * Immutable Event Provenance, Missed Punch Detection & Audited Corrections
 */

export type AttendanceEventType = 'CLOCK_IN' | 'BREAK_START' | 'BREAK_END' | 'CLOCK_OUT';

export interface AttendanceEvent {
  id: string;
  tenantId: string;
  propertyId: string;
  employmentId: string;
  eventType: AttendanceEventType;
  eventTimestamp: string; // ISO
  source: 'APP' | 'TERMINAL_PIN' | 'TERMINAL_NFC' | 'SUPERVISOR_MANUAL';
  deviceId?: string;
  verificationStatus: 'VERIFIED' | 'DISPUTED' | 'REJECTED';
  createdAt: string;
}

export interface Timesheet {
  id: string;
  tenantId: string;
  propertyId: string;
  employmentId: string;
  workDate: string; // YYYY-MM-DD
  scheduledHours: number;
  regularHours: number;
  approvedOvertimeHours: number;
  unapprovedOvertimeHours: number;
  paidLeaveHours: number;
  status: 'PENDING_REVIEW' | 'DISPUTED' | 'CORRECTED' | 'APPROVED';
  approvedBy?: string;
  approvedAt?: string;
  hasMissedPunch: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TimesheetCorrection {
  id: string;
  timesheetId: string;
  originalEventId?: string;
  requestedTimestamp: string;
  reason: string;
  requestedBy: string;
  status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export class AttendanceTimesheetService {
  private events: AttendanceEvent[] = [];
  private timesheets: Map<string, Timesheet> = new Map();
  private corrections: Map<string, TimesheetCorrection> = new Map();

  public reset(): void {
    this.events = [];
    this.timesheets.clear();
    this.corrections.clear();
  }

  /**
   * Ingests a raw attendance punch event with rapid deduplication.
   */
  public recordPunch(params: {
    tenantId: string;
    propertyId: string;
    employmentId: string;
    eventType: AttendanceEventType;
    eventTimestamp?: string;
    source?: AttendanceEvent['source'];
    deviceId?: string;
  }): AttendanceEvent {
    const timestamp = params.eventTimestamp || new Date().toISOString();
    const timeMs = new Date(timestamp).getTime();

    // Deduplication check: reject rapid double-punch of same type within 60 seconds
    const recentDuplicate = this.events.find(
      (e) =>
        e.employmentId === params.employmentId &&
        e.eventType === params.eventType &&
        Math.abs(new Date(e.eventTimestamp).getTime() - timeMs) < 60000
    );

    if (recentDuplicate) {
      throw new Error(
        `Duplicate punch rejected: ${params.eventType} was already recorded less than 60 seconds ago.`
      );
    }

    const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const event: AttendanceEvent = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employmentId: params.employmentId,
      eventType: params.eventType,
      eventTimestamp: timestamp,
      source: params.source || 'APP',
      deviceId: params.deviceId,
      verificationStatus: 'VERIFIED',
      createdAt: new Date().toISOString(),
    };

    this.events.push(event);
    return event;
  }

  public getEventsForEmployee(employmentId: string): AttendanceEvent[] {
    return this.events.filter((e) => e.employmentId === employmentId);
  }

  /**
   * Reconciles daily raw attendance into a timesheet record.
   */
  public reconcileDailyTimesheet(params: {
    tenantId: string;
    propertyId: string;
    employmentId: string;
    workDate: string;
    scheduledHours?: number;
    approvedOvertimeHours?: number;
  }): Timesheet {
    const key = `${params.employmentId}:${params.workDate}`;
    const scheduled = params.scheduledHours ?? 8.0;

    // Find clock events for this day
    const dayEvents = this.events.filter(
      (e) => e.employmentId === params.employmentId && e.eventTimestamp.startsWith(params.workDate)
    );

    const clockIn = dayEvents.find((e) => e.eventType === 'CLOCK_IN');
    const clockOut = dayEvents.find((e) => e.eventType === 'CLOCK_OUT');

    let regularHours = 0;
    let unapprovedOvertime = 0;
    let hasMissedPunch = false;

    if (clockIn && clockOut) {
      const inMs = new Date(clockIn.eventTimestamp).getTime();
      const outMs = new Date(clockOut.eventTimestamp).getTime();
      const workedHours = Math.max(0, (outMs - inMs) / 3600000);

      regularHours = Math.min(scheduled, workedHours);
      if (workedHours > scheduled) {
        unapprovedOvertime = workedHours - scheduled;
      }
    } else if (clockIn && !clockOut) {
      hasMissedPunch = true;
      regularHours = 0;
    }

    const timesheet: Timesheet = {
      id: `ts_${params.employmentId}_${params.workDate}`,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employmentId: params.employmentId,
      workDate: params.workDate,
      scheduledHours: scheduled,
      regularHours,
      approvedOvertimeHours: params.approvedOvertimeHours ?? 0,
      unapprovedOvertimeHours: unapprovedOvertime,
      paidLeaveHours: 0,
      status: hasMissedPunch ? 'DISPUTED' : 'PENDING_REVIEW',
      hasMissedPunch,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.timesheets.set(key, timesheet);
    return timesheet;
  }

  public getTimesheet(employmentId: string, workDate: string): Timesheet | undefined {
    return this.timesheets.get(`${employmentId}:${workDate}`);
  }

  /**
   * Submits an audited timesheet correction request.
   */
  public submitCorrection(params: {
    timesheetId: string;
    originalEventId?: string;
    requestedTimestamp: string;
    reason: string;
    requestedBy: string;
  }): TimesheetCorrection {
    const id = `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const correction: TimesheetCorrection = {
      id,
      timesheetId: params.timesheetId,
      originalEventId: params.originalEventId,
      requestedTimestamp: params.requestedTimestamp,
      reason: params.reason,
      requestedBy: params.requestedBy,
      status: 'PENDING_REVIEW',
      createdAt: new Date().toISOString(),
    };

    this.corrections.set(id, correction);
    return correction;
  }

  /**
   * Approves a timesheet correction, updating the timesheet hours without mutating raw clock events.
   */
  public approveCorrection(params: {
    correctionId: string;
    approvedBy: string;
    reconciledRegularHours: number;
    reconciledOvertimeHours?: number;
  }): TimesheetCorrection {
    const correction = this.corrections.get(params.correctionId);
    if (!correction) {
      throw new Error(`Correction not found: ${params.correctionId}`);
    }

    correction.status = 'APPROVED';
    correction.approvedBy = params.approvedBy;
    correction.resolvedAt = new Date().toISOString();

    // Update timesheet
    for (const ts of this.timesheets.values()) {
      if (ts.id === correction.timesheetId) {
        ts.regularHours = params.reconciledRegularHours;
        ts.approvedOvertimeHours = params.reconciledOvertimeHours ?? ts.approvedOvertimeHours;
        ts.hasMissedPunch = false;
        ts.status = 'CORRECTED';
        ts.updatedAt = new Date().toISOString();
        break;
      }
    }

    return correction;
  }

  /**
   * Approves timesheet locking it for payroll.
   */
  public approveTimesheet(employmentId: string, workDate: string, approvedBy: string): Timesheet {
    const key = `${employmentId}:${workDate}`;
    const ts = this.timesheets.get(key);
    if (!ts) {
      throw new Error(`Timesheet not found for ${key}`);
    }

    ts.status = 'APPROVED';
    ts.approvedBy = approvedBy;
    ts.approvedAt = new Date().toISOString();
    ts.updatedAt = new Date().toISOString();
    return ts;
  }
}

export const attendanceTimesheetService = new AttendanceTimesheetService();
