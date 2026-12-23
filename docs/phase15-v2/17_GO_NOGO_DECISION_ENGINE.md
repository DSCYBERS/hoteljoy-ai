# Phase 15 V2: Property-Specific GO / NO-GO Decision Authority
## AI Hotel OS Production Assurance & Launch Authority

### 1. The G01–G12 Release Acceptance Gates

| Gate ID | Gate Name | Acceptance Requirement | Failure Result |
|---|---|---|---|
| **G01** | Booking Integrity | All canonical reservation and room inventory invariants pass (zero oversell under concurrency). | `NO-GO` |
| **G02** | OTA Connectivity | Enabled channel capabilities have partner certification evidence, valid mappings, and sole publisher fencing. | `NO-GO` (for that channel) |
| **G03** | Financial Correctness | Double-entry journals balance to \$0.00; payment idempotency and bank clearing reconciliation verified. | `NO-GO` |
| **G04** | Tenant Isolation | Zero cross-tenant data leakage under adversarial IDOR probes; RLS verified on 100% of tables. | `NO-GO` |
| **G05** | Guest & Staff Privacy | Guest passport scans and staff PII encrypted; plaintext PAN scan returns zero matches. | `NO-GO` |
| **G06** | AI & Physical Safety | AI autonomous ceiling ($\pm 5\%$) enforced; life-safety HVAC bounds ($18^\circ\text{C}-26^\circ\text{C}$) clamped; kill-switch verified. | `NO-GO` |
| **G07** | Disaster Recovery | Measured restore rehearsal achieves target RTO ($< 120\text{s}$) with 9/9 post-restore invariants passing. | `NO-GO` |
| **G08** | Release Integrity | SLSA Level 3 provenance, SHA-256 artifact digest, and 100% CI test suite pass rate verified. | `NO-GO` |
| **G09** | Migration Integrity | Legacy PMS dry run achieves 100% folio balance parity and zero future room booking conflicts. | `NO-GO` |
| **G10** | Operational Readiness | 24/7 on-call staff assigned, manual front-desk fallback procedures trained and verified. | `NO-GO` |
| **G11** | Performance & Latency | Core PMS check-in latency $p95 < 400\text{ms}$; OTA ACK latency $p95 < 1500\text{ms}$. | `NO-GO` |
| **G12** | Independent Approval | Unanimous digital sign-off from GM, CFO, Revenue Manager, and Assurance Lead. | `NO-GO` |

---

### 2. Machine-Readable Evaluation Record Model
Every decision is recorded in `assurance_property_go_nogo_decisions` as a verifiable JSON object linking property ID, enabled capabilities, gate evaluations, and digital signatures.
