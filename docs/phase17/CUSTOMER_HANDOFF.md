# Phase 17: Customer Activation Bridge & Onboarding Handoff
## Sales-to-Onboarding Contract, SAGA Provisioning & Phase 15 Gating

### 1. The Handoff Invariant
A commercial opportunity reaching `CLOSED_WON` does NOT directly activate hotel production.
It initiates a strictly validated, idempotent handoff to Phase 16 Customer Onboarding:

```typescript
interface CommercialCustomerHandoff {
  handoffId: string;
  opportunityId: string;
  idempotencyKey: string;
  customerLegalEntity: string;
  taxIdentifier?: string;
  contractId: string;
  contractVersion: number;
  approvedQuoteId: string;
  subscriptionTier: 'STANDARD' | 'PREMIUM' | 'ENTERPRISE';
  purchasedModules: string[];
  propertyCount: number;
  targetRegion: string;
  authorizedSignatoryEvidence: {
    signerEmail: string;
    executedDocumentSha256: string;
    verifiedAt: string;
  };
  implementationScope: {
    requiresDataMigration: boolean;
    priorPmsVendor?: string;
    onsiteTrainingDays: number;
  };
  phase16SagaId?: string;
  status: 'PENDING_VALIDATION' | 'SUBMITTED_TO_PHASE16' | 'PROVISIONING_IN_PROGRESS' | 'ONBOARDING_ACCEPTED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
}
```

### 2. Idempotent SAGA Provisioning Integration
Upon approval, the handoff calls `tenantProvisioningSagaEngine.initiateSaga()` with the verified `idempotencyKey`. Replay attempts return the existing saga instance without duplicating tenant organizations or database partitions.

### 3. Phase 15 Launch Gate Integration
Even after tenant provisioning and onboarding completion, individual property capabilities (e.g. `OTA_ARI`, `DIRECT_BOOKING`, `PAYMENTS`) remain in `PILOT_AVAILABLE` or `PHASE15_BLOCKED` until verified Phase 15 release gate tokens are presented per property.
