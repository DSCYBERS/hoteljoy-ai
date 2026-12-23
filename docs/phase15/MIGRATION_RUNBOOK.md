# Legacy Hotel Migration Runbook & Zero-Loss Invariant Assurance
## AI Hotel OS Production Assurance & Governance

### 1. Zero-Loss Migration Philosophy
Switching an operating hotel from a legacy PMS (e.g. Opera, Fidelio, Cloudbeds) to AI Hotel OS is fraught with operational danger: room inventory can desynchronize, open folios can lose balance, and guest reservations can disappear.

The platform enforces a strict 5-stage migration pipeline. No hotel is permitted to cut over without passing an automated zero-loss dry run.

---

### 2. Five-Stage Migration Lifecycle

```
[Stage 1: Legacy Extraction] ──► [Stage 2: Validation & Dry Run] ──► [Stage 3: Reconciliation Lab]
(Export CSV/XML from Legacy)     (Schema Mapping & Invariant Check)    (Folio & Inventory Parity Check)
                                                                                     │
                                                                                     ▼
[Stage 5: Live Cutover]      ◄── [Stage 4: Stakeholder Sign-Off] ◄───────────────────┘
(Switch Traffic & Inbound OTA)   (GM, CFO & Revenue Approval)
```

#### Stage Breakdown:
1. **Extraction & Ingestion**: Ingest legacy records (Guest profiles, future reservations, in-house active stays, open AR folios, rate plans, room types).
2. **Schema Mapping & Invariant Validation**: Map legacy foreign codes to AI Hotel OS UUIDs. Validate every record against core invariants:
   - Check dates: `departure_date >= arrival_date`.
   - Guest contact: valid email or phone format.
   - Room existence: all assigned rooms exist in target property inventory.
   - Monetary values: converted to exact integer minor units.
3. **Reconciliation & Parity Check**:
   - Total in-house guest count in legacy $\equiv$ total in-house guest count in dry run.
   - Total open folio balances in legacy $\equiv$ total imported AR ledger balances.
   - Zero room double-allocations on any future calendar day.
4. **Stakeholder Gating**: A detailed delta report is presented to the hotel General Manager and Financial Controller. A formal digital signature is required.
5. **Atomic Delta Cutover**: During the night audit window (02:00 - 04:00), the final delta synchronization runs, the legacy PMS is set to read-only, and AI Hotel OS becomes the single system of record.
