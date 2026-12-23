# AI HOTEL OS — PHASE 7: PILOT ACCEPTANCE TEST MATRIX

**Document Version**: 1.0.0  
**Authors**: QA Automation Lead, Principal Hospitality Architect  

---

## 1. 30-Scenario Acceptance Testing Matrix

Phase 7 requires a comprehensive 30-scenario test suite (`tests/phase7-commercial-launch.test.ts`) validating the end-to-end lifecycle of hotel onboarding, migration, cutover, operations, and support:

| Scenario ID | Test Name | Validation Objective |
|---|---|---|
| **Scenario 01** | Create pilot hotel project | Initializes onboarding state machine in `LEAD` / `QUALIFIED` status. |
| **Scenario 02** | Customer legal authorization | Enforces signed contract and migration permission before data processing. |
| **Scenario 03** | Room configuration import | Parses legacy room types and units into staging; validates uniqueness. |
| **Scenario 04** | Future reservation import | Imports bookings with correct dates, guest references, and rate codes. |
| **Scenario 05** | Duplicate reservation detection | Flags existing external OTA IDs and prevents double-booking creation. |
| **Scenario 06** | Invalid room mapping rejection | Blocks migration if a legacy room type is not mapped to a canonical room. |
| **Scenario 07** | Inventory reconciliation by stay date | Verifies physical room availability matches legacy booking counts. |
| **Scenario 08** | Opening folio balance reconciliation | Reconciles outstanding guest balances without reposting past itemized debits. |
| **Scenario 09** | External OTA booking ID preservation | Preserves external channel reference (`Agoda_RES_123`) for sync parity. |
| **Scenario 10** | Safe migration retry | Retries interrupted migration jobs using idempotent tokens without duplicating rows. |
| **Scenario 11** | Cross-property import prevention | Blocks attempting to import records from Property A into Property B. |
| **Scenario 12** | Front desk check-in workflow | Successfully checks in a migrated reservation on arrival day. |
| **Scenario 13** | Guest checkout and folio settlement | Closes guest folio with accurate tax calculation and invoice creation. |
| **Scenario 14** | Housekeeping auto-dispatch | Room checkout triggers dirty state and assigns cleaning task. |
| **Scenario 15** | Daily night audit execution | Closes business day, posts room & tax, rolls business date. |
| **Scenario 16** | Direct booking engine reservation | Live direct booking creation with instant inventory decrement. |
| **Scenario 17** | Inventory adjustment verification | Direct reservation reduces availability across all stay dates. |
| **Scenario 18** | OTA sandbox connector validation | Executes contract test against mock provider sandbox (rates, inventory, ack). |
| **Scenario 19** | Real OTA activation guard | Rejects live channel activation if official certification evidence is missing. |
| **Scenario 20** | Stale external inventory detection | Discrepancy detected when OTA rate differs from canonical PMS rate. |
| **Scenario 21** | Unauthorized OTA activation rejection | Blocks non-admin users from enabling external channel distribution. |
| **Scenario 22** | Hotel staff training certification | Verifies reception and night audit staff passed training assessments. |
| **Scenario 23** | Pilot support ticket lifecycle | Ticket creation, SLA assignment, and resolution logged with audit trail. |
| **Scenario 24** | Disaster recovery drill execution | Ephemeral sandbox recovery drill verifies RPO < 5m / RTO < 15m. |
| **Scenario 25** | Partial cutover failure containment | Rollback triggered cleanly without corrupting incumbent PMS records. |
| **Scenario 26** | Single inventory publisher enforcement | Blocks simultaneous ARI broadcasts from incumbent and new channel managers. |
| **Scenario 27** | Restaurant POS to room folio posting | Validates POS meal charge posted to guest room folio with correct tax. |
| **Scenario 28** | Support access restriction & audit | Time-limited support session expires and redacts sensitive card PAN data. |
| **Scenario 29** | Formal customer acceptance sign-off | Hotel GM signs UAT acceptance certificate, moving status to `ACCEPTED`. |
| **Scenario 30** | Accurate commercial launch report | Generates factual launch scorecard distinguishing SaaS MRR from hotel GMV. |
