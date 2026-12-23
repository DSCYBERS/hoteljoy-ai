# AI HOTEL OS — PHASE 7: DATA MIGRATION STUDIO & RECONCILIATION

**Document Version**: 1.0.0  
**Authors**: Hotel PMS Migration Expert, PostgreSQL Database Architect  

---

## 1. Migration Pipeline Architecture

Migrating an operating hotel from an incumbent legacy PMS to AI Hotel OS must preserve room inventory, future reservations, guest profiles, rate plans, and open folio financial balances without data corruption, loss, or duplicate posting.

```
[ Legacy Data Files ] (CSV / XLSX / JSON / API Export)
          │
          ▼
   1. UPLOAD         ───▶ Compute SHA-256 Checksum & Store in Migration Staging
          │
          ▼
   2. PARSE          ───▶ Extract rows into typed staging models (StagingMigrationRecord)
          │
          ▼
   3. NORMALIZE      ───▶ Sanitize formats (ISO dates, cents currency, telephone E.164)
          │
          ▼
   4. MAP            ───▶ Apply Legacy-to-Canonical ID Dictionary (Room types, Rates, Sources)
          │
          ▼
   5. VALIDATE       ───▶ Run business rules (Date sequences, Room existence, Rate precision)
          │
          ▼
   6. RECONCILE      ───▶ Match room-nights, reservation totals, and opening folio balances
          │
          ▼
   7. APPROVE        ───▶ Dual-custody sign-off by Hotel GM and Implementation Lead
          │
          ▼
   8. IMPORT         ───▶ Atomic transactional write to Canonical Hotel OS tables
          │
          ▼
   9. VERIFY         ───▶ Post-import audit trail & immutable migration ledger entry
```

---

## 2. Ingestion Categories & Rules

| Ingestion Category | Source Legacy Entity | Canonical AI Hotel OS Entity | Mandatory Validation Invariant |
|---|---|---|---|
| **Property & Units** | Room Types, Unit Numbers | `RoomType`, `Room` | Unit numbers must be unique per property; room types must be mapped. |
| **Rate Plans** | Rate Codes, Season Tables | `RatePlan`, `CancellationPolicy` | Currency must match property base currency; pricing in integer cents. |
| **Future Bookings** | Active Reservations | `Reservation` | `checkIn < checkOut`; occupancy <= room capacity; external OTA ID preserved. |
| **Guest Profiles** | Guest Directory | `GuestProfile` | Deduplication by email/phone; DPDP 2025 consent recorded; never merge by name alone. |
| **Open Folios** | Outstanding Balances | `FolioOpeningBalance` | Mapped as initial reconciled balance; zero reposting of past individual charges. |
| **OTA References** | Channel Booking Identifiers | `ExternalBookingReference` | Avoids duplicate reservation creation when OTA sync is activated. |
| **Loyalty Balances** | Member Points | `LoyaltyOpeningBalance` | Reconciles starting points ledger with verified legacy statement. |

---

## 3. Reconciliation Ledger & Mathematical Balancing

Before a migration job can be approved for canonical import, the Migration Engine computes a 10-point reconciliation ledger comparing the legacy source payload with the staging target:
1. `sourceTotalReservations` == `targetTotalReservations`
2. `sourceRoomNights` == `targetRoomNights`
3. `sourceBookingsByStatus` (`CONFIRMED`, `CHECKED_IN`, `GUARANTEED`)
4. `sourceTotalGrossRevenueCents` == `targetTotalGrossRevenueCents`
5. `sourceOutstandingFolioBalancesCents` == `targetOutstandingFolioBalancesCents`
6. `sourceAdvanceDepositsCents` == `targetAdvanceDepositsCents`
7. `sourceOtaReferenceCount` == `targetOtaReferenceCount`
8. `sourceDuplicateReservationCount` == 0 (duplicate external IDs flagged)
9. `sourceUnmappedRoomTypeCount` == 0
10. `sourceDateAnomalyCount` == 0 (check-out before check-in or historical dates in future queue)

Any discrepancy exceeding 0 cents or 0 room-nights moves the job into `EXCEPTION_REVIEW` and blocks canonical insertion.
