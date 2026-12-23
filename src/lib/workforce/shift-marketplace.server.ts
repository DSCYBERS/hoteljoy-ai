/**
 * Phase 13 V2: Employee Shift Marketplace & Change Notice Engine
 * Implements voluntary peer shift swaps, open shift claims, and full 10-state workflow.
 */

export type MarketplaceStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'PENDING_EMPLOYEE_ACCEPTANCE'
  | 'POLICY_VALIDATING'
  | 'PENDING_MANAGER_APPROVAL'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'WITHDRAWN'
  | 'EXPIRED';

export interface ShiftMarketplaceRequest {
  id: string;
  tenantId: string;
  propertyId: string;
  requestType: 'OPEN_SHIFT_CLAIM' | 'PEER_SWAP';
  originalShiftId: string;
  targetShiftId?: string;
  initiatingEmployeeId: string;
  counterpartyEmployeeId?: string;
  status: MarketplaceStatus;
  policyEvaluationId?: string;
  managerDecisionBy?: string;
  managerDecisionAt?: string;
  managerDecisionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftChangeAcknowledgment {
  id: string;
  tenantId: string;
  rosterId: string;
  shiftId: string;
  employeeId: string;
  previousStart?: string;
  newStart: string;
  noticeHoursGiven: number;
  acknowledgedAt?: string;
  deliveryStatus: 'PENDING' | 'DELIVERED' | 'ACKNOWLEDGED';
}

export class ShiftMarketplaceService {
  private requests: Map<string, ShiftMarketplaceRequest> = new Map();
  private acknowledgments: Map<string, ShiftChangeAcknowledgment[]> = new Map(); // key: employeeId

  public reset(): void {
    this.requests.clear();
    this.acknowledgments.clear();
  }

  // --- Open Shift / Peer Swap Creation ---
  public createRequest(params: {
    id: string;
    tenantId: string;
    propertyId: string;
    requestType: 'OPEN_SHIFT_CLAIM' | 'PEER_SWAP';
    originalShiftId: string;
    targetShiftId?: string;
    initiatingEmployeeId: string;
    counterpartyEmployeeId?: string;
  }): ShiftMarketplaceRequest {
    const initialStatus: MarketplaceStatus =
      params.requestType === 'OPEN_SHIFT_CLAIM' ? 'OPEN' : 'PENDING_EMPLOYEE_ACCEPTANCE';

    const req: ShiftMarketplaceRequest = {
      id: params.id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      requestType: params.requestType,
      originalShiftId: params.originalShiftId,
      targetShiftId: params.targetShiftId,
      initiatingEmployeeId: params.initiatingEmployeeId,
      counterpartyEmployeeId: params.counterpartyEmployeeId,
      status: initialStatus,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.requests.set(params.id, req);
    return req;
  }

  public getRequest(id: string): ShiftMarketplaceRequest | undefined {
    return this.requests.get(id);
  }

  /**
   * Counterparty employee accepts the swap proposal.
   * INVARIANT: Does NOT directly publish the swap to the live roster.
   * Moves status to POLICY_VALIDATING.
   */
  public acceptSwapOffer(requestId: string, acceptingEmployeeId: string): ShiftMarketplaceRequest {
    const req = this.requests.get(requestId);
    if (!req) throw new Error(`Marketplace request not found: ${requestId}`);
    if (req.status !== 'PENDING_EMPLOYEE_ACCEPTANCE') {
      throw new Error(`Cannot accept request in status ${req.status}. Must be PENDING_EMPLOYEE_ACCEPTANCE.`);
    }

    req.counterpartyEmployeeId = acceptingEmployeeId;
    req.status = 'POLICY_VALIDATING';
    req.updatedAt = new Date().toISOString();
    return req;
  }

  /**
   * Policy engine validation step.
   */
  public recordPolicyValidation(requestId: string, passed: boolean, evaluationId: string): ShiftMarketplaceRequest {
    const req = this.requests.get(requestId);
    if (!req) throw new Error(`Marketplace request not found: ${requestId}`);

    req.policyEvaluationId = evaluationId;
    if (passed) {
      req.status = 'PENDING_MANAGER_APPROVAL';
    } else {
      req.status = 'REJECTED';
      req.managerDecisionReason = 'Failed labor policy validation (Rest / Max Hours constraint).';
    }
    req.updatedAt = new Date().toISOString();
    return req;
  }

  /**
   * Manager review: approve or reject.
   */
  public reviewRequest(
    requestId: string,
    managerUserId: string,
    approved: boolean,
    reason?: string
  ): ShiftMarketplaceRequest {
    const req = this.requests.get(requestId);
    if (!req) throw new Error(`Marketplace request not found: ${requestId}`);
    if (req.status !== 'PENDING_MANAGER_APPROVAL') {
      throw new Error(`Cannot review request in status ${req.status}. Must be PENDING_MANAGER_APPROVAL.`);
    }

    req.managerDecisionBy = managerUserId;
    req.managerDecisionAt = new Date().toISOString();
    req.managerDecisionReason = reason;
    req.status = approved ? 'APPROVED' : 'REJECTED';
    req.updatedAt = new Date().toISOString();
    return req;
  }

  /**
   * Publishes the approved swap to the live roster version.
   */
  public publishSwap(requestId: string): ShiftMarketplaceRequest {
    const req = this.requests.get(requestId);
    if (!req) throw new Error(`Marketplace request not found: ${requestId}`);
    if (req.status !== 'APPROVED') {
      throw new Error(`Cannot publish swap in status ${req.status}. Manager approval required first.`);
    }

    req.status = 'PUBLISHED';
    req.updatedAt = new Date().toISOString();
    return req;
  }

  // --- Shift Change Notice & Acknowledgment ---
  public issueShiftChangeNotice(params: {
    id: string;
    tenantId: string;
    rosterId: string;
    shiftId: string;
    employeeId: string;
    previousStart?: string;
    newStart: string;
    noticeHoursGiven: number;
  }): ShiftChangeAcknowledgment {
    const ack: ShiftChangeAcknowledgment = {
      id: params.id,
      tenantId: params.tenantId,
      rosterId: params.rosterId,
      shiftId: params.shiftId,
      employeeId: params.employeeId,
      previousStart: params.previousStart,
      newStart: params.newStart,
      noticeHoursGiven: params.noticeHoursGiven,
      deliveryStatus: 'DELIVERED',
    };

    const list = this.acknowledgments.get(params.employeeId) || [];
    list.push(ack);
    this.acknowledgments.set(params.employeeId, list);
    return ack;
  }

  public acknowledgeNotice(employeeId: string, ackId: string): ShiftChangeAcknowledgment {
    const list = this.acknowledgments.get(employeeId) || [];
    const ack = list.find((a) => a.id === ackId);
    if (!ack) throw new Error(`Shift change acknowledgment not found: ${ackId}`);

    ack.acknowledgedAt = new Date().toISOString();
    ack.deliveryStatus = 'ACKNOWLEDGED';
    return ack;
  }
}

export const shiftMarketplaceService = new ShiftMarketplaceService();
