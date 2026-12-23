# AI Hotel OS — SaaS 2.0 Automated Migration Studio

## 1. 11-Stage Legacy PMS Migration Pipeline

1. **EXPORT_RECEIVED**: Legacy export file received from Opera, Cloudbeds, Hotelogix, or generic CSV.
2. **SCANNING**: Antivirus and payload schema structure verification.
3. **PARSING**: Normalization of room inventory, rate plans, and future reservations.
4. **FIELD_MAPPING**: Canonical field alignment to AI Hotel OS schemas.
5. **VALIDATION**: Validation of date ranges, room occupancy baselines, and currency compatibility.
6. **DEDUPLICATION**: Detection of conflicting reservation codes against existing database bookings.
7. **DRY_RUN**: Generation of non-destructive import preview and diff statistics.
8. **HUMAN_REVIEW**: Mandatory signoff by the hotel general manager or owner.
9. **IMPORT**: Transactional insertion of clean room, rate, and reservation records.
10. **RECONCILIATION**: Integrity verification matching imported count against scanned count.
11. **FINAL_CONFIRMATION**: Completion notification and audit log generation.

---

## 2. Inviolable Security & Data Integrity Guardrails
- **Zero Payment Card Secret Ingestion**: Any legacy payload containing raw payment card CVVs or PANs is immediately rejected with a PCI-DSS violation error.
- **Never Silently Overwrite Confirmed Bookings**: Duplicate reservation codes found during the dry-run stage are preserved without modification; incoming conflicting records are flagged for manual operator resolution.
