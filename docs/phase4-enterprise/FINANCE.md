# Phase 4 Enterprise: Financial Operations & Unified Accounting

## 1. Unified Multi-Department Folio Engine
All revenue-producing departments post directly into the canonical guest folio:
- Accommodation (Room nights & daily taxes)
- Restaurant & Bar POS
- In-Room Dining
- Minibar
- Laundry & Dry Cleaning
- Spa, Wellness & Salon
- Banquets & Corporate Event Hall rentals
- Telephone, Business Center & Misc Surcharges

---

## 2. Integer Minor Units & Arithmetic Integrity
1. All amounts stored and computed in integer cents/paise (e.g. ₹1,500.00 = `150000`).
2. Eliminates binary floating point precision drift.
3. Every financial modification generates an immutable `folio_charges` entry with an idempotency key.
4. **No silent record deletion**: Errors are corrected strictly via authorized reversal adjustment entries (`is_reversed: true` with audit reason).

---

## 3. Master & Split Folios
- Large corporate groups or wedding parties utilize Master Folios.
- Master folios capture room rates and banquet packages charged to the company.
- Individual guest folios capture personal dining, spa, and minibar charges.
- Folio line transfers enforce Four-Eyes audit sign-offs.
