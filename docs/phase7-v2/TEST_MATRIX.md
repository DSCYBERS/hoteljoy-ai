# AI HOTEL OS — PHASE 7 V2: 40-SCENARIO VERIFICATION MATRIX

**Document Version**: 2.0.0-enterprise  
**Authors**: QA Automation Lead, Principal Hospitality Technology Architect  

---

## 1. 40-Scenario Verification Matrix Overview

Phase 7 V2 is verified through a rigorous 40-scenario test suite in `tests/phase7-v2-enterprise-expansion.test.ts`:

| ID | Verification Scenario | Tested Invariant |
|---|---|---|
| **01** | Repeated migration upload recognition | Identical file payload recognized via SHA-256 fingerprint without re-upload. |
| **02** | Duplicate import protection | Second import execution skips already inserted reservations idempotently. |
| **03** | Interrupted migration recovery | Staged job resumes from durable checkpoint after simulated worker crash. |
| **04** | Wrong-property record rejection | Rejects rows tagged with a foreign property ID. |
| **05** | Invalid room mapping block | Blocks migration if legacy room codes lack verified canonical mapping. |
| **06** | Cancelled booking inventory invariant | Cancelled legacy bookings do not consume physical room-night capacity. |
| **07** | Per-stay-date inventory balance | Compares source sold room nights against target sold room nights per day. |
| **08** | Stable OTA external booking IDs | Preserves channel references across multi-pass migration runs. |
| **09** | Financial opening balance balance | Reconciles folio balance to the exact cent without reposting past charges. |
| **10** | Historical charge isolation | Historical stay records flagged as read-only archive; 0 ledger postings. |
| **11** | Delta import handling | Ingests intermediate modifications made between snapshot and cutover. |
| **12** | Stale delta conflict detection | Prevents an older source snapshot from overwriting newer target updates. |
| **13** | Cutover approval gate | Prevents activation without verified digital owner authorization. |
| **14** | Single-writer publisher enforcement | Blocks cutover activation if incumbent channel manager is still active. |
| **15** | Property connectivity verification | Rejects OTA activation if property-level connectivity consent is missing. |
| **16** | Mock certification simulation flag | Enforces that internal mock tests are labeled SIMULATION, not certified. |
| **17** | Provider rejection block | Provider rejection status blocks live sync distribution. |
| **18** | Direct booking in pilot environment | Direct booking engine confirms reservations with instant room deduction. |
| **19** | POS meal charge to room folio | Restaurant POS check posts to guest room folio with correct GST. |
| **20** | Idempotent night audit | Re-running night audit on same business date executes idempotently. |
| **21** | Property-scoped staff permissions | Receptionist in Property A cannot access Property B's reservations. |
| **22** | Real UAT execution recording | Stores actual actor, timestamp, and test evidence for pilot acceptance. |
| **23** | Unsupported feature gate failure | Unmet hotel technical requirements trigger gatekeeper `BLOCKED`. |
| **24** | Ephemeral backup restore drill | Measures RPO < 5m and RTO < 15m in isolated PostgreSQL sandbox. |
| **25** | Cutover worker crash checkpoint recovery | Preserves cutover stage in durable queue and resumes upon restart. |
| **26** | Payment gateway timeout handling | Payment in unknown state marked PENDING until provider verification. |
| **27** | Confirmed bookings survive recovery | Post-cutover guest reservations remain fully preserved after failback. |
| **28** | Time-limited audited support access | Diagnostic token expires after duration and logs actor actions. |
| **29** | Sensitive migration file protection | Restricts raw legacy export files to authorized implementation leads. |
| **30** | Spreadsheet formula injection defense | Escapes leading `=`, `+`, `-`, `@` characters with prepended `'`. |
| **31** | AI cannot authorize production import | Prohibits AI agents from autonomously approving migration imports. |
| **32** | AI cannot approve cutover | Prohibits AI agents from activating live cutover. |
| **33** | Malicious payload prompt injection defense | Imported data cannot alter AI system instructions or tools. |
| **34** | OTA outage PMS state preservation | Channel circuit breaker trip does not impact local front desk check-in. |
| **35** | Cross-property support ticket block | Support agent cannot view unassigned property tickets without token. |
| **36** | Commercial SaaS revenue isolation | Invoiced SaaS MRR verified; hotel guest room revenue strictly excluded. |
| **37** | Real incident verification | Incident resolution requires verified metric confirmation before closure. |
| **38** | Production-like load reproducibility | Benchmarks 200+ QPS search throughput with sub-100ms latency. |
| **39** | End-to-end migration & cutover pass | Complete synthetic hotel journey from upload to live operations. |
| **40** | Immutable audit trail | Every state change, approval, and rejection records an audit event. |
