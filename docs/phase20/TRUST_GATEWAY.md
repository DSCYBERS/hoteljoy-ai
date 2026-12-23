# Phase 20: Global Hospitality Network Intelligence — Cross-Property Data Trust Gateway

### 1. Gateway Architecture
The **Network Trust Gateway** is a deterministic server-side perimeter. It intercepts all cross-property requests and evaluates whether data can be exchanged.

```
                          REQUEST FROM PRINCIPAL
                                    │
                                    ▼
                 ┌──────────────────────────────────────┐
                 │        NETWORK TRUST GATEWAY         │
                 │                                      │
                 │ 1. Verify Principal Authentication   │
                 │ 2. Validate Network Participation    │
                 │ 3. Check Effective Dates & Status    │
                 │ 4. Verify Legal Entity Boundaries    │
                 │ 5. Evaluate Purpose & Data Class     │
                 │ 6. Verify Regional Data Sovereignty  │
                 │ 7. Small-Cohort Inference Defense    │
                 │ 8. Anti-Trust Competition Check      │
                 └──────────────────┬───────────────────┘
                                    │
            ┌───────────────────────┴───────────────────────┐
            ▼                                               ▼
         PERMIT                                           DENY
 (or PERMIT_REDACTED /                          (Default fail-safe state)
  PERMIT_AGGREGATE_ONLY)
```

### 2. Request Envelope Contract
```typescript
export interface NetworkAccessRequest {
  requestId: string;
  networkId: string;
  requestingOrganizationId: string;
  requestingPrincipalId: string;
  sourcePropertyIds: string[];
  destinationPropertyId?: string;
  legalEntityScope: string[];
  businessPurpose: NetworkBusinessPurpose;
  dataClassification: DataClassification;
  requestedFields: string[];
  processingRegion: string;
  policyVersion: number;
}
```

### 3. Trust Decisions
- `PERMIT`: Full access to requested fields under approved purpose.
- `PERMIT_REDACTED`: PII and sensitive fields suppressed; operational fields returned.
- `PERMIT_AGGREGATE_ONLY`: Raw records blocked; only federated k-anonymized sums/averages returned (minimum cohort size = 5).
- `CONSENT_REQUIRED`: Blocked until explicit subject (guest/employee) consent signature is verified.
- `APPROVAL_REQUIRED`: Requires multi-party manager authorization.
- `DENY`: Hard rejection due to missing legal agreement, policy mismatch, or cross-tenant violation.
- `LEGAL_REVIEW_REQUIRED`: Escalated to general counsel (e.g., potential antitrust or cross-border data transfer issue).
