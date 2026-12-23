# AI Hotel OS — Phase 6: AI SRE & Reliability Agents

## 1. Catalog of 6 Specialized Reliability Agents
1. `InfrastructureSupervisorAgent`: Monitors node health, container lifecycle, and CPU/memory pressure.
2. `DatabaseHealthAgent`: Tracks PostgreSQL connection pools, transaction locks, replication lag, and slow queries.
3. `OTAReliabilityAgent`: Diagnoses OTA ARI sync delays, rate parity disparities, and channel API timeouts.
4. `SecurityTriageAgent`: Analyzes unauthorized query patterns, brute-force anomalies, and privileged role escalations.
5. `PerformanceAnalystAgent`: Detects latency regressions, worker queue bottlenecks, and memory leak patterns.
6. `RecoveryAdvisorAgent`: Guides disaster recovery drills, validates backup checksums, and formulates failover plans.

## 2. Operational Authority Boundaries
AI SRE agents operate in a read-only advisory capacity with bounded tool permissions. They can analyze telemetry, correlate distributed traces, and draft incident runbook proposals. They are strictly prohibited from autonomously executing destructive actions (e.g., dropping databases, wiping backups, altering live OTA credentials, or terminating active tenant accounts).
