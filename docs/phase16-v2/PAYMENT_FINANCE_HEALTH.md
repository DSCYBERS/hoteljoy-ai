# Phase 16 V2: Payment & Finance Health Telemetry

## Monitored Financial Signals
- `PAYMENT_CALLBACK_FAILURE`: Webhook verification signature mismatch or gateway timeout.
- `PAYMENT_OUTCOME_UNKNOWN`: Network drop during 3D Secure redirect; triggers status reconciliation query.
- `REFUND_RECONCILIATION`: Identifies pending refunds awaiting clearing settlement.
- `PROCESSOR_CLEARING_MISMATCH`: Discrepancy between merchant processor statement and hotel ledger.
- `FOLIO_POSTING_FAILURE`: Ledger lock contention or account mapping errors during room night audit.

## Separation of Authority
- The Fleet Operations plane monitors and alerts on financial health anomalies.
- The Fleet Operations plane CANNOT post journal entries, mark transactions as settled, or issue refunds.
- Phase 11 Institutional Finance ERP remains the sole authoritative financial system.
