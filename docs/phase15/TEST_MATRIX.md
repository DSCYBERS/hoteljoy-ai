# Phase 15 Test Matrix: 100-Scenario Production Assurance Specification
## AI Hotel OS Production Assurance & Governance

### 1. Test Architecture Overview
The Phase 15 Test Suite is an independent, end-to-end integration and failure-injection test harness. It exercises real business logic, transactional persistence, concurrency race conditions, adversarial security probes, and failure recovery across all platform subsystems.

---

### 2. Group Breakdown (100 Scenarios)

#### Group A: Core Reservations & Room Inventory Concurrency (Scenarios 01–10)
- **SC-01**: Standard single-room booking creation and confirmation code generation.
- **SC-02**: Concurrent multi-request race for last available room (exactly 1 succeeds, 9 fail gracefully).
- **SC-03**: Out-of-order room state update prevents booking allocation.
- **SC-04**: Reservation date extension recalculates total price and checks inventory availability.
- **SC-05**: Cancellation restores physical inventory count atomically.
- **SC-06**: No-show processing transitions status and posts penalty folio charge.
- **SC-07**: Room reassignment during active stay updates housekeeping board and key authorization.
- **SC-08**: Split-billing across multiple folios on a single reservation.
- **SC-09**: Group block allocation prevents general public overbooking.
- **SC-10**: Attempted check-in prior to arrival date without early check-in fee fails validation.

#### Group B: Self-Owned OTA Channel Manager & ARI Distribution (Scenarios 11–25)
- **SC-11**: Inbound OTA booking webhook signature validation.
- **SC-12**: Inbound booking payload parsing and internal room/rate mapping resolution.
- **SC-13**: Idempotent duplicate inbound webhook delivery returns identical 200 OK ACK.
- **SC-14**: Unmapped OTA room type code holds booking in quarantine inbox with alert.
- **SC-15**: High-concurrency OTA booking storm processes in sequential FIFO order per room.
- **SC-16**: Outbound ARI price delta calculates correctly across seasonal rate tiers.
- **SC-17**: Rate plan stop-sell push propagates to all active OTA channel adapters.
- **SC-18**: OTA API rate limit (HTTP 429) triggers exponential backoff retry.
- **SC-19**: Dead letter queue (DLQ) ingestion after 5 failed network attempts.
- **SC-20**: Partner sandbox connectivity ping verifies round-trip health.
- **SC-21**: Dual-publisher detection identifies foreign ARI push and raises high-priority alarm.
- **SC-22**: OTA modification webhook adjusts reservation dates and charges delta fee.
- **SC-23**: OTA cancellation webhook cancels reservation and releases room inventory.
- **SC-24**: Overbooking containment protocol triggers relocation alert when room unavailable.
- **SC-25**: Full-sync 365-day ARI reconciliation detects and heals extranet inventory drift.

#### Group C: Financial Integrity, General Ledger & Payments (Scenarios 26–40)
- **SC-26**: Room charge posting creates balanced double-entry journal entry ($Debit = Credit$).
- **SC-27**: Unbalanced journal entry rejection with zero state mutation.
- **SC-28**: Currency minor unit rounding precision preserves exact cents across line items.
- **SC-29**: POS dining room charge verifies active checked-in guest stay.
- **SC-30**: Room charge attempt on checked-out folio rejected with `FOLIO_LOCKED` error.
- **SC-31**: Payment gateway webhook replay protection (duplicate event ignored).
- **SC-32**: Partial refund posting recalculates folio balance and posts contra-revenue journal.
- **SC-33**: Chargeback notification freezes disputed amount in escrow account.
- **SC-34**: Night audit batch execution rolls business date and closes ledger period.
- **SC-35**: Bank clearing statement ingestion reconciles payouts against captured transactions.
- **SC-36**: Unreconciled bank variance creates reconciliation exception ticket.
- **SC-37**: Multi-currency conversion applies daily exchange rate and posts FX gain/loss.
- **SC-38**: City ledger accounts receivable aging calculation (30/60/90 days).
- **SC-39**: Procurement purchase order three-way match (PO vs GRN vs Vendor Bill).
- **SC-40**: Immutable journal restatement creates certified adjustment revision without deleting original.

#### Group D: Guest Journey, Contactless Access & Digital Identity (Scenarios 41–50)
- **SC-41**: Pre-arrival guest registration validates government ID and contact info.
- **SC-42**: Digital key minting generates time-bound AES-256 access token for assigned room.
- **SC-43**: Expired digital key rejected by edge door lock simulation.
- **SC-44**: Key authorization revoked immediately upon guest checkout.
- **SC-45**: Guest service request (extra towels) dispatches real-time housekeeping task.
- **SC-46**: Room service order via guest app posts directly to POS kitchen display.
- **SC-47**: Guest chat concierge enforces tenant and guest-specific session boundaries.
- **SC-48**: Express digital checkout settles folio and emails verified PDF invoice.
- **SC-49**: Family/group delegated access allows secondary guest access to specific room only.
- **SC-50**: Guest loyalty points credited upon folio settlement based on eligible spend.

