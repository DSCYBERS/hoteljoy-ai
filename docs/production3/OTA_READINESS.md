# AI Hotel OS — White-Label Production 3.0: First-Party OTA Channel Readiness

## 1. First-Party Channel Architecture
The First-Party OTA Channel Manager maintains canonical authority over room availability, rates, and inventory (ARI) distributions:
- **Two-Way Channel Synchronization**: Inbound reservations from Booking.com, Expedia, and Agoda are ingested into an idempotent transactional inbox.
- **ARI Rate Updates**: Demand Radar rate proposals **cannot** mutate live OTA distribution rates directly; proposals must transition to `APPROVED` through the canonical Revenue Recommender before staging an ARI push.
- **Outbox Reconciliation**: Outbound rate updates are published asynchronously via an outbox pattern with provider acknowledgments to prevent rate mismatch and overbooking.

## 2. Invariant Rules
1. No unapproved AI proposals push prices to OTA channels.
2. Inbound reservation webhooks are strictly deduplicated by channel booking reference ID.
3. Hotel B cannot view or map Hotel A's OTA channel credentials.
