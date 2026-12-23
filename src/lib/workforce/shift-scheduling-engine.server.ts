/**
 * Phase 13: Shift Scheduling Engine & Roster Management
 * Shift Templates, Overnight Shifts, Roster Versioning & Peer Shift Swaps
 */

import { employeeMasterService } from './employee-master.server';
import { laborPolicyEngine } from './labor-policy-engine.server';

export interface ShiftTemplate {
  id: string;
  tenantId: string;
  propertyId: string;
  department: string;
  code: string;
  name: string;
  startTime: string; // '07:00'
  endTime: string; // '15:00'
  durationHours: number;
  isOvernight: boolean;
  createdAt: string;
}

export type RosterStatus =
  | 'DRAFT'
  | 'VALIDATING'
  | 'CONFLICTED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'AMENDED'
  | 'CANCELLED'
  | 'ARCHIVED';

export interface ShiftRoster {
  id: string;
  tenantId: string;
  propertyId: string;
  department: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: RosterStatus;
  version: number;
  assignments: RosterAssignment[];
  publishedAt?: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RosterAssignment {
  id: string;
  rosterId: string;
  employmentId: string;
  shiftTemplateId: string;
  shiftDate: string; // YYYY-MM-DD
  startTime: string; // ISO
  endTime: string; // ISO
  roleCode: string;
  status: 'SCHEDULED' | 'SWAPPED' | 'CANCELLED' | 'COMPLETED';
}

export interface ShiftSwapRequest {
  id: string;
  tenantId: string;
  propertyId: string;
  rosterId: string;
  sourceAssignmentId: string;
  sourceEmployeeId: string;
  targetEmployeeId: string;
  targetAssignmentId?: string;
  peerAccepted: boolean;
  status: 'PENDING_PEER' | 'PENDING_MANAGER' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  managerApprovedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export class ShiftSchedulingEngineService {
  private templates: Map<string, ShiftTemplate> = new Map();
  private rosters: Map<string, ShiftRoster> = new Map();
  private swaps: Map<string, ShiftSwapRequest> = new Map();

  public reset(): void {
    this.templates.clear();
    this.rosters.clear();
    this.swaps.clear();
  }

  /**
   * Registers a shift template (handles overnight shifts crossing midnight).
   */
  public createTemplate(params: {
    tenantId: string;
    propertyId: string;
    department: string;
    code: string;
    name: string;
    startTime: string;
    endTime: string;
    durationHours?: number;
    isOvernight?: boolean;
  }): ShiftTemplate {
    const id = `tmpl_${params.code.toLowerCase()}_${params.department.toLowerCase()}`;
    const startHour = parseInt(params.startTime.split(':')[0], 10);
    const endHour = parseInt(params.endTime.split(':')[0], 10);
    const isOvernight = params.isOvernight ?? endHour < startHour;

    let durationHours = params.durationHours;
    if (!durationHours) {
      durationHours = isOvernight ? 24 - startHour + endHour : endHour - startHour;
    }

    const template: ShiftTemplate = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      department: params.department,
      code: params.code,
      name: params.name,
      startTime: params.startTime,
      endTime: params.endTime,
      durationHours,
      isOvernight,
      createdAt: new Date().toISOString(),
    };

    this.templates.set(id, template);
    return template;
  }

  public getTemplate(templateId: string): ShiftTemplate | undefined {
    return this.templates.get(templateId);
  }

  /**
   * Creates a weekly roster draft.
   */
  public createRoster(params: {
    tenantId: string;
    propertyId: string;
    department: string;
    startDate: string;
    endDate: string;
  }): ShiftRoster {
    const id = `roster_${params.propertyId}_${params.department}_${params.startDate}`;
    const now = new Date().toISOString();

    const roster: ShiftRoster = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      department: params.department,
      startDate: params.startDate,
      endDate: params.endDate,
      status: 'DRAFT',
      version: 1,
      assignments: [],
      createdAt: now,
      updatedAt: now,
    };

    this.rosters.set(id, roster);
    return roster;
  }

  public getRoster(rosterId: string): ShiftRoster | undefined {
    return this.rosters.get(rosterId);
  }

