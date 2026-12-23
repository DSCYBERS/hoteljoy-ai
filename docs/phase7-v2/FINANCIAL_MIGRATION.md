# AI HOTEL OS — PHASE 7 V2: FINANCIAL MIGRATION & RECONCILIATION SAFETY

**Document Version**: 2.0.0-enterprise  
**Authors**: Financial Reconciliation Lead, Certified Hotel Accountant  

---

## 1. Segregation of Financial Entities

To maintain 100% tax and accounting compliance without duplicate guest folio charges, Phase 7 V2 enforces strict entity segregation:

```
┌─────────────────────────────────────────────────────────────┐
│                 HISTORICAL_SOURCE_RECORD                    │
│  - Past stays, completed folios, settled tax invoices       │
│  - Stored read-only for audit provenance; ZERO ledger debit │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     OPENING_BALANCE                         │
│  - In-house guest balances, advance deposits                │
│  - Mapped as single reconciled starting balance             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  NEW_CANONICAL_POSTING                      │
│  - Room charges, restaurant POS, minibar incurred post-cut  │
│  - Standard daily night audit and tax invoicing rules       │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Opening Balance Reconciled Audit

- **Exact Integer Arithmetic**: All monetary fields are stored and computed in integer cents. Floating-point numbers are strictly forbidden.
- **Deposit Escrow Preservation**: Advance deposits paid by guests in the legacy system are registered as credit liabilities in the guest folio and flagged as `LEGACY_MIGRATED_DEPOSIT`.
- **Finance Owner Sign-Off**: Any variance between legacy trial balance and staging opening balances exceeding 0 cents requires formal review and documented sign-off from the hotel's Financial Controller.
