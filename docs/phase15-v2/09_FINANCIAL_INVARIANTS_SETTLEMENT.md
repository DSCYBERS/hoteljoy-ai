# Phase 15 V2: Financial Invariants, Settlement Finality & Ledger Recovery
## AI Hotel OS Production Assurance & Launch Authority

### 1. Financial Correctness & Exact Arithmetic
Financial operations are subject to banking-grade transactional controls:
- **Zero Floating-Point Arithmetic**: Every price, tax, discount, surcharge, and fee is stored strictly as a 64-bit integer (`BIGINT`) representing minor currency units (cents, pence, paise).
- **Multi-Currency Balancing**: Multi-currency transactions must balance in both transaction currency and property base reporting currency, with explicit foreign exchange gain/loss allocations.

---

### 2. Payment Finality & Unknown Outcomes

```
[Payment Request Dispatched]
             │
             ├──► [Timeout / Network Loss] ──► [State: UNKNOWN]
             │                                      │
             ▼                                      ▼
    [HTTP 200 Received]                   [DO NOT BLINDLY RETRY]
             │                                      │
             ▼                                      ▼
[Verify HMAC SHA-256 Webhook]             [Query Payment Gateway Status API]
             │                                      │
    ┌────────┴────────┐                    ┌────────┴────────┐
(Signature Valid) (Signature Invalid)   (Captured)      (Failed/None)
    │                 │                    │                 │
    ▼                 ▼                    ▼                 ▼
[Apply Credit]    [Security Alert]   [Apply Credit]    [Mark Failed & Abort]
```

#### Settlement Recovery Principles:
1. **Never Blindly Retry an Unknown Payment**: If a payment capture network request times out, the system marks the transaction as `UNKNOWN` and queries the gateway's status endpoint using the unique idempotency key before attempting any secondary action.
2. **Reversal over Mutation**: Posted journals are permanently immutable. Any correction requires an explicit restatement journal citing the original journal ID and business rationale.