#### Group E: Workforce Management & Labor Compliance (Scenarios 51–60)
- **SC-51**: Staff clock-in verifies geofencing / biometric terminal signature.
- **SC-52**: Meal break compliance tracking flags uncompleted mandatory breaks.
- **SC-53**: Overtime calculation applies jurisdiction labor rules ($> 40\text{ hours/week}$).
- **SC-54**: Cross-property shift conflict detection blocks double-scheduling staff.
- **SC-55**: Shift swap request requires supervisor cryptographic approval.
- **SC-56**: Tip pooling algorithm distributes gratuities based on hours worked.
- **SC-57**: Sick leave request updates live shift roster and marks replacement need.
- **SC-58**: Fair workweek scheduling notice checks advance shift posting window.
- **SC-59**: Payroll pre-export audit flags missing clock-outs and unverified edits.
- **SC-60**: Certified payroll file export generates immutable ledger labor journal.

#### Group F: AI Autonomy, Tool Permissions & Edge Safety (Scenarios 61–70)
- **SC-61**: Autonomous rate recommendation within $\pm 5\%$ threshold executes automatically.
- **SC-62**: Autonomous rate recommendation $> 15\%$ gated for human revenue manager approval.
- **SC-63**: Direct SQL execution attempt by AI agent rejected with security fault.
- **SC-64**: Inbound guest prompt injection attack detected and sanitized.
- **SC-65**: HVAC temperature adjustment clamped to safe human limits ($18^\circ\text{C} - 26^\circ\text{C}$).
- **SC-66**: Building IoT command time-to-live (TTL) expiration prevents stale actuation.
- **SC-67**: Emergency AI master kill-switch instantly revokes all agent tool permissions.
- **SC-68**: AI concierge attempts to access other guest's reservation data; rejected by RLS.
- **SC-69**: Conflicting AI recommendations resolved via deterministic arbitration hierarchy.
- **SC-70**: Auditable decision trace logged with rationale, token usage, and supervisor ID.

#### Group G: Multi-Tenant Security & OWASP ASVS 5.0.0 (Scenarios 71–80)
- **SC-71**: Cross-tenant reservation ID access via REST API returns HTTP 404.
- **SC-72**: Cross-tenant database join query blocked by Row-Level Security.
- **SC-73**: Password authentication enforces Argon2id and complexity rules.
- **SC-74**: Brute-force login attempts trigger IP rate limit lock.
- **SC-75**: Expired JWT bearer token rejected with HTTP 401 Unauthorized.
- **SC-76**: SQL injection payload in reservation guest name field safely escaped.
- **SC-77**: Stored XSS payload in special requests sanitized in front-desk UI.
- **SC-78**: Plaintext credit card number (PAN) scan across all tables returns zero matches.
- **SC-79**: Inactive user account session revocation terminates active WebSocket connections.
- **SC-80**: Role-based access control (RBAC) prevents front-desk clerk from editing GL accounts.

#### Group H: System Reliability, DR & Measured RPO/RTO (Scenarios 81–90)
- **SC-81**: Background worker process crash recovers automatically without dropped jobs.
- **SC-82**: Transactional outbox table processes pending messages after worker restart.
- **SC-83**: Database connection pool exhaustion triggers graceful degradation.
- **SC-84**: Automated backup snapshot generation produces verified encrypted artifact.
- **SC-85**: Isolated backup restoration in ephemeral sandbox completes within target RTO ($< 30\text{m}$).
- **SC-86**: Post-restore data integrity validation verifies zero orphaned folios or negative inventory.
- **SC-87**: Tier 0 service availability measurement calculates accurate error budget burn.
- **SC-88**: Error budget depletion ($> 50\%$) automatically restricts canary releases.
- **SC-89**: Network partition between primary and replica prevents split-brain writes.
- **SC-90**: Circuit breaker trips upon downstream partner timeout and enters half-open state.

#### Group I: Release Governance, Canary & Hotel Launch Readiness (Scenarios 91–100)
- **SC-91**: Production release candidate artifact digest (SHA-256) matches signed build.
- **SC-92**: Software Bill of Materials (SBOM) verified with zero critical CVEs.
- **SC-93**: Canary Ring 0 deployment passes synthetic smoke test suite.
- **SC-94**: Canary Ring 1 rollout monitors real pilot property error rates.
- **SC-95**: High error rate in canary trigger automated instant rollback within 60s.
- **SC-96**: Hotel migration dry run verifies legacy folio balance parity.
- **SC-97**: Unbalanced legacy folio import caught and quarantined in exception ledger.
- **SC-98**: Authoritative OTA publisher transition switches credentials with zero dual-publishing.
- **SC-99**: 12-state launch readiness gate transitions from `PILOT_READY` to `PRODUCTION_READY`.
- **SC-100**: Final GO / NO-GO board review records unanimous digital sign-offs for live cutover.
