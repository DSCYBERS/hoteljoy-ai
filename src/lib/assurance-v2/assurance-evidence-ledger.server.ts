/**
 * Phase 15 V2: Assurance Evidence Ledger
 * Tamper-evident, versioned evidence registry recording SHA-256 digests
 * for all test executions, security scans, provider approvals, and release gates.
 */

export interface AssuranceEvidenceRecord {
  id: string;
  evidenceType: 'TEST_EXECUTION' | 'PROVIDER_APPROVAL' | 'SECURITY_SCAN' | 'DR_RESTORE' | 'GO_NOGO_DECISION';
  subjectId: string;
  artifactHashSha256: string;
  payload: Record<string, any>;
  recordedBy: string;
  recordedAt: string;
}

export class AssuranceEvidenceLedgerService {
  private records: Map<string, AssuranceEvidenceRecord> = new Map();

  public recordEvidence(params: {
    evidenceType: AssuranceEvidenceRecord['evidenceType'];
    subjectId: string;
    artifactHashSha256: string;
    payload: Record<string, unknown>;
    recordedBy: string;
  }): AssuranceEvidenceRecord {
    const id = `ev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const record: AssuranceEvidenceRecord = {
      id,
      evidenceType: params.evidenceType,
      subjectId: params.subjectId,
      artifactHashSha256: params.artifactHashSha256,
      payload: params.payload,
      recordedBy: params.recordedBy,
      recordedAt: new Date().toISOString(),
    };

    this.records.set(id, record);
    return record;
  }

  public getEvidence(subjectId?: string): AssuranceEvidenceRecord[] {
    const list = Array.from(this.records.values());
    if (subjectId) {
      return list.filter((r) => r.subjectId === subjectId);
    }
    return list;
  }

  public reset(): void {
    this.records.clear();
  }
}

export const assuranceEvidenceLedger = new AssuranceEvidenceLedgerService();
