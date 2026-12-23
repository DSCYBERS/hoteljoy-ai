# Phase 15 V2: Distributed Cross-Service Sagas & Compensating Actions
## AI Hotel OS Production Assurance & Launch Authority

### 1. Distributed Saga Architecture
Complex hospitality operations span multiple autonomous services: Core PMS, Payment Gateway, OTA Channel Manager, POS Outlet, Building IoT, and General Ledger. Because two-phase commit (2PC) over third-party networks (e.g. Booking.com, Stripe) is impossible, the system executes distributed sagas with explicit compensating workflows.

---

### 2. Core Sagas & Compensating Actions

```
[Saga: GUEST_EXPRESS_CHECKOUT]
1. Lock Folio & Calculate Final Balance ──► [Success]
2. Charge Stored Card via Stripe ────────► [Success]
3. Revoke Digital Room Key ──────────────► [Success]
4. Transition PMS Reservation to CHECKED_OUT ► [Success]
5. Write Balanced GL Journal Entry ──────► [Success]
6. Dispatch Guest Receipt PDF via Email ─► [Success]

-- If Step 3 (Key Revocation) or Step 4 (PMS Commit) Fails --
Compensating Action:
- Initiate Payment Capture Refund Workflow (if PMS commit permanently aborts).
- Dispatch high-priority Front Desk pager alert for physical lock override.
- Quarantine folio in MANUAL_RECONCILIATION state.
```

#### Key Saga Rules:
- **No Simplistic Database Rollbacks on External Side Effects**: If a payment has already been captured by Stripe or an OTA has confirmed a cancellation, rolling back the local database transaction does not undo external reality. The saga records an `UNKNOWN_OUTCOME` state and triggers an automated reconciliation job.
- **Correlation IDs**: Every saga invocation carries a unique `correlation_id` propagated across HTTP headers, background workers, and outbox event streams.
- **Durable Progress Tracking**: Each step transition is persisted in `assurance_saga_executions` to enable resume-on-restart after worker crashes.
