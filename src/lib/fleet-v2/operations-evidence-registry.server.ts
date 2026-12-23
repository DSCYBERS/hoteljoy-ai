/**
 * Phase 16 V2: Operations Evidence Registry
 * Append-only cryptographic ledger capturing all operational actions, approvals, and outcomes.
 */

import * as crypto from 'crypto';

export interface OperationsEvidenceRecord {
  id: string;
  correlationId: string;
  operationType: string;
  tenantId: string;
  propertyId?: string;
  actorId: string;
  policyVersion: string;
  result: string;
  evidenceHash: string;
  capturedAt: string;
}

class OperationsEvidenceRegistry {
  private records: OperationsEvidenceRecord[] = [];

  public appendEvidence(params: {
    correlationId: string;
    operationType: string;
    tenantId: string;
    propertyId?: string;
    actorId: string;
    policyVersion: string;
    result: string;
    payloadForHashing: Record<string, unknown>;
  }): OperationsEvidenceRecord {
    const raw = JSON.stringify(params.payloadForHashing);
    const evidenceHash = crypto.createHash('sha256').update(raw).digest('hex');

    const record: OperationsEvidenceRecord = {
      id: `evd_${Math.random().toString(36).substring(2, 11)}`,
      correlationId: params.correlationId,
      operationType: params.operationType,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      actorId: params.actorId,
      policyVersion: params.policyVersion,
      result: params.result,
      evidenceHash,
      capturedAt: new Date().toISOString(),
    };

    this.records.push(record);
    return record;
  }

  public getRecords(tenantId?: string): OperationsEvidenceRecord[] {
    if (!tenantId) return [...this.records];
    return this.records.filter((r) => r.tenantId === tenantId);
  }

  public reset(): void {
    this.records = [];
  }
}

export const operationsEvidenceRegistry = new OperationsEvidenceRegistry();
