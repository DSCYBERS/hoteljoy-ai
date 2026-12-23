# Phase 11 V2: Versioned Accounting Policy Registry

### Overview
In institutional hotel operations, accounting policies change over time due to corporate standards, auditor requirements, tax law revisions, or ownership changes. The `PolicyAsCodeRegistry` manages these policies as versioned, effective-dated rules.

### Key Policy Categories
1. **Revenue Recognition Policy (ASC 606 / IFRS 15):**
   - Rules for room revenue earnout at night audit cut-off.
   - Package breakdown (e.g., room rate, breakfast allocation, resort fee split).
   - Cancellation penalty recognition (instant vs delayed upon dispute expiration).
   - Loyalty point liability deferral percentages.

2. **Fixed Asset & Capitalization Policy:**
   - Minimum capitalization threshold (e.g. $2,500.00 / 250,000 cents). Items below this are expensed immediately as Operating Supplies & Equipment (FF&E Expense).
   - Standard useful lives per asset category (Building: 39 yrs, Renovation: 10 yrs, FF&E: 5 yrs, Technology: 3 yrs).
   - Depreciation convention (Straight-line mid-month vs full-month).

3. **Allowance for Credit Losses (CECL / IFRS 9):**
   - Expected loss matrix based on aging buckets:
     * Current (0-30 days): 0.5%
     * 31-60 days: 2.0%
     * 61-90 days: 10.0%
     * 91-120 days: 25.0%
     * 120+ days: 60.0%
     * Direct write-off policy (>180 days with no contact).

4. **Cash & Treasury Thresholds:**
   - Minimum Operating Cash Reserve per property (e.g., $150,000.00).
   - Dual-authorization threshold for AP payments (e.g., payments > $10,000.00 require General Manager + Regional Controller signatures).

### Policy Lifecycle & Governance
- `DRAFT`: Under editing, not active.
- `SIMULATION`: Tested against historical transactions to project balance sheet & P&L impact.
- `ACTIVE`: Enforced for all transactions with effective dates matching `[valid_from, valid_to]`.
- `SUPERSEDED`: Archived version retained for historical audit replay.
