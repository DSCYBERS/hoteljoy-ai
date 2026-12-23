# Phase 8 V4 — Marketplace Commercial Engine & Multi-Ledger Accounting
## 5 Segregated Financial Ledgers, Revenue Share (80/20) & Settlement Statements

### 1. The 5 Distinct Financial Ledgers

To maintain total compliance and prevent co-mingling of funds:

1. **`HOTEL_GUEST_REVENUE`**: In-house guest folio room charges, F&B orders, spa, and ancillary taxes. Deposited to hotel property merchant account.
2. **`HOTEL_BOOKING_REVENUE`**: Direct booking engine advance deposits and prepayments.
3. **`PLATFORM_SAAS_REVENUE`**: AI Hotel OS core software subscription fees (MRR/ARR) paid by hotel organizations.
4. **`MARKETPLACE_APP_REVENUE`**: Third-party application subscription fees and metered API usage fees paid by hotels.
5. **`PARTNER_SETTLEMENT`**: Net developer payouts (80% gross revenue minus 20% platform fee) disbursed through regulated payment providers.

### 2. Settlement Reconciliation

- Monthly settlement runs calculate gross app revenue per developer, deduct platform commissions, and issue reconciled payout statements with zero-cents variance.
