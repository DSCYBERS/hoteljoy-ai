import crypto from 'node:crypto';

export type WorkforceRequestStatus =
  | 'REQUESTED'
  | 'ELIGIBILITY_CHECK'
  | 'SOURCE_MANAGER_REVIEW'
  | 'DESTINATION_MANAGER_REVIEW'
  | 'EMPLOYEE_APPROVAL_IF_REQUIRED'
  | 'LEGAL_POLICY_REVIEW'
  | 'APPROVED'
  | 'CANONICAL_ASSIGNMENT_PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'RECONCILIATION_REQUIRED'
  | 'CANCELLED';

export interface CrossPropertyStaffingRequest {
  id: string;
  networkId: string;
  sourcePropertyId: string;
  sourceLegalEntityId: string;
  targetPropertyId: string;
  targetLegalEntityId: string;
  roleNeeded: string;
  requiredQualifications: string[];
  requestedDates: { start: string; end: string };
  workerId?: string;
  workerQualifications?: string[];
  workerRestHours?: number;
  workerOnApprovedLeave?: boolean;
  hasIntercompanyStaffingAgreement: boolean;
  sourceManagerApproved: boolean;
  targetManagerApproved: boolean;
  employeeConsented: boolean;
  status: WorkforceRequestStatus;
  expiresAt: string;
  createdAt: string;
}

export class CrossPropertyWorkforceService {
  private requests = new Map<string, CrossPropertyStaffingRequest>();

  public createRequest(
    params: Omit<
      CrossPropertyStaffingRequest,
      | 'id'
      | 'status'
      | 'createdAt'
      | 'sourceManagerApproved'
      | 'targetManagerApproved'
      | 'employeeConsented'
      | 'expiresAt'
    > & { ttlHours?: number }
  ): CrossPropertyStaffingRequest {
    const ttl = params.ttlHours || 48;
    const expiresAt = new Date(Date.now() + ttl * 3600 * 1000).toISOString();

    const req: CrossPropertyStaffingRequest = {
      ...params,
      id: `wfreq_${crypto.randomUUID()}`,
      sourceManagerApproved: false,
      targetManagerApproved: false,
      employeeConsented: false,
      status: 'REQUESTED',
      expiresAt,
      createdAt: new Date().toISOString(),
    };

    this.requests.set(req.id, req);
    return req;
  }

  public evaluateAndApprove(
    requestId: string,
    actors: {
      sourceManagerApproved: boolean;
      targetManagerApproved: boolean;
      employeeConsented: boolean;
    }
  ): CrossPropertyStaffingRequest {
    const r = this.requests.get(requestId);
    if (!r) throw new Error(`Staffing request ${requestId} not found.`);

    // 1. Expiration check
    if (new Date() > new Date(r.expiresAt)) {
      r.status = 'FAILED';
      throw new Error(`Staffing request ${requestId} has expired.`);
    }

    // 2. Legal Employer Boundary check
    if (r.sourceLegalEntityId !== r.targetLegalEntityId && !r.hasIntercompanyStaffingAgreement) {
      r.status = 'FAILED';
      throw new Error('Cross-property staffing blocked: Different legal entities without valid intercompany agreement.');
    }

    // 3. Worker Qualifications check
    if (r.workerQualifications) {
      const workerSet = new Set(r.workerQualifications);
      for (const reqQ of r.requiredQualifications) {
        if (!workerSet.has(reqQ)) {
          r.status = 'FAILED';
          throw new Error(`Worker lacks mandatory qualification: ${reqQ}`);
        }
      }
    }

    // 4. Approved Leave Conflict check
    if (r.workerOnApprovedLeave) {
      r.status = 'FAILED';
      throw new Error('Worker cannot be assigned: Approved vacation/sick leave conflict.');
    }

    // 5. Rest Period check
    if (r.workerRestHours !== undefined && r.workerRestHours < 11) {
      r.status = 'FAILED';
      throw new Error(`Statutory rest period violation: Worker has only ${r.workerRestHours}h rest (min 11h required).`);
    }

    // 6. Source and Target Manager approvals
    r.sourceManagerApproved = actors.sourceManagerApproved;
    r.targetManagerApproved = actors.targetManagerApproved;
    r.employeeConsented = actors.employeeConsented;

    if (!r.sourceManagerApproved) {
      r.status = 'FAILED';
      throw new Error('Source property department manager denied staff loan request.');
    }
    if (!r.targetManagerApproved) {
      r.status = 'FAILED';
      throw new Error('Destination property manager rejected staff loan candidate.');
    }
    if (!r.employeeConsented) {
      r.status = 'EMPLOYEE_APPROVAL_IF_REQUIRED';
      return r;
    }

    r.status = 'CONFIRMED';
    return r;
  }

  public getRequest(id: string): CrossPropertyStaffingRequest | undefined {
    return this.requests.get(id);
  }

  public clearAll(): void {
    this.requests.clear();
  }
}

export const crossPropertyWorkforce = new CrossPropertyWorkforceService();
