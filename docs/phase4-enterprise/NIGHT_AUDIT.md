# Phase 4 Enterprise: Business Date Control & Night Audit Engine

## 1. Overview
In 24/7 hotel operations, the **Hotel Business Date** is distinct from wall-clock calendar time. The Night Audit closes the operating day, posts room revenue, audits open folios, reconciles cashier sessions, and safely rolls the business date forward.

---

## 2. Night Audit State Machine

```
              +-----------------------+
              |         OPEN          |  (Live business day)
              +-----------------------+
                          |
                   (Initiate Audit)
                          v
              +-----------------------+
              |       PRECHECK        |  (Evaluates pending check-ins, check-outs, cashier balances)
              +-----------------------+
                   |             |
        (Exceptions Found)  (All Clear)
                   |             |
                   v             v
       +-----------------------+ |
       |   EXCEPTIONS_REVIEW   | |
       +-----------------------+ |
                   |             |
         (Resolved / Overridden) |
                   |             |
                   +------+------+
                          |
                          v
              +-----------------------+
              |        POSTING        |  (Idempotent room-night rate & tax postings)
              +-----------------------+
                          |
                          v
              +-----------------------+
              |      RECONCILING      |  (Reconcile POS, cash drawers, and payments)
              +-----------------------+
                          |
                          v
              +-----------------------+
              |        CLOSED         |  (Rollover business date to Next Day)
              +-----------------------+
```

---

## 3. Idempotent Room Charge Posting
- Each nightly room charge generates an idempotency key:
$$\text{key} = \text{nightly\_chg\_} + \text{reservationId} + \text{\_} + \text{businessDate}$$
- If a night audit run crashes or is interrupted mid-execution, re-running the posting step safely skips already posted rooms.
- Room revenue is never double-posted.

---

## 4. Cashier Shift Reconciliation
- Compares cashier opening float, cash collected, credit card slips, UPI batches, and petty cash payouts against physical drawer count.
- Discrepancies $> \text{threshold}$ flag an audit exception requiring Duty Manager sign-off before closing.