  /**
   * Adds an assignment to a roster with overlap and employment date checks.
   */
  public addAssignment(params: {
    rosterId: string;
    employmentId: string;
    shiftTemplateId: string;
    shiftDate: string;
    roleCode: string;
  }): RosterAssignment {
    const roster = this.rosters.get(params.rosterId);
    if (!roster) {
      throw new Error(`Roster not found: ${params.rosterId}`);
    }

    const employment = employeeMasterService.getEmployment(params.employmentId);
    if (!employment) {
      throw new Error(`Employment not found: ${params.employmentId}`);
    }

    // Date sanity check
    if (params.shiftDate < employment.startDate) {
      throw new Error(`Cannot schedule employee prior to employment start date (${employment.startDate})`);
    }
    if (employment.endDate && params.shiftDate > employment.endDate) {
      throw new Error(`Cannot schedule employee after separation date (${employment.endDate})`);
    }

    const template = this.templates.get(params.shiftTemplateId);
    if (!template) {
      throw new Error(`Shift template not found: ${params.shiftTemplateId}`);
    }

    // Construct start and end timestamps (handling overnight)
    const startTime = new Date(`${params.shiftDate}T${template.startTime}:00Z`).toISOString();
    let endTime: string;
    if (template.isOvernight) {
      const nextDay = new Date(new Date(`${params.shiftDate}T00:00:00Z`).getTime() + 86400000)
        .toISOString()
        .split('T')[0];
      endTime = new Date(`${nextDay}T${template.endTime}:00Z`).toISOString();
    } else {
      endTime = new Date(`${params.shiftDate}T${template.endTime}:00Z`).toISOString();
    }

    // Check for overlapping shifts for the same employee
    const overlaps = roster.assignments.some(
      (a) =>
        a.employmentId === params.employmentId &&
        a.shiftDate === params.shiftDate &&
        a.status === 'SCHEDULED'
    );
    if (overlaps) {
      throw new Error(
        `Overlapping shift detected: Employee is already scheduled for date ${params.shiftDate}`
      );
    }

    const assignment: RosterAssignment = {
      id: `assign_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      rosterId: params.rosterId,
      employmentId: params.employmentId,
      shiftTemplateId: params.shiftTemplateId,
      shiftDate: params.shiftDate,
      startTime,
      endTime,
      roleCode: params.roleCode,
      status: 'SCHEDULED',
    };

    roster.assignments.push(assignment);
    roster.updatedAt = new Date().toISOString();
    return assignment;
  }

  /**
   * Approves and publishes a roster.
   */
  public publishRoster(rosterId: string, approvedBy: string): ShiftRoster {
    const roster = this.rosters.get(rosterId);
    if (!roster) {
      throw new Error(`Roster not found: ${rosterId}`);
    }

    if (roster.status === 'PUBLISHED') {
      // Create versioned amendment
      roster.version += 1;
      roster.status = 'AMENDED';
    } else {
      roster.status = 'PUBLISHED';
    }

    roster.approvedBy = approvedBy;
    roster.publishedAt = new Date().toISOString();
    roster.updatedAt = new Date().toISOString();
    return roster;
  }

  /**
   * Initiates a peer shift swap request.
   */
  public requestShiftSwap(params: {
    tenantId: string;
    propertyId: string;
    rosterId: string;
    sourceAssignmentId: string;
    sourceEmployeeId: string;
    targetEmployeeId: string;
    targetAssignmentId?: string;
  }): ShiftSwapRequest {
    const roster = this.rosters.get(params.rosterId);
    if (!roster) throw new Error('Roster not found');

    const sourceAssign = roster.assignments.find((a) => a.id === params.sourceAssignmentId);
    if (!sourceAssign) throw new Error('Source assignment not found');

    const id = `swap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const swap: ShiftSwapRequest = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      rosterId: params.rosterId,
      sourceAssignmentId: params.sourceAssignmentId,
      sourceEmployeeId: params.sourceEmployeeId,
      targetEmployeeId: params.targetEmployeeId,
      targetAssignmentId: params.targetAssignmentId,
      peerAccepted: false,
      status: 'PENDING_PEER',
      createdAt: new Date().toISOString(),
    };

    this.swaps.set(id, swap);
    return swap;
  }

  /**
   * Peer accepts shift swap.
   */
  public acceptShiftSwapByPeer(swapId: string): ShiftSwapRequest {
    const swap = this.swaps.get(swapId);
    if (!swap) throw new Error('Swap request not found');

    swap.peerAccepted = true;
    swap.status = 'PENDING_MANAGER';
    return swap;
  }

  /**
   * Manager approves shift swap and updates roster assignments.
   */
  public approveShiftSwapByManager(swapId: string, managerId: string): ShiftSwapRequest {
    const swap = this.swaps.get(swapId);
    if (!swap) throw new Error('Swap request not found');

    if (!swap.peerAccepted) {
      throw new Error('Cannot approve swap before peer employee accepts');
    }

    const roster = this.rosters.get(swap.rosterId);
    if (!roster) throw new Error('Roster not found');

    const sourceAssign = roster.assignments.find((a) => a.id === swap.sourceAssignmentId);
    if (sourceAssign) {
      sourceAssign.employmentId = swap.targetEmployeeId;
      sourceAssign.status = 'SWAPPED';
    }

    if (swap.targetAssignmentId) {
      const targetAssign = roster.assignments.find((a) => a.id === swap.targetAssignmentId);
      if (targetAssign) {
        targetAssign.employmentId = swap.sourceEmployeeId;
        targetAssign.status = 'SWAPPED';
      }
    }

    swap.status = 'APPROVED';
    swap.managerApprovedBy = managerId;
    swap.resolvedAt = new Date().toISOString();
    return swap;
  }

  public getSwap(swapId: string): ShiftSwapRequest | undefined {
    return this.swaps.get(swapId);
  }
}

export const shiftSchedulingEngine = new ShiftSchedulingEngineService();
