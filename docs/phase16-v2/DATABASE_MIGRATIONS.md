# Phase 16 V2: Database Schema Architecture & Migrations

## Migration Manifest
Migration: `20261118410000_phase16_v2_fleet_reliability_trust_cloud.sql`
Appended to: `supabase/all_migrations.sql`

## Key Relational Entities Added
1. `fleet_v2_tenant_provisioning_sagas`: SAGA step persistence, idempotency keys, and reconciliation states.
2. `fleet_v2_onboarding_dependency_nodes`: Directed acyclic graph tracking prerequisites per capability.
3. `fleet_v2_property_capability_readiness`: Granular per-property readiness states (e.g. PMS, OTA_ARI, PAYMENTS).
4. `fleet_v2_business_integrity_probes`: Synthetic probe run records and findings.
5. `fleet_v2_sli_evaluations`: Evaluated good/total event observations over defined measurement windows.
6. `fleet_v2_error_budget_snapshots`: Calculated burn rates and freeze policy evaluations.
7. `fleet_v2_recovery_runbook_catalog`: Versioned runbooks with risk taxonomy (R0–R4) and rollback plans.
8. `fleet_v2_recovery_executions`: Execution records with pre/postcondition verifications.
9. `fleet_v2_recovery_kill_switches`: Active kill switch records across the 6 scopes.
10. `fleet_v2_operations_evidence_records`: Immutable evidence ledger for all operations actions.
