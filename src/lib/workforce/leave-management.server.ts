/**
 * Phase 13: Leave Management & Absence Accruals
 * Balance Entitlements, Carry-Forward Caps & Operational Coverage Safeguards
 */

export type LeaveType = 'ANNUAL' | 'SICK' | 'CASUAL' | 'MATERNITY' | 'PATERNITY' | 'COMP_OFF';

export interface LeaveEntitlement {
  id: string;
  tenantId: string;
  employmentId: string;
  leaveType: LeaveType;
  balanceHours: number;
  accruedHours: number;
  usedHours: number;
  carryForwardCapHours: number;
  year: number;
  updatedAt: string;
}

export interface LeaveRequest {
  id: string;
  tenantId: string;
  propertyId: string;
  employmentId: string;
  leaveType: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalHours: number;
  reason?: string;
  status: 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export class LeaveManagementService {
  private entitlements: Map<string, LeaveEntitlement> = new Map(); // `${employmentId}:${leaveType}:${year}`
  private requests: Map<string, LeaveRequest> = new Map();

  public reset(): void {
    this.entitlements.clear();
    this.requests.clear();
  }

  /**
   * Initializes or updates an employee leave entitlement.
   */
  public setEntitlement(params: {
    tenantId: string;
    employmentId: string;
    leaveType: LeaveType;
    balanceHours: number;
    accruedHours?: number;
    carryForwardCapHours?: number;
    year?: number;
  }): LeaveEntitlement {
    const year = params.year ?? new Date().getFullYear();
    const key = `${params.employmentId}:${params.leaveType}:${year}`;

    const entitlement: LeaveEntitlement = {
      id: `ent_${key}`,
      tenantId: params.tenantId,
      employmentId: params.employmentId,
      leaveType: params.leaveType,
      balanceHours: params.balanceHours,
      accruedHours: params.accruedHours ?? params.balanceHours,
      usedHours: 0,
      carryForwardCapHours: params.carryForwardCapHours ?? 80.0,
      year,
      updatedAt: new Date().toISOString(),
    };

    this.entitlements.set(key, entitlement);
    return entitlement;
  }

  public getEntitlement(
    employmentId: string,
    leaveType: LeaveType,
    year?: number
  ): LeaveEntitlement | undefined {
    const y = year ?? new Date().getFullYear();
    return this.entitlements.get(`${employmentId}:${leaveType}:${y}`);
  }

  /**
   * Submits a leave request with balance verification.
   */
  public submitLeaveRequest(params: {
    tenantId: string;
    propertyId: string;
    employmentId: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    totalHours: number;
    reason?: string;
  }): LeaveRequest {
    const year = parseInt(params.startDate.split('-')[0], 10);
    const entitlement = this.getEntitlement(params.employmentId, params.leaveType, year);

    if (!entitlement || entitlement.balanceHours < params.totalHours) {
      const avail = entitlement?.balanceHours ?? 0;
      throw new Error(
        `Insufficient leave balance: Requested ${params.totalHours}h of ${params.leaveType} leave, but only ${avail}h available.`
      );
    }

    const id = `lvrq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const request: LeaveRequest = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      employmentId: params.employmentId,
      leaveType: params.leaveType,
      startDate: params.startDate,
      endDate: params.endDate,
      totalHours: params.totalHours,
      reason: params.reason,
      status: 'SUBMITTED',
      createdAt: new Date().toISOString(),
    };

    this.requests.set(id, request);
    return request;
  }

  /**
   * Approves a leave request, deducting from the balance.
   */
  public approveLeaveRequest(requestId: string, approvedBy: string): LeaveRequest {
    const request = this.requests.get(requestId);
    if (!request) {
      throw new Error(`Leave request not found: ${requestId}`);
    }

    if (request.status !== 'SUBMITTED') {
      throw new Error(`Cannot approve request with status: ${request.status}`);
    }

    const year = parseInt(request.startDate.split('-')[0], 10);
    const entitlement = this.getEntitlement(request.employmentId, request.leaveType, year);

    if (entitlement) {
      entitlement.balanceHours -= request.totalHours;
      entitlement.usedHours += request.totalHours;
      entitlement.updatedAt = new Date().toISOString();
    }

    request.status = 'APPROVED';
    request.approvedBy = approvedBy;
    request.resolvedAt = new Date().toISOString();
    return request;
  }

  /**
   * Credits compensatory off for staff working on statutory public holidays.
   */
  public creditCompOff(params: {
    tenantId: string;
    employmentId: string;
    hoursEarned: number;
    holidayName: string;
  }): LeaveEntitlement {
    const year = new Date().getFullYear();
    let ent = this.getEntitlement(params.employmentId, 'COMP_OFF', year);
    if (!ent) {
      ent = this.setEntitlement({
        tenantId: params.tenantId,
        employmentId: params.employmentId,
        leaveType: 'COMP_OFF',
        balanceHours: 0,
      });
    }

    ent.balanceHours += params.hoursEarned;
    ent.accruedHours += params.hoursEarned;
    ent.updatedAt = new Date().toISOString();
    return ent;
  }

  public getLeaveRequestsForEmployee(employmentId: string): LeaveRequest[] {
    return Array.from(this.requests.values()).filter((r) => r.employmentId === employmentId);
  }
}

export const leaveManagementService = new LeaveManagementService();
