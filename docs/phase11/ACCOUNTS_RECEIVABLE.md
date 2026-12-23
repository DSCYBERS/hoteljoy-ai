# ACCOUNTS RECEIVABLE & CORPORATE CREDIT SPECIFICATION

### 1. Accounts Receivable Architecture
- **Customer Receivable Accounts**: Tracks corporate clients, airline crew contracts, travel management companies (TMCs), and wholesale OTAs.
- **Credit Exposure Engine**:
  - Enforces approved credit limits (e.g. \$50,000 for Corporate Partner A).
  - Calculates real-time exposed balance:
    $$\text{Available Credit} = \text{Credit Limit} - (\text{Posted AR} + \text{Unbilled Folios} + \text{Pending Bookings})$$
  - Concurrency-safe reservation prevents simultaneous over-consumption.
- **Aging & Collections**:
  - Tracks aging buckets: 0–30 days, 31–60 days, 61–90 days, 90+ days.
  - No autonomous write-offs: debt forgiveness or bad-debt allowances require dual Controller + General Manager sign-off.
