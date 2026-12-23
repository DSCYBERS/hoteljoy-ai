-- ============================================================================
-- AI HOTEL OS - PHASE 16 V2 DATABASE MIGRATION
-- Global Hospitality Fleet Reliability, Autonomous Operations & Enterprise Customer Trust Cloud
-- Migration: 20261118410000_phase16_v2_fleet_reliability_trust_cloud.sql
-- ============================================================================

-- 1. Tenant Provisioning SAGA (13 Deterministic States)
CREATE TABLE IF NOT EXISTS public.fleet_v2_tenant_provisioning_sagas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    saga_state TEXT NOT NULL CHECK (saga_state IN (
        'REQUESTED', 'ELIGIBILITY_CHECK', 'APPROVAL_REQUIRED', 'APPROVED',
        'RESOURCE_PLANNING', 'PROVISIONING', 'SECURITY_VALIDATION',
        'CONFIGURATION', 'VERIFICATION', 'READY_FOR_ONBOARDING',
        'FAILED', 'RECONCILIATION_REQUIRED', 'CANCELLED'
    )),
    idempotency_key TEXT NOT NULL UNIQUE,
    current_step INT NOT NULL DEFAULT 1,
    allocated_resources JSONB NOT NULL DEFAULT '{}'::jsonb,
    compensation_log JSONB NOT NULL DEFAULT '[]'::jsonb,
    error_detail TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Onboarding Dependency Graph
CREATE TABLE IF NOT EXISTS public.fleet_v2_onboarding_dependency_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    node_code TEXT NOT NULL,
    depends_on JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_satisfied BOOLEAN NOT NULL DEFAULT false,
    satisfied_by UUID,
    evidence_digest TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, node_code)
);

-- 3. Property Capability Readiness (13 Dimensions, 11 States)
CREATE TABLE IF NOT EXISTS public.fleet_v2_property_capability_readiness (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    capability_name TEXT NOT NULL CHECK (capability_name IN (
        'PMS', 'DIRECT_BOOKING', 'OTA_ARI', 'OTA_RESERVATIONS',
        'PAYMENTS', 'POS', 'FINANCE', 'GUEST_PORTAL', 'DIGITAL_KEYS',
        'WORKFORCE', 'AI_AGENTS', 'SMART_PROPERTY', 'ENTERPRISE_ANALYTICS'
    )),
    readiness_status TEXT NOT NULL CHECK (readiness_status IN (
        'NOT_CONFIGURED', 'CONFIGURING', 'TESTING', 'EXTERNAL_APPROVAL_PENDING',
        'PHASE15_BLOCKED', 'PILOT_READY', 'PILOT_ACTIVE', 'PRODUCTION_APPROVED',
        'PRODUCTION_ACTIVE', 'SUSPENDED', 'UNKNOWN'
    )),
    phase15_gate_token TEXT,
    notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, capability_name)
);

-- 4. Business Integrity Probes
CREATE TABLE IF NOT EXISTS public.fleet_v2_business_integrity_probes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    probe_family TEXT NOT NULL CHECK (probe_family IN (
        'DIRECT_BOOKING_READINESS', 'PMS_RESERVATION_PATH', 'OTA_INBOX_PROCESSING',
        'ARI_QUEUE_PROGRESS', 'PAYMENT_PROVIDER_STATUS', 'FINANCIAL_POSTING_PIPELINE'
    )),
    status TEXT NOT NULL CHECK (status IN ('PASSED', 'FAILED', 'INSUFFICIENT_DATA')),
    observed_latency_ms NUMERIC(8, 2) NOT NULL,
    invariant_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Fleet Digital Operations Twin
CREATE TABLE IF NOT EXISTS public.fleet_v2_fleet_digital_twins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL UNIQUE,
    organization_id UUID NOT NULL,
    deployed_version TEXT NOT NULL,
    region TEXT NOT NULL,
    dimensions JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_telemetry_at TIMESTAMPTZ,
    is_stale BOOLEAN NOT NULL DEFAULT false,
    projection_version INT NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. OTA Connectivity States & Active Publisher Lease
CREATE TABLE IF NOT EXISTS public.fleet_v2_ota_connectivity_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    authorization_status TEXT NOT NULL CHECK (authorization_status IN ('AUTHORIZED', 'EXPIRED', 'PENDING_APPROVAL', 'REVOKED')),
    ari_queue_lag_sec NUMERIC(8, 2) NOT NULL DEFAULT 0,
    inbox_lag_count INT NOT NULL DEFAULT 0,
    active_publisher_lease TEXT NOT NULL,
    circuit_state TEXT NOT NULL DEFAULT 'CLOSED' CHECK (circuit_state IN ('CLOSED', 'HALF_OPEN', 'OPEN')),
    last_sync_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, channel_key)
);

