import crypto from 'node:crypto';

export type DecisionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'EXECUTED' | 'STATE_DRIFTED';

export interface DecisionSignature {
  approverId: string;
  approverRole: string;
  signedAt: string;
  signatureToken: string;
}

export interface NetworkDecisionProposal {
  id: string;
  networkId: string;
  title: string;
  businessPurpose: string;
  proposedPayload: Record<string, any>;
  payloadDigest: string; // SHA-256
  expectedResourceVersions: Record<string, number>;
  requiredApproverRoles: string[];
  signatures: DecisionSignature[];
  status: DecisionStatus;
  expiresAt: string;
  createdAt: string;
}

export class NetworkDecisionContractService {
  private decisions = new Map<string, NetworkDecisionProposal>();

  public computeDigest(payload: Record<string, any>): string {
    const canonical = JSON.stringify(payload, Object.keys(payload).sort());
    return crypto.createHash('sha256').update(canonical).digest('hex');
  }

  public createProposal(params: {
    networkId: string;
    title: string;
    businessPurpose: string;
    proposedPayload: Record<string, unknown>;
    expectedResourceVersions: Record<string, number>;
    requiredApproverRoles: string[];
    ttlHours?: number;
  }): NetworkDecisionProposal {
    const digest = this.computeDigest(params.proposedPayload);
    const ttl = params.ttlHours || 24;
    const expiresAt = new Date(Date.now() + ttl * 3600 * 1000).toISOString();

    const proposal: NetworkDecisionProposal = {
      id: `dec_${crypto.randomUUID()}`,
      networkId: params.networkId,
      title: params.title,
      businessPurpose: params.businessPurpose,
      proposedPayload: params.proposedPayload,
      payloadDigest: digest,
      expectedResourceVersions: params.expectedResourceVersions,
      requiredApproverRoles: params.requiredApproverRoles,
      signatures: [],
      status: 'PENDING',
      expiresAt,
      createdAt: new Date().toISOString(),
    };

    this.decisions.set(proposal.id, proposal);
    return proposal;
  }

  public submitApproval(params: {
    decisionId: string;
    approverId: string;
    approverRole: string;
    payloadVerification: Record<string, unknown>;
    currentResourceVersions: Record<string, number>;
  }): NetworkDecisionProposal {
    const dec = this.decisions.get(params.decisionId);
    if (!dec) throw new Error(`Decision ${params.decisionId} not found.`);

    // 1. Check Expiration
    if (new Date() > new Date(dec.expiresAt)) {
      dec.status = 'EXPIRED';
      throw new Error(`Decision ${params.decisionId} has expired.`);
    }

    // 2. Check Approver Role
    if (!dec.requiredApproverRoles.includes(params.approverRole)) {
      throw new Error(`Approver role ${params.approverRole} is not an authorized signatory for this decision.`);
    }

    // 3. Payload Integrity Check (Digest Verification)
    const submittedDigest = this.computeDigest(params.payloadVerification);
    if (submittedDigest !== dec.payloadDigest) {
      throw new Error('Payload Integrity Error: Proposed terms were altered after initial creation (Digest Mismatch).');
    }

    // 4. Resource State Drift Check
    for (const [resKey, expectedVer] of Object.entries(dec.expectedResourceVersions)) {
      const currentVer = params.currentResourceVersions[resKey];
      if (currentVer !== expectedVer) {
        dec.status = 'STATE_DRIFTED';
        throw new Error(
          `Resource State Drift Detected: Resource ${resKey} changed from version ${expectedVer} to ${currentVer}. Fresh review required.`
        );
      }
    }

    // 5. Append Signature
    const sigToken = crypto
      .createHash('sha256')
      .update(`${params.approverId}:${dec.payloadDigest}:${Date.now()}`)
      .digest('hex');

    dec.signatures.push({
      approverId: params.approverId,
      approverRole: params.approverRole,
      signedAt: new Date().toISOString(),
      signatureToken: sigToken,
    });

    // Check if all required roles have signed
    const signedRoles = new Set(dec.signatures.map((s) => s.approverRole));
    const allSigned = dec.requiredApproverRoles.every((role) => signedRoles.has(role));
    if (allSigned) {
      dec.status = 'APPROVED';
    }

    return dec;
  }

  public getProposal(id: string): NetworkDecisionProposal | undefined {
    return this.decisions.get(id);
  }

  public clearAll(): void {
    this.decisions.clear();
  }
}

export const networkDecisionContract = new NetworkDecisionContractService();
