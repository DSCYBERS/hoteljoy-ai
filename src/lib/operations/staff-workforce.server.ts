/**
 * Staff & Workforce Operations Service (Phase 4)
 * Manages employee departments, shifts, rosters, attendance, and shift handovers.
 */

export interface StaffShift {
  id: string;
  propertyId: string;
  name: string; // "Morning Shift", "Afternoon Shift", "Night Shift"
  department: 'FRONT_DESK' | 'HOUSEKEEPING' | 'MAINTENANCE' | 'KITCHEN' | 'RESTAURANT' | 'MANAGEMENT';
  startTime: string; // "07:00"
  endTime: string;   // "15:30"
}

export interface ShiftRosterEntry {
  id: string;
  propertyId: string;
  staffId: string;
  staffName: string;
  role: string;
  shiftId: string;
  shiftName: string;
  rosterDate: string; // YYYY-MM-DD
  status: 'SCHEDULED' | 'ATTENDED' | 'ABSENT' | 'ON_LEAVE';
  notes?: string;
}

export interface ShiftHandoverNote {
  id: string;
  propertyId: string;
  department: StaffShift['department'];
  fromShiftName: string;
  toShiftName: string;
  recordedByStaffId: string;
  recordedByStaffName: string;
  summary: string;
  pendingMatters: string[];
  acknowledgedByStaffId?: string;
  createdAt: string;
}

export class StaffWorkforceService {
  private static roster: Map<string, ShiftRosterEntry> = new Map();
  private static handovers: Map<string, ShiftHandoverNote> = new Map();

  /**
   * Schedules a staff member for a roster date.
   */
  static scheduleShift(params: Omit<ShiftRosterEntry, 'id'>): ShiftRosterEntry {
    const id = `rost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const entry: ShiftRosterEntry = { id, ...params };
    this.roster.set(id, entry);
    return entry;
  }

  /**
   * Records attendance for a roster shift.
   */
  static recordAttendance(rosterId: string, status: 'ATTENDED' | 'ABSENT' | 'ON_LEAVE'): ShiftRosterEntry {
    const entry = this.roster.get(rosterId);
    if (!entry) throw new Error('Roster entry not found.');

    entry.status = status;
    this.roster.set(rosterId, entry);
    return entry;
  }

  /**
   * Submits a department shift handover report.
   */
  static recordShiftHandover(params: Omit<ShiftHandoverNote, 'id' | 'createdAt'>): ShiftHandoverNote {
    const id = `hnd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const handover: ShiftHandoverNote = {
      id,
      ...params,
      createdAt: new Date().toISOString(),
    };
    this.handovers.set(id, handover);
    return handover;
  }

  /**
   * Lists active roster entries for a date and property.
   */
  static getRoster(propertyId: string, date: string): ShiftRosterEntry[] {
    return Array.from(this.roster.values()).filter(
      (r) => r.propertyId === propertyId && r.rosterDate === date
    );
  }

  /**
   * Lists handover reports for a department.
   */
  static getHandovers(propertyId: string, department: StaffShift['department']): ShiftHandoverNote[] {
    return Array.from(this.handovers.values()).filter(
      (h) => h.propertyId === propertyId && h.department === department
    );
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.roster.clear();
    this.handovers.clear();
  }
}
