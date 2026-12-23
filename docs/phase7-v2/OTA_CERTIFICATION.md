# AI HOTEL OS — PHASE 7 V2: OTA CERTIFICATION FACTORY & TEST LAB

**Document Version**: 2.0.0-enterprise  
**Authors**: OTA Connectivity Engineer, Application Security Engineer  

---

## 1. Independent Integration States

To eliminate ambiguity between engineering capabilities, commercial permissions, and live distribution readiness, Phase 7 V2 tracks 7 independent states for every channel:

1. `ADAPTER_IMPLEMENTED`: Codebase contains working API adapter.
2. `INTERNAL_TESTS_PASSED`: Adapter passes automated mock test suite.
3. `PROVIDER_ACCESS_GRANTED`: Provider has provisioned sandbox API keys.
4. `PROVIDER_CERTIFIED`: Official provider certification completed and verified with evidence archive.
5. `PROPERTY_AUTHORIZED`: Individual hotel has signed legal connectivity consent.
6. `PILOT_VERIFIED`: Supervised pilot property has completed end-to-end booking verification.
7. `PRODUCTION_ACTIVE`: Two-way live distribution operational for the hotel.

---

## 2. Advanced 20-Test Connector Laboratory

The certification factory runs 20 standardized contract tests:
1. `TEST_AUTH_OAUTH`: OAuth token acquisition and session renewal.
2. `TEST_AUTH_MTLS`: Mutual TLS certificate validation.
3. `TEST_ARI_FULL_SYNC`: Bulk rate & inventory broadcast.
4. `TEST_ARI_DELTA_UPDATE`: Incremental inventory change.
5. `TEST_RATE_CHANGE`: Nightly price update and derived plan computation.
6. `TEST_RESTRICTIONS_CTA`: Closed to Arrival / Closed to Departure.
7. `TEST_RESTRICTIONS_MIN_STAY`: Minimum and maximum length of stay.
8. `TEST_STOP_SELL`: Channel-wide emergency stop-sell toggle.
9. `TEST_RES_INGEST_NEW`: Ingesting new single and multi-room booking.
10. `TEST_RES_ACK_TOKEN`: Returning cryptographic acknowledgment token.
11. `TEST_RES_CANCEL`: Ingesting cancellation and restoring inventory.
12. `TEST_RES_MODIFY_DATES`: Date adjustment with availability check.
13. `TEST_RES_MODIFY_GUESTS`: Occupancy and pricing recalculation.
14. `TEST_RES_DUPLICATE_DROP`: Duplicate webhook payload deduplication.
15. `TEST_RES_DELAYED_DELIVERY`: Ingestion of backlogged webhook events.
16. `TEST_MAPPING_MISMATCH`: Graceful handling of unmapped room code.
17. `TEST_RATE_LIMIT_429`: Exponential backoff on provider HTTP 429.
18. `TEST_PROVIDER_503`: Circuit breaker tripping on 3 consecutive 503s.
19. `TEST_CIRCUIT_RECOVERY`: Automatic probe reset to HEALTHY.
20. `TEST_PARITY_DISPARITY_ALERT`: Detection of unauthorized OTA rate deviation.
