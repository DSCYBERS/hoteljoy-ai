# AI HOTEL OS — PHASE 7: SAFE HOTEL CUTOVER PLAYBOOK

**Document Version**: 1.0.0  
**Authors**: Hotel Implementation Consultant, DevOps / SRE Lead  

---

## 1. Cutover Governance & Single-Writer Invariant

The switch from an incumbent PMS and channel manager to AI Hotel OS is a high-risk operational event. To prevent double-booking catastrophes, ghost reservations, or lost payments, the cutover is strictly governed by the **Single Authoritative Inventory Publisher Invariant**:
> At no time during or after cutover shall both the incumbent channel manager and AI Hotel OS broadcast availability updates to the same OTA room types simultaneously.

---

## 2. Cutover Stages

```
1. PLANNED                 ───▶ Target cutover window agreed with Hotel GM (typically 02:00–05:00 AM)
         │
         ▼
2. PRECHECK                ───▶ Verify database backup, staff training, and preliminary reconciliation
         │
         ▼
3. DATA_FREEZE             ───▶ Incumbent PMS booking entry paused; export delta snapshot taken
         │
         ▼
4. DELTA_IMPORT            ───▶ Import any reservations created since the primary migration job
         │
         ▼
5. RECONCILIATION          ───▶ Final comparison of room availability, active guests, and folios
         │
         ▼
6. OWNER_APPROVAL          ───▶ Hotel Owner / GM signs the digital Go-Live Authorization
         │
         ▼
7. ACTIVATING              ───▶ Switch DNS / Caddy Edge routing for direct booking engine
         │
         ▼
8. VALIDATING              ───▶ Execute synthetic front desk check-in, key issue, and test booking
         │
         ▼
9. LIVE                    ───▶ Full operational handover to Hotel OS Front Desk & Night Audit
```

---

## 3. Rollback Runbook (Forward-Fix vs. Rollback)

If a Sev-1 issue occurs during cutover (e.g. database connectivity lost, room discrepancy detected):
1. **Decision Gate**: The Implementation Lead and Hotel GM evaluate the issue within 15 minutes.
2. **If Rollback Selected**:
   - Immediate rollback of DNS / direct booking routing to incumbent system.
   - De-activate any connected OTA channel adapters.
   - Re-enable booking modifications in incumbent PMS.
   - Log all rollback actions in the immutable launch audit trail.
3. **Data Preservation Guarantee**:
   - Rollback never executes destructive SQL (`DROP TABLE`, `TRUNCATE`). All transactions recorded during the cutover attempt are quarantined in an audit recovery table for manual reconciliation.
