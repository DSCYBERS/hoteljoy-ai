# Phase 5: Guest Loyalty & Rewards Engine

## 1. Loyalty Program Architecture

The Loyalty Engine provides an auditable, points-ledger-backed rewards program. Each organization or brand can configure membership tiers, earning ratios, expiration rules, and redemption policies.

```mermaid
graph LR
    Guest[Verified Guest] --> Enroll[Enroll in Program]
    Enroll --> Member[Member Account]
    Member --> Tier{Tier Evaluation}
    Tier -->|0-9,999 pts| Silver[Silver Tier]
    Tier -->|10,000-24,999 pts| Gold[Gold Tier]
    Tier -->|25,000+ pts| Platinum[Platinum Tier]

    Member --> Ledger[(Auditable Points Ledger)]
    Stay[Completed Stay] -->|Credit Earned Points| Ledger
    Redemption[Room / Service Redemption] -->|Debit Points with Atomic Lock| Ledger
    Cancellation[Cancelled Stay / Refund] -->|Reverse Credited Points| Ledger
    Expiry[Expired Points Job] -->|Debit Expired Points| Ledger
```

---

## 2. Strict Financial & Ledger Invariants

1. **Immutable Ledger**:
   - Points are never stored as a mutable integer column without history.
   - Every change produces a `loyalty_ledger_entries` record with `movement_type` (`EARN`, `REDEEM`, `EXPIRE`, `REVERSAL`, `ADJUSTMENT`), `points_delta`, `running_balance_after`, `reference_reservation_id`, and `staff_id`.

2. **Atomic Redemption Guard**:
   - Double-spending is prevented via serializable transactions or atomic decrements (`UPDATE loyalty_members SET points_balance = points_balance - :pts WHERE id = :id AND points_balance >= :pts`).
   - If points are insufficient, redemption is rejected.

3. **Reversal on Refund / Cancellation**:
   - If a reservation that earned loyalty points is refunded or cancelled, the earned points are automatically reversed via a negative adjustment on the ledger.

4. **Reward Liability Tracking**:
   - Outstanding unredeemed points represent a financial liability ($L = \text{Total Unexpired Points} \times \text{Redemption Value Ratio}$).
   - The engine provides live reporting of outstanding loyalty liability for financial balance sheets.
