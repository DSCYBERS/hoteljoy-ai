/**
 * Phase 13 V2: Cross-Hotel Workforce Exchange & Inter-Property Staffing
 * Coordinates temporary relief staffing across properties with shared legal employers,
 * cumulative hours tracking, and cost allocations.
 */

export interface CrossPropertyReliefRequest {
  id: string;
  tenantId: string;
  requestingPropertyId: string;
  lendingPropertyId: string;
  legalEmployerId: string;
  department: string;
  roleRequired: string;
  startTime: string;
  endTime: string;
  workerCount: number;
  assignedWorkerIds: string[];
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'FULFILLED' | 'CANCELLED';
  lendingManagerApprovedBy?: string;
  receivingManagerApprovedBy?: string;
  hrDirectorApprovedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrossPropertyCostAllocation {
  id: string;
  tenantId: string;
  reliefRequestId: string;
  employeeId: string;
  sourcePropertyId: string;
  targetPropertyId: string;
  allocatedAmountMinorUnits: number;
  currency: string;
  glJournalEntryId?: string;
  allocatedAt: string;
}

export class CrossPropertyExchangeService {
  private reliefRequests: Map<string, CrossPropertyReliefRequest> = new Map();
  private costAllocations: Map<string, CrossPropertyCostAllocation[]> = new Map(); // key: reliefRequestId

  public reset(): void {
    this.reliefRequests.clear();
    this.costAllocations.clear();
  }

  public createReliefRequest(params: {
    id: string;
    tenantId: string;
    requestingPropertyId: string;
    lendingPropertyId: string;
    legalEmployerId: string;
    department: string;
    roleRequired: string;
    startTime: string;
    endTime: string;
    workerCount?: number;
  }): CrossPropertyReliefRequest {
    if (params.requestingPropertyId === params.lendingPropertyId) {
      throw new Error('Requesting and lending properties must be distinct for cross-property relief.');
    }

    const req: CrossPropertyReliefRequest = {
      id: params.id,
      tenantId: params.tenantId,
      requestingPropertyId: params.requestingPropertyId,
      lendingPropertyId: params.lendingPropertyId,
      legalEmployerId: params.legalEmployerId,
      department: params.department,
      roleRequired: params.roleRequired,
      startTime: params.startTime,
      endTime: params.endTime,
      workerCount: params.workerCount || 1,
      assignedWorkerIds: [],
      status: 'PENDING_APPROVAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.reliefRequests.set(params.id, req);
    return req;
  }

  public getReliefRequest(id: string): CrossPropertyReliefRequest | undefined {
    return this.reliefRequests.get(id);
  }

  /**
   * Approves the cross-property request. Requires lending manager, receiving manager, and HR approval.
   */
  public approveReliefRequest(params: {
    requestId: string;
    lendingManagerUserId: string;
    receivingManagerUserId: string;
    hrDirectorUserId: string;
    assignedWorkerIds: string[];
    cumulativeHoursPerWorker?: Map<string, number>;
    maxWeeklyHoursAllowed?: number;
  }): CrossPropertyReliefRequest {
    const req = this.reliefRequests.get(params.requestId);
    if (!req) throw new Error(`Relief request not found: ${params.requestId}`);

    const maxWeekly = params.maxWeeklyHoursAllowed ?? 48.0;
    const shiftHours =
      (new Date(req.endTime).getTime() - new Date(req.startTime).getTime()) / (1000 * 60 * 60);

    // Validate cumulative hours across both properties
    if (params.cumulativeHoursPerWorker) {
      for (const workerId of params.assignedWorkerIds) {
        const currentHours = params.cumulativeHoursPerWorker.get(workerId) || 0;
        if (currentHours + shiftHours > maxWeekly) {
          throw new Error(
            `Worker ${workerId} cumulative hours across properties would exceed ${maxWeekly}h cap (${(currentHours + shiftHours).toFixed(1)}h).`
          );
        }
      }
    }

    req.lendingManagerApprovedBy = params.lendingManagerUserId;
    req.receivingManagerApprovedBy = params.receivingManagerUserId;
    req.hrDirectorApprovedBy = params.hrDirectorUserId;
    req.assignedWorkerIds = params.assignedWorkerIds;
    req.status = 'APPROVED';
    req.updatedAt = new Date().toISOString();
    return req;
  }

  /**
   * Records secondary cost allocation from lending property to receiving property.
   */
  public recordCostAllocation(params: {
    id: string;
    tenantId: string;
    reliefRequestId: string;
    employeeId: string;
    sourcePropertyId: string;
    targetPropertyId: string;
    allocatedAmountMinorUnits: number;
    currency?: string;
  }): CrossPropertyCostAllocation {
    const allocation: CrossPropertyCostAllocation = {
      id: params.id,
      tenantId: params.tenantId,
      reliefRequestId: params.reliefRequestId,
      employeeId: params.employeeId,
      sourcePropertyId: params.sourcePropertyId,
      targetPropertyId: params.targetPropertyId,
      allocatedAmountMinorUnits: params.allocatedAmountMinorUnits,
      currency: params.currency || 'INR',
      allocatedAt: new Date().toISOString(),
    };

    const list = this.costAllocations.get(params.reliefRequestId) || [];
    list.push(allocation);
    this.costAllocations.set(params.reliefRequestId, list);
    return allocation;
  }

  public getCostAllocations(reliefRequestId: string): CrossPropertyCostAllocation[] {
    return this.costAllocations.get(reliefRequestId) || [];
  }
}

export const crossPropertyExchangeService = new CrossPropertyExchangeService();
