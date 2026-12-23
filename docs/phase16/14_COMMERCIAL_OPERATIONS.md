# Phase 16: Commercial Operations, Entitlements & Subscription Billing

## SaaS Revenue vs Hotel Revenue Boundary
- **SaaS Subscription Invoicing**: Billed to hotel customer organizations based on subscription tier, active room counts, and feature add-ons (MRR / ARR). Recorded in SaaS billing systems.
- **Hotel Operating Ledger (Phase 11)**: Records guest room revenues, restaurant receipts, and hotel vendor payables.
- Under no circumstances may SaaS fees be arbitrarily extracted from guest folio transactions or escrow accounts.

## Entitlement Enforcement
- Module access (e.g. AI Concierge, Multi-Property Consolidation, Advanced Revenue Forecasting) is gated via dynamic entitlement evaluation.
- Overage metering: If active room count exceeds contracted limit by >10%, soft notifications are dispatched to the customer's account manager.

## Delinquency & Grace Protocols
- Day 1-15: Standard invoice delivery.
- Day 16-30: Automated billing reminders (`PAYMENT_DELINQUENT`).
- Day 31-45: Soft warning grace (`SUSPENDED_GRACE`) - administrative UI alerts, all guest operations preserved.
- Day 46+: Restricted mode (`FROZEN_RESTRICTED`) - new bookings blocked, existing stays remain fully operational to protect guest welfare.
