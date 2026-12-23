# Phase 15 V2: Legacy Hotel Migration & Shadow Parity Rehearsal
## AI Hotel OS Production Assurance & Launch Authority

### 1. Shadow Validation Protocol
Migrating a 200-room operating hotel with active in-house guests and thousands of future reservations requires shadow validation before live cutover.

```
[Legacy PMS Export] ──► [Schema Normalization] ──► [Shadow Database Import]
                                                             │
                                                             ▼
                                                [Automated Parity Checks]
                                                - Total future reservations match
                                                - Room type inventory matches
                                                - Open AR folio balances match exactly
                                                             │
                                                             ▼
                                                [Opening Balance Journal Created]
                                                             │
                                                             ▼
                                                [Stakeholder Sign-Off Recorded]
```

---

### 2. Opening Balance Treatment for Historical Finance
- Historical open folios and guest advance deposits are ingested as formal **Opening Balance General Ledger Journals**.
- Advance deposits are credited to `Liability: Guest Advance Deposits` with matching debit to `Asset: Cash / AR Clearing`.
- Zero unbacked credits or unbalanced suspense accounts are permitted.

---

### 3. Parity Rehearsal Metrics (Grand Horizon Flagship Rehearsal)
- **Imported Reservations**: 1,248 future bookings.
- **Imported Active In-House Stays**: 142 rooms.
- **Legacy Folio Total Balance**: \$184,250.00.
- **Imported AR Ledger Balance**: \$184,250.00.
- **Variance**: \$0.00 (Zero variance).
- **Overlapping Room Conflicts**: 0.
