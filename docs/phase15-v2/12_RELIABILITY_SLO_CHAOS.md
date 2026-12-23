# Phase 15 V2: Reliability Engineering, Business SLIs & Controlled Chaos
## AI Hotel OS Production Assurance & Launch Authority

### 1. Business-Integrity Service Level Indicators (SLIs)
In hospitality technology, standard HTTP 200 uptime is insufficient. An endpoint returning HTTP 200 with an empty body while room reservations fail silently is a critical outage. SLIs measure true business integrity:

| Service Level Indicator (SLI) | Good Event Definition | Total Event Definition | SLO Target | 30-Day Permitted Downtime |
|---|---|---|---|---|
| **SLI-01: Direct Booking Success** | Reservation committed with valid confirmation code and inventory decremented. | Total direct checkout attempts. | **99.95%** | 21m 36s |
| **SLI-02: OTA Booking Ingestion** | Inbound OTA notification acknowledged with 200 OK within 3000ms and saved. | Total inbound OTA notifications. | **99.95%** | 21m 36s |
| **SLI-03: ARI Queue Freshness** | ARI delta published to partner endpoint within 60s of PMS rate/room change. | Total required ARI delta updates. | **99.90%** | 43m 12s |
| **SLI-04: Payment Settlement Certainty**| Gateway payment capture confirmed or safely marked UNKNOWN without duplicate charge. | Total payment capture attempts. | **99.99%** | 4m 19s |
| **SLI-05: General Ledger Balancing** | Journal posted with debits == credits and zero rounding drift. | Total journal posting operations. | **100.00%** | 0s (Zero Tolerance) |

---

### 2. Controlled Chaos Experiments
Chaos drills are executed only in synthetic staging environments:
- **Postgres Primary Crash**: Automated multi-AZ failover within 90s; zero data loss on committed folios.
- **Queue Worker Crash**: Unfinished jobs in transactional outbox resumed by secondary workers without duplicate processing.
- **Payment Gateway Timeout**: 30s network hang safely marked as `UNKNOWN`; status query reconciles state without duplicate charge.
- **OTA Rate Limit (HTTP 429)**: Exponential backoff with jitter prevents cascading failure.
