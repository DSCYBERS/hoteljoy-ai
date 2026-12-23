# Phase 17: Contract Lifecycle Management & Execution Verification
## Version Control, Legal Redlines & E-Signature Auditability

### 1. Contract State Machine
```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SALES_REVIEW
    SALES_REVIEW --> FINANCE_REVIEW
    FINANCE_REVIEW --> LEGAL_REVIEW
    LEGAL_REVIEW --> CUSTOMER_REVIEW
    CUSTOMER_REVIEW --> REDLINE_NEGOTIATION: Changes Requested
    REDLINE_NEGOTIATION --> LEGAL_REVIEW: Counter-proposal
    CUSTOMER_REVIEW --> APPROVED_FOR_SIGNATURE: Approved
    APPROVED_FOR_SIGNATURE --> SENT_FOR_SIGNATURE
    SENT_FOR_SIGNATURE --> PARTIALLY_SIGNED
    PARTIALLY_SIGNED --> FULLY_EXECUTED
    SENT_FOR_SIGNATURE --> FULLY_EXECUTED
    SENT_FOR_SIGNATURE --> DECLINED
    SENT_FOR_SIGNATURE --> EXPIRED
```

### 2. E-Signature Webhook Verification & Evidence
Contracts sent via e-signature providers (DocuSign, Adobe Sign, or internal signing engine) require strict callback verification:
1. **HMAC Signature Check:** Callbacks must pass cryptographic HMAC-SHA256 signature verification. Replay attacks are rejected using nonce tracking.
2. **Document Hash Comparison:** The executed document SHA-256 hash must match the document rendered during `APPROVED_FOR_SIGNATURE`.
3. **No Execution on Redirect:** Merely redirecting a browser to a "thank-you" page will NEVER mark a contract `FULLY_EXECUTED`. Execution status is strictly gated on authenticated asynchronous provider webhook verification or notarized wet-signature upload review.

```typescript
interface ContractExecutionRecord {
  contractId: string;
  version: number;
  providerAgreementId: string;
  signerEmail: string;
  signerIpAddress: string;
  executedDocumentSha256: string;
  auditCertificateUrl?: string;
  executedAt: string;
  verificationEvidence: {
    hmacVerified: boolean;
    callbackId: string;
    receivedAt: string;
  };
}
```
