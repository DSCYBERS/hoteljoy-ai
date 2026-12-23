# AI Hotel OS — Revenue Command Center Test Plan
**Phase 3 — Automated Test Specifications & Acceptance Criteria**

---

## 1. Test Suite Coverage (30 Test Cases)

| ID | Test Case | Target Module | Expected Result |
|---|---|---|---|
| TC-01 | Accurate occupancy calculations | Analytics Engine | `(roomNights / capacity) * 100` matches exact booked days |
| TC-02 | Correct ADR and RevPAR | Analytics Engine | ADR = `revenue / roomNights`, RevPAR = `revenue / sellableCapacity` |
| TC-03 | Date-range and property filtering | Analytics Engine | Isolates specified hotel and window without data leakage |
| TC-04 | Currency precision & minor units | Analytics Engine | Calculations rounded without floating point artifacts |
| TC-05 | Forecast response & uncertainty bands | Forecasting Engine | Returns predicted occupancy with `lower < predicted < upper` |
| TC-06 | Insufficient forecast history | Forecasting Engine | Flags `INSUFFICIENT_DATA` when $<14$ days of past booking history |
| TC-07 | Pricing floor lower bound | Pricing Engine | Rejects or clamps proposed rates below configured `min_price` |
| TC-08 | Pricing ceiling upper bound | Pricing Engine | Clamps proposed rates above configured `max_price` |
| TC-09 | Invalid proposal rejection | Proposal Service | Rejects empty proposal lines or negative pricing |
| TC-10 | Draft proposal persistence | Proposal Service | Draft saves successfully with status `DRAFT` |
| TC-11 | Proposal submission & freeze | Proposal Service | Submitted proposal status becomes `SUBMITTED`; lines frozen |
| TC-12 | Unauthorized approval rejection | Approval Engine | Users without `revenue_manager` rank rejected with `403 Forbidden` |
| TC-13 | Cross-property access rejection | Tenant Security | Cannot view or approve proposals belonging to another property |
| TC-14 | Self-approval restrictions | Governance Engine | Creator cannot approve their own proposal (`422 Unprocessable`) |
| TC-15 | Stale rate version conflict | Optimistic Lock | If PMS rate version advances, approval fails with `409 Conflict` |
| TC-16 | Double approval prevention | Governance Engine | Approved proposal cannot be approved again |
| TC-17 | Approval expiration timeout | Governance Engine | Expired proposals ($>24$h) transition to `EXPIRED` |
| TC-18 | Rate execution idempotency | Execution Engine | Re-executing an already applied proposal yields identical state |
| TC-19 | Outbox persistence in transaction | Outbox Engine | Outbox jobs created atomically alongside canonical rate updates |
| TC-20 | Worker restart recovery | Reliability Engine | Dead jobs recovered with backoff after simulated service restart |
| TC-21 | OTA partial acknowledgment | Distribution Monitor | Tracks per-channel ACK state (`booking-com: ACK`, `expedia: PENDING`) |
| TC-22 | Failed OTA update visibility | Distribution Monitor | Quarantines rejected updates and alerts staff |
| TC-23 | Provider reconciliation readback | Reconciliation Engine | Reconciles external OTA rate against target rate |
| TC-24 | SSE reconnect & state recovery | Realtime Engine | Recovers missed events upon client reconnection |
| TC-25 | AI permission restrictions | AI Agent | AI agent cannot approve proposals or bypass authorization |
| TC-26 | Prompt-injection resistance | AI Agent | Malicious prompt overrides stripped from tool arguments |
| TC-27 | No misleading success states | UI State Engine | Failed executions never show "Applied" state |
| TC-28 | Responsive dashboard behavior | Frontend | Layout adapts cleanly on mobile, tablet, and desktop breakpoints |
| TC-29 | Accessible keyboard workflows | Accessibility | Dialogs, table tabs, and approval buttons support keyboard navigation |
| TC-30 | End-to-End Proposal -> Distribution | Full-Stack E2E | Proposal submitted, approved, executed, and queued for OTAs |
