# Phase 15 V2: Executable Business Invariants Registry
## AI Hotel OS Production Assurance & Launch Authority

### 1. Invariant Severity Taxonomy
Failures are classified into five non-negotiable tiers:
- **S0 (SAFETY_OR_CATASTROPHIC)**: Direct physical safety violation, life-safety system tampering, unrecoverable data loss, or total cross-tenant database breach. Immediate launch blocker.
- **S1 (CRITICAL)**: Financial ledger imbalance, double booking under concurrency, payment capture loss, or unauthorized staff wage alteration. Immediate launch blocker.
- **S2 (HIGH)**: Operational degradation, ARI synchronization delay exceeding 5 minutes, single OTA adapter failure, or transient worker crash.
- **S3 (MEDIUM)**: Non-critical analytics drift, guest preference synchronization delay, or reporting restatement delay.
- **S4 (LOW)**: Minor cosmetic formatting or non-blocking metadata warning.

---

### 2. Foundational Invariant Registry

#### INV-BOOK-001: Duplicate OTA Notification Suppression
- **Severity**: `S1 (CRITICAL)`
- **Formal Expression**:
  $$\forall \, E_1, E_2 \in \text{InboundEvents} \mid E_1.\text{idempotency\_key} = E_2.\text{idempotency\_key} \implies |\text{CreatedReservations}(E_1 \circ E_2)| = 1$$
- **Enforcement**: Database unique constraint on `(channel_key, idempotency_key)`.

#### INV-INV-001: Physical Inventory Never Oversold
- **Severity**: `S1 (CRITICAL)`
- **Formal Expression**:
  $$\forall \, t \in \text{CalendarDates}, \, \forall \, r \in \text{RoomTypes}: \quad \text{Allocated}(r, t) \le \text{PhysicalTotal}(r) - \text{OutOfOrder}(r, t)$$
- **Enforcement**: Optimistic row locking, serialized transaction level, atomic check constraint.

#### INV-OTA-001: Sole Authoritative ARI Publisher Fencing
- **Severity**: `S0 (SAFETY_OR_CATASTROPHIC)`
- **Formal Expression**:
  $$\forall \, p \in \text{Properties}, \, \forall \, c \in \text{Channels}: \quad |\text{ActivePublishers}(p, c)| \le 1$$
- **Enforcement**: Dual-publishing probe and distributed fencing token before ARI delta push.

#### INV-MONEY-001: Double-Entry Zero-Sum Balance
- **Severity**: `S1 (CRITICAL)`
- **Formal Expression**:
  $$\forall \, J \in \text{Journals}: \quad \sum_{l \in J} \text{DebitMinorUnits}(l) - \sum_{l \in J} \text{CreditMinorUnits}(l) = 0$$
- **Enforcement**: Deferred database trigger on transaction commit.

#### INV-MONEY-002: Exact Minor Units Arithmetic
- **Severity**: `S1 (CRITICAL)`
- **Formal Expression**:
  $$\forall \, m \in \text{MonetaryValues}: \quad m \in \mathbb{Z} \quad (\text{Stored as 64-bit integer minor units})$$
- **Enforcement**: Strict schema definition (`BIGINT`), prohibition of `FLOAT`/`REAL`.

#### INV-PAY-001: Webhook Finality Verification
- **Severity**: `S1 (CRITICAL)`
- **Formal Expression**:
  $$\text{PaymentStatus} = \text{CAPTURED} \iff \text{VerifiedServerWebhookReceipt}(\text{EventID}) \lor \text{VerifiedGatewayQuery}(\text{IntentID})$$
- **Enforcement**: Browser client redirects are strictly treated as advisory pending server webhook confirmation.

#### INV-GUEST-001: Cross-Guest Folio Isolation
- **Severity**: `S0 (SAFETY_OR_CATASTROPHIC)`
- **Formal Expression**:
  $$\text{CanReadFolio}(\text{GuestSession}, \text{Folio}) \iff \text{GuestSession}.\text{guest\_id} = \text{Folio}.\text{guest\_id}$$
- **Enforcement**: Zero-trust session claim validation and object-level RLS.

#### INV-KEY-001: Digital Key Stay Validity Binding
- **Severity**: `S0 (SAFETY_OR_CATASTROPHIC)`
- **Formal Expression**:
  $$\text{IsKeyValid}(\text{KeyToken}, t) \iff \text{StayStatus} = \text{CHECKED\_IN} \land \text{Arrival} \le t \le \text{Departure}$$
- **Enforcement**: Real-time token expiry validation at edge door lock reader.

#### INV-AI-001: Governed Agent Autonomous Ceilings
- **Severity**: `S1 (CRITICAL)`
- **Formal Expression**:
  $$\text{IsActionAutonomous}(\text{Action}) \iff \text{Action}.\text{rate\_delta\_pct} \le 5.0 \land \text{Action}.\text{tool} \ne \text{RAW\_SQL}$$
- **Enforcement**: Deterministic execution gateway intercepting all LLM tool calls.

#### INV-DEVICE-001: Life-Safety Hardware Clamping
- **Severity**: `S0 (SAFETY_OR_CATASTROPHIC)`
- **Formal Expression**:
  $$\forall \, T_{\text{target}} \in \text{HVACCommands}: \quad 18.0^\circ\text{C} \le T_{\text{target}} \le 26.0^\circ\text{C} \land \text{Age}(\text{Command}) \le 60\text{s}$$
- **Enforcement**: Edge gateway hardware bounds enforcement.
