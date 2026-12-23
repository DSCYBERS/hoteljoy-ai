# Phase 4 Enterprise: Advanced Restaurant POS & Kitchen Display System

## 1. Multi-Outlet POS Architecture
Hotels operate diverse F&B outlets (All-Day Dining, Specialty Fine Dining, Rooftop Bar, Poolside Cafe, In-Room Dining packaging). Each outlet maintains:
- Outlets, tables, floors, counter setups.
- Menu items, variants (Half / Full), modifiers (Spiciness, Dairy-free, Extra cheese).
- Configurable tax rules (5% GST for restaurants, 18% for alcoholic beverages at bars).
- Indian compliance: Configurable **FSSAI registration/license number** and license expiry alerts.

---

## 2. Decoupled State Machines
The system strictly separates 5 independent operational states:
1. **Order State**: `CREATED` $\to$ `CONFIRMED` $\to$ `SENT_TO_KITCHEN` $\to$ `PREPARING` $\to$ `READY` $\to$ `SERVED` $\to$ `CLOSED` (or `CANCELLED`).
2. **Kitchen KOT State**: `QUEUED` $\to$ `ACCEPTED` $\to$ `PREPARING` $\to$ `READY` $\to$ `DELIVERED`.
3. **Delivery State**: `PACKED` $\to$ `DISPATCHED` $\to$ `DELIVERED`.
4. **Payment State**: `UNPAID` $\to$ `PARTIALLY_PAID` $\to$ `PAID` $\to$ `ROOM_CHARGED` $\to$ `REFUNDED` $\to$ `VOID`.
5. **Folio Posting State**: `NOT_POSTED` $\to$ `POSTED_TO_FOLIO` $\to$ `REVERSED`.

---

## 3. Cashier Session & Tender Control
- **Opening Float**: Cash balance recorded at shift start.
- **Tender Types**: Cash, Credit/Debit Card, UPI QR, Room Charge, Corporate Direct Bill.
- **Manager Void Authorization**: Item cancellation or bill void after KOT print requires supervisor PIN/credential.
- **End-of-Shift Blind Drop**: Cashier counts physical cash; system calculates over/short variance.