-- 7. Payment & Finance Integrity Signals
CREATE TABLE IF NOT EXISTS public.fleet_v2_finance_integrity_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    signal_type TEXT NOT NULL CHECK (signal_type IN (
        'PAYMENT_CALLBACK_FAILURE', 'PAYMENT_OUTCOME_UNKNOWN',
        'REFUND_RECONCILIATION', 'PROCESSOR_CLEARING_MISMATCH',
        'FOLIO_POSTING_FAILURE', 'JOURNAL_RECONCILIATION_FAILURE'
    )),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    variance_amount NUMERIC(12, 2) DEFAULT 0.00,
    affected_transaction_id TEXT,
    is_reconciled BOOLEAN NOT NULL DEFAULT false,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. SLI Definitions & Error Budget Snapshots
CREATE TABLE IF NOT EXISTS public.fleet_v2_sli_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    service_name TEXT NOT NULL,
    good_events_expr TEXT NOT NULL,
    total_events_expr TEXT NOT NULL,
    target_pct NUMERIC(5, 2) NOT NULL CHECK (target_pct BETWEEN 0 AND 100),
    window_days INT NOT NULL DEFAULT 30,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.fleet_v2_error_budget_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sli_id UUID NOT NULL REFERENCES public.fleet_v2_sli_definitions(id) ON DELETE CASCADE,
    measurement_window_start TIMESTAMPTZ NOT NULL,
    measurement_window_end TIMESTAMPTZ NOT NULL,
    observed_sli NUMERIC(5, 2) NOT NULL,
    allowed_burn_rate NUMERIC(6, 2) NOT NULL DEFAULT 1.00,
    actual_burn_rate NUMERIC(6, 2) NOT NULL,
    is_freeze_active BOOLEAN NOT NULL DEFAULT false,
    snapshot_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Causal Incident Correlations
CREATE TABLE IF NOT EXISTS public.fleet_v2_incident_correlations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL,
    correlated_incident_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    causal_classification TEXT NOT NULL CHECK (causal_classification IN ('CORRELATED', 'SUSPECTED_COMMON_CAUSE', 'VERIFIED_COMMON_CAUSE')),
    common_dependency TEXT,
    root_cause_verified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Zero-Trust Support Sessions 2.0
CREATE TABLE IF NOT EXISTS public.fleet_v2_support_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_token TEXT NOT NULL UNIQUE,
    case_id UUID NOT NULL,
    organization_id UUID NOT NULL,
    property_id UUID,
    engineer_id UUID NOT NULL,
    supervisor_id UUID NOT NULL,
    customer_admin_approved BOOLEAN NOT NULL DEFAULT false,
    valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    valid_until TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    is_break_glass BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Autonomous Recovery Runbook Catalog (R0-R4)
CREATE TABLE IF NOT EXISTS public.fleet_v2_recovery_runbook_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_code TEXT NOT NULL UNIQUE,
    version TEXT NOT NULL DEFAULT '1.0.0',
    risk_class TEXT NOT NULL CHECK (risk_class IN ('R0', 'R1', 'R2', 'R3', 'R4')),
    allowed_services JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_prohibited BOOLEAN NOT NULL DEFAULT false,
    script_handler TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Recovery Executions with Pre/Postcondition Evidence
CREATE TABLE IF NOT EXISTS public.fleet_v2_recovery_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_code TEXT NOT NULL REFERENCES public.fleet_v2_recovery_runbook_catalog(runbook_code),
    property_id UUID NOT NULL,
    execution_mode TEXT NOT NULL CHECK (execution_mode IN ('SIMULATION', 'LIVE')),
    status TEXT NOT NULL CHECK (status IN (
        'SIMULATED', 'PENDING_APPROVAL', 'APPROVED', 'EXECUTING',
        'VERIFIED_SUCCESS', 'FAILED', 'RECONCILIATION_REQUIRED'
    )),
    precondition_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    postcondition_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
    triggered_by UUID NOT NULL,
    approved_by UUID,
    second_approver_by UUID,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 13. Granular Emergency Kill Switches (6 Scopes)
CREATE TABLE IF NOT EXISTS public.fleet_v2_recovery_kill_switches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope TEXT NOT NULL CHECK (scope IN ('GLOBAL', 'REGION', 'TENANT', 'PROPERTY', 'SERVICE', 'RUNBOOK')),
    target_identifier TEXT NOT NULL,
    reason TEXT NOT NULL,
    engaged_by UUID NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    engaged_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    disengaged_at TIMESTAMPTZ,
    UNIQUE(scope, target_identifier)
);

-- 14. Operations Evidence Records
CREATE TABLE IF NOT EXISTS public.fleet_v2_operations_evidence_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    correlation_id TEXT NOT NULL,
    operation_type TEXT NOT NULL,
    tenant_id UUID NOT NULL,
    property_id UUID,
    actor_id TEXT NOT NULL,
    policy_version TEXT NOT NULL,
    result TEXT NOT NULL,
    evidence_hash TEXT NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Helpful Query Indexes
CREATE INDEX IF NOT EXISTS idx_fleet_v2_saga_org ON public.fleet_v2_tenant_provisioning_sagas(organization_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_dep_prop ON public.fleet_v2_onboarding_dependency_nodes(property_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_readiness_prop ON public.fleet_v2_property_capability_readiness(property_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_twin_org ON public.fleet_v2_fleet_digital_twins(organization_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_kill_scope ON public.fleet_v2_recovery_kill_switches(scope, target_identifier) WHERE is_active = true;
