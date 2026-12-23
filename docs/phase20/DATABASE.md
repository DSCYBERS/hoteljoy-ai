# Phase 20: Global Hospitality Network Intelligence — Database Architecture & Relational Entities

### 1. Dedicated Relational Tables
Phase 20 introduces 12 dedicated relational tables in PostgreSQL / Supabase, leaving canonical tables untouched:

1. `network_definitions`: Top-level network registry (group ID, name, code, governing entity).
2. `network_participations`: Property membership records with effective dates, approval state, and tier.
3. `network_relationships`: Legal entity bonds (`COMMON_OWNERSHIP`, `MANAGEMENT_AGREEMENT`, `FRANCHISE`, `SHARED_SERVICES`).
4. `network_sharing_agreements`: Scoped data exchange agreements by purpose and data class.
5. `network_twin_projections`: Derived operating state snapshots of participating properties.
6. `network_twin_incidents`: Cross-property correlated disruptions and operational impacts.
7. `network_federated_queries`: In-situ query plans, execution logs, and k-anonymity verifications.
8. `network_council_analyses`: Multi-agent collaborative findings, scoped delegations, and evidence links.
9. `network_scenarios`: Portfolio simulation definitions, parameters, and evaluated tradeoff outcomes.
10. `network_decision_contracts`: Cryptographic multi-party proposals, SHA-256 digests, and signatures.
11. `network_coordination_cases`: Disruption & guest re-accommodation cases with 14-state machine.
12. `network_workforce_requests`: Cross-property staff loan proposals with compliance and qualification verifications.
