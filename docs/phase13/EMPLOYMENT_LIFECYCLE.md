# Employment Lifecycle State Machine — Phase 13

### 1. Lifecycle States
Employment relationships transition through an auditable, human-authorized lifecycle:
```
[CANDIDATE]
     |
     v
[OFFER_PENDING] ---> [REJECTED]
     |
     v
[OFFER_ACCEPTED]
     |
     v
[PRE_ONBOARDING] (Document collection & identity verification)
     |
     v
[ONBOARDING] (Security & systems training, equipment issuance)
     |
     v
[ACTIVE] <=========================> [ON_LEAVE]
     |                                    |
     +---> [SUSPENDED_UNDER_POLICY] <-----+
     |
     v
[NOTICE_PERIOD]
     |
     v
[OFFBOARDING] (Session revocation, credential disablement, asset return)
     |
     v
[SEPARATED]
     |
     v (After statutory retention period)
[ARCHIVED]
```

### 2. Guardrails & Human Invariants
1. Transitioning to `ACTIVE` requires verified work eligibility documents and completed mandatory safety training.
2. AI attendance or productivity scores cannot trigger disciplinary suspensions or employment terminations.
3. Separation requires explicit human HR authorization with documented reason categories.
4. Historical accounting and audit records are preserved indefinitely when an employee is separated or archived.
