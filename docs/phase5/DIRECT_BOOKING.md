# Phase 5: Central Direct Booking Engine V2 & Conversion Architecture

## 1. Direct Booking Workflow

The Direct Booking Engine provides guest-facing booking capabilities with transparent pricing, real-time canonical inventory checks, and short-lived quote tokens to prevent pricing races and inventory hoarding.

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Verified Guest / Public Booker
    participant Web as Hotel Branded Website
    participant QuoteSvc as Quote & Pricing Engine
    participant CRS as Canonical CRS / PMS
    participant CM as Phase 2 OTA Channel Manager
    participant Loyalty as Loyalty & Rewards Engine

    Guest->>Web: Search Dates (Check-in, Check-out, Guests)
    Web->>QuoteSvc: Request Available Room Types & Rates
    QuoteSvc->>CRS: Query Canonical Physical Availability
    CRS-->>QuoteSvc: Available Counts & Restriction Rules
    QuoteSvc-->>Web: Present Rate Plans & Meal Packages
    Guest->>Web: Select Room & Rate Plan (+ Optional Promo / Loyalty)
    Web->>QuoteSvc: Generate Quoted Offer (Idempotent, 15-min TTL)
    QuoteSvc-->>Web: Short-Lived Signed Quote (Token, Total Cents, Taxes)
    Guest->>Web: Review Final Price & Confirm Booking
    Web->>CRS: Commit Reservation (Quote Token, Payment / Hold Details)
    CRS->>CRS: Verify Quote Valid & Lock Inventory Day
    CRS->>CM: Emit reservation.created Outbox Event (Instant OTA Availability Update)
    CRS->>Loyalty: Credit Pending Loyalty Points
    CRS-->>Web: Booking Confirmation #RES-XXXXXX
    Web-->>Guest: Instant Booking Voucher & Digital Confirmation
```

---

## 2. Invariants & Protection Against Scarcity Deception

1. **Short-Lived Pricing Quotes**:
   - Booking quotes expire after 15 minutes (`TTL = 900s`).
   - If an expired quote is submitted, the booking engine re-prices against live canonical rates and prompts the guest for confirmation.

2. **Zero Fake Urgency or Artificial Scarcity**:
   - The booking engine never displays manufactured scarcity banners (such as fake "Only 1 room left" or "14 people looking right now" tickers).
   - Any availability count displayed reflects **strictly verified canonical inventory** in PostgreSQL.

3. **Atomic Inventory Commitment**:
   - Reservations are committed with row-level locks or transactional version checks on `inventory_days` (`available_count = available_count - 1`).
   - If a concurrent direct booking or OTA booking captures the last room, the transaction safely aborts with an out-of-inventory error, preventing double-bookings.
