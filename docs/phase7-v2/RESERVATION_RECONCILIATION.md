# AI HOTEL OS — PHASE 7 V2: RESERVATION INTEGRITY & INVENTORY RECONCILIATION

**Document Version**: 2.0.0-enterprise  
**Authors**: Reservation Integrity Lead, Distributed Systems Architect  

---

## 1. Per-Stay-Date Inventory Audit Engine

A basic count of total bookings is insufficient for real hotel operations. Phase 7 V2 audits inventory consumption on a per-stay-date, per-room-type level:

$$\Delta \text{Inventory}(d, r) = \text{SoldNights}_{\text{source}}(d, r) - \text{SoldNights}_{\text{target}}(d, r)$$

If $\Delta \text{Inventory}(d, r) \neq 0$ for any stay date $d$ in the future reservation horizon, the migration job is automatically classified as `INVENTORY_MISMATCH` and blocked from live cutover.

---

## 2. Reservation Discrepancy Classification

The Reservation Integrity Engine analyzes all staging records and flags discrepancies into one of seven standardized categories:
1. `MISSING`: Reservation exists in incumbent export but failed to parse into canonical staging.
2. `DUPLICATED`: Multiple records share the same external OTA reference or guest confirmation number.
3. `CONFLICTING`: Check-in / check-out dates or room types differ between source and staging.
4. `UNMAPPED`: Legacy room type or rate code lacks an approved target mapping.
5. `INVALID_STATUS`: Reservation marked with unrecognized state (e.g. unknown legacy code).
6. `INVENTORY_MISMATCH`: Physical room count exceeded for a specific stay date (potential overbooking).
7. `FINANCIAL_MISMATCH`: Calculated room charges do not match gross booking total.
