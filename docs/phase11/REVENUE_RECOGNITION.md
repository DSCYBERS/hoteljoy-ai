# REVENUE RECOGNITION & ADVANCE DEPOSITS SPECIFICATION

### 1. Revenue Recognition Lifecycle
1. **Booking Created**: Generates no general ledger entry; records operational booking commitment.
2. **Advance Deposit Collected**:
   - Debit: `CASH_AND_BANK` or `PAYMENT_PROCESSOR_CLEARING`
   - Credit: `GUEST_DEPOSIT_LIABILITY`
3. **Room Night Consumed (Night Audit)**:
   - Debit: `GUEST_RECEIVABLE`
   - Credit: `ROOM_REVENUE`
   - Credit: `TAX_PAYABLE`
4. **Deposit Settlement (Checkout)**:
   - Debit: `GUEST_DEPOSIT_LIABILITY`
   - Credit: `GUEST_RECEIVABLE`
   - Residual guest payments (if folio balance remains) debit `CASH_AND_BANK`.

### 2. Double-Count Prevention
- Room service charged to room: Handled as an operational room charge; debit `GUEST_RECEIVABLE`, credit `FOOD_REVENUE`. The POS sale must NOT also credit cash or create duplicate revenue when charged to the room folio.
- Re-run night audit: Guaranteed idempotent via `night_audit:<date>:<room_id>:room_charge` uniqueness.
