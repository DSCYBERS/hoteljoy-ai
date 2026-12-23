# Phase 16 V2: Business Transaction Probes & Integrity Verification

## Synthetic Probe Families
To verify functional transaction correctness without polluting canonical guest records:
1. `DIRECT_BOOKING_READINESS`: Validates availability calculation, search index freshness, and pricing engine responses.
2. `PMS_RESERVATION_PATH`: Simulates idempotent check-in validation against sandbox inventory.
3. `OTA_INBOX_PROCESSING`: Ingests synthetic test reservations through the OTA staging queue.
4. `ARI_QUEUE_PROGRESS`: Verifies that rate and inventory delta batches decrement predictably.
5. `PAYMENT_PROVIDER_STATUS`: Probes merchant gateway webhook processing with test authorization tokens.
6. `FINANCIAL_POSTING_PIPELINE`: Validates double-entry posting invariants without committing live ledger journals.

## Synthetic Invariant Rules
- Probes MUST NOT insert fake guest reservations into live hotel inventory.
- Probes MUST NOT publish synthetic test rates to real OTA production channels.
- Probes MUST NOT capture real monetary transactions.
