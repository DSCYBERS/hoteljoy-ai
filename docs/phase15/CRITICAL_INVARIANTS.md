# Critical Business Correctness Invariants
## AI Hotel OS Production Assurance & Governance

### 1. Architectural Mandate
In a multi-property hospitality operating system, silent data corruption, double bookings, and unbalanced ledger entries can destroy an enterprise. The platform enforces nine non-negotiable mathematical and transactional invariants. Any operation that threatens an invariant must abort immediately with a rolled-back transaction.

---

### 2. Invariant Catalog

#### Invariant INV-01: Inventory Never Negative
- **Formal Expression**:
  $$\forall \, \text{room\_type} \in R, \, \forall \, t \in \text{Dates}: \quad \text{AllocatedRooms}(t) \le \text{TotalPhysicalRooms} - \text{OutOfOrderRooms}(t)$$
- **Enforcement**:
  Database check constraints, serialized row locks during booking checkout, and atomic counter updates. Under high-concurrency race conditions (e.g. 50 parallel requests for 1 remaining room), exactly 1 must succeed and 49 must receive an out-of-stock rejection.

#### Invariant INV-02: Double-Entry Ledger Zero Sum
- **Formal Expression**:
  $$\forall \, J \in \text{JournalEntries}: \quad \sum_{l \in J.\text{lines}} \text{DebitAmount}(l) - \sum_{l \in J.\text{lines}} \text{CreditAmount}(l) = 0$$
- **Enforcement**:
  Transactional triggers check line item sum balance prior to transaction commit. Unbalanced journals throw `UNBALANCED_JOURNAL_ERROR` and roll back.

#### Invariant INV-03: Zero Unlinked Folio Postings
- **Formal Expression**:
  $$\forall \, F \in \text{FolioCharges}: \quad \exists ! \, R \in \text{Reservations} \mid F.\text{reservation\_id} = R.\text{id} \land R.\text{status} \in \{\text{CONFIRMED}, \text{CHECKED\_IN}\}$$
- **Enforcement**:
  Foreign keys with strict validation preventing orphaned charges or postings against cancelled/checked-out folios without explicit manager override.

#### Invariant INV-04: Tenant Isolation Boundary
- **Formal Expression**:
  $$\forall \, Q \in \text{Queries}, \, \forall \, row \in Q.\text{result}: \quad row.\text{tenant\_id} = \text{SessionContext}.\text{tenant\_id}$$
- **Enforcement**:
  Postgres Row-Level Security (RLS) policies on every application table. Invariant test harness executes adversarial cross-tenant joins to verify leakage impossibility.

#### Invariant INV-05: Strict State Machine Progression
- **Reservation Transitions**:
  `INQUIRY` $\rightarrow$ `CONFIRMED` $\rightarrow$ `CHECKED_IN` $\rightarrow$ `CHECKED_OUT`
  *Terminal States*: `CANCELLED`, `NO_SHOW` (forbidden from `CHECKED_IN` or `CHECKED_OUT`).
- **Folio Billing Transitions**:
  `OPEN` $\rightarrow$ `SETTLING` $\rightarrow$ `CLOSED` (no charges allowed on `CLOSED` folios).

#### Invariant INV-06: Idempotent External Webhooks
- **Formal Expression**:
  $$\forall \, W_1, W_2 \mid W_1.\text{idempotency\_key} = W_2.\text{idempotency\_key}: \quad \text{Execute}(W_1 \circ W_2) \equiv \text{Execute}(W_1)$$
- **Enforcement**:
  Database-enforced unique constraints on `(provider, idempotency_key)` preventing duplicate payments, double bookings, or replayed OTA cancellations.

#### Invariant INV-07: Single Authoritative OTA Publisher
- **Formal Expression**:
  $$\forall \, P \in \text{Properties}, \, \forall \, C \in \text{Channels}: \quad |\text{ActivePublishers}(P, C)| \le 1$$
- **Enforcement**:
  Dual-publishing detection fencing prevents concurrent distribution from both legacy channel managers and AI Hotel OS during cutover.

#### Invariant INV-08: AI Tool Execution Permission Envelope
- **Formal Expression**:
  $$\forall \, A \in \text{AIActions}: \quad A.\text{tool} \in \text{RolePermittedTools} \land A.\text{impact} \le \text{AutonomousCeiling}$$
- **Enforcement**:
  Deterministic gateway validation; any write tool exceeding risk threshold requires cryptographic human approval.

#### Invariant INV-09: Financial Immutability & Restatement
- **Formal Expression**:
  $$\forall \, J \in \text{PostedJournals}: \quad \text{Update}(J) = \text{FORBIDDEN}, \, \text{Delete}(J) = \text{FORBIDDEN}$$
- **Enforcement**:
  Corrections must occur via explicit reversal or credit adjustment journals with audit rationale and ledger parent references.
