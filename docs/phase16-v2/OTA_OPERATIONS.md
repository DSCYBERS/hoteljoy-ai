# Phase 16 V2: OTA Connectivity Fleet Operations & Controlled Incident Runbooks

## Fleet-Wide Channel Telemetry
For every connected property and channel partner (Booking.com, Expedia, Agoda, Airbnb, Trip.com, Google Hotels):
- `authorization_status`: Valid OAuth tokens, mutual TLS certificate expiration.
- `ari_queue_lag`: Seconds elapsed since earliest un-dispatched inventory delta.
- `inbox_lag`: Count of incoming guest reservations waiting in the processing pipeline.
- `active_publisher`: Cryptographic lease confirming dual-publisher fencing safety.

## Standard Controlled Incident Runbooks
1. `OTA_CREDENTIAL_EXPIRED`: Automated refresh token retrieval or alert dispatch for operator re-auth.
2. `OTA_RATE_LIMITED`: Outbound queue backoff with jitter and exponential delay.
3. `OTA_BOOKING_BACKLOG`: Isolated scaling of reservation ingestion worker pods.
4. `OTA_ARI_BACKLOG`: Partition rebalancing and delta batch coalescing.
5. `OTA_MAPPING_MISMATCH`: Identification of unmapped room categories; quarantines affected messages without halting healthy channels.
