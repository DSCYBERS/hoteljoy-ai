# Service Level Objectives (SLOs), Error Budgets & Workload Isolation
## AI Hotel OS Production Assurance & Governance

### 1. Service Level Indicators & Target Objectives
Hospitality operations cannot tolerate downtime during check-in rush hours (14:00 - 18:00) or morning checkout (07:00 - 11:00). Service Level Objectives are established per domain tier:

| Domain Tier | Critical Services | SLI Definition | Target SLO (30-Day Window) | Maximum Permitted Downtime / Month |
|---|---|---|---|---|
| **Tier 0: Core PMS & Front Desk** | Room Allocation, Check-in, Key Issuance, Folio Billing | Availability: Successful HTTP 2xx/3xx requests / total requests.<br>Latency: 99th percentile response time $< 400\text{ms}$. | **99.95%** | 21 minutes 36 seconds |
| **Tier 0: Channel Manager & ARI** | OTA Inbound Bookings, Outbound ARI Push | Availability: Successful webhook processing without DLQ drop.<br>Latency: 95th percentile OTA ACK $< 1500\text{ms}$. | **99.95%** | 21 minutes 36 seconds |
| **Tier 1: Guest Super App & POS** | Mobile Key, Dining Orders, POS Room Charges | Availability: Successful order submissions.<br>Latency: 95th percentile $< 800\text{ms}$. | **99.90%** | 43 minutes 12 seconds |
| **Tier 2: ERP & Financial Ledgers** | Journal Postings, Invoicing, Night Audit | Availability: Journal balancing execution.<br>Processing: Night audit batch completion $< 15\text{min}$. | **99.90%** | 43 minutes 12 seconds |
| **Tier 3: Analytics & AI Copilot** | Report Factory, Revenue Recommendations, AI Chat | Availability: Successful query synthesis.<br>Latency: 90th percentile $< 3500\text{ms}$. | **99.50%** | 3 hours 36 minutes |

---

### 2. Error Budget Policy & Release Gating
- When the 30-day error budget for a Tier 0 service is depleted past **50%**, canary deployments are limited to low-risk bug fixes.
- When error budget reaches **100% depletion**, automated production releases are blocked, feature flags are locked, and engineering resources shift entirely to reliability engineering.

---

### 3. Workload Isolation & Bulkheading
1. **Background Job Isolation**: Long-running report generation, bulk ARI synchronization, and night audit processing run on isolated worker pools. Heavy background jobs cannot starve transactional web threads.
2. **Database Connection Pooling**: PgBouncer pools are partitioned by workload type (Transactional Web, Background Worker, Read-Only Analytics).
3. **Tenant Throttling**: Fair-share token bucket rate limiters prevent a single misconfigured property from monopolizing database IOPS or API quotas.
