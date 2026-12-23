# Real-Time Service Commerce & Multi-Department Handoffs — Phase 12 V2

### 1. Two-Step Quoting Paradigm
To eliminate checkout surprises, pricing discrepancies, and unauthorized room charges, all guest service requests follow a strict two-step quote-and-confirm protocol:

```
[Service Request: Items + Modifiers + Instructions]
                      |
                      v
          [createServiceQuote()]
          - Exact minor-unit calculation: Base + Modifiers
          - Applicable local tax computation
          - Capacity check / 15-minute hold
          - Expiration timestamp (e.g. 15 minutes)
                      |
                      v
         [Guest Inspects Quote Card]
                      |
                      +---> [Explicit Confirmation]
                                    |
                                    v
                        [confirmServiceQuote()]
                        - Post order to POS / KDS (Kitchen Display System)
                        - Post pending charge to Guest Room Folio
                        - Dispatch Department Workflow Tasks
```

### 2. Multi-Department Orchestration & Sequential Handoff
Complex luxury services (e.g. "Anniversary Welcome Package") require multi-department synchronization:
- Step 1 (Concierge): Prepare welcome note and chilled champagne.
- Step 2 (Housekeeping): Arrange fresh floral bouquet and evening turndown.
- Step 3 (F&B / Kitchen): Deliver chocolate truffles at requested time (e.g. 19:30).

**Failure Isolation Invariant:** If Step 1 or 2 is blocked (e.g. room DND or stock shortage), the workflow supervisor automatically triggers alert escalation to Duty Manager and suspends downstream dispatch until resolved.
