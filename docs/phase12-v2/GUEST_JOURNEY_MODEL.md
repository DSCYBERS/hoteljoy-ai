# Guest Journey State Model & Event Projection — Phase 12 V2

### 1. Journey Stage State Machine
The guest journey is deterministically derived from canonical hotel business events rather than client-side flags:

```
[BOOKING_CONFIRMED]
       |
       v (T - 72h / Pre-arrival trigger)
[PRE_ARRIVAL]
       |
       +---> (Missing Passport / Card Auth / Signed Reg Card)
       |     [IDENTITY_PENDING]
       |            |
       |            v (Verification Approved)
       +---> [CHECK_IN_PENDING] (Room not ready OR arrival window not open)
                    |
                    v (Room clean/inspected + arrival window active)
             [IN_HOUSE] (Digital key active, service ordering open)
                    |
                    +---> (Guest requests express checkout)
                    |     [CHECKOUT_REQUESTED] (Balance inspection, room precheck)
                    |            |
                    |            v (Folio settled, keys revoked)
                    +---> [CHECKED_OUT]
                                 |
                                 v (Post-stay survey, loyalty points credited)
                          [POST_STAY]
```

### 2. Timeline Projection Invariants
- Each timeline step exposes: `id`, `stage`, `status` (`COMPLETED`, `ACTIVE`, `UPCOMING`, `BLOCKED`), `timestamp`, `title`, `description`, `actionRequired`, and `actionUrl`.
- **Blocker Resolution:** If a stage is `BLOCKED` (e.g. `IDENTITY_PENDING` due to regulatory requirement or unpaid deposit), the Super App prominently renders the exact resolution steps.
- **Reconciliation:** Any administrative change in PMS (e.g. room move, early check-in, extension, front-desk checkout) immediately projects into the guest timeline without page refresh.
