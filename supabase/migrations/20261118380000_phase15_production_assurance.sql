-- ============================================================================
-- AI HOTEL OS - PHASE 15 DATABASE MIGRATION
-- Ultimate Production Assurance, Enterprise Reliability & Global Hotel Launch Command Center
-- Migration: 20261118380000_phase15_production_assurance.sql
-- ============================================================================

-- 1. Assurance System Components Registry
CREATE TABLE IF NOT EXISTS public.assurance_system_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    component_name TEXT NOT NULL,
    phase_number INT NOT NULL,
    subsystem_key TEXT NOT NULL UNIQUE,
    implementation_status TEXT NOT NULL CHECK (implementation_status IN ('NOT_IMPLEMENTED', 'SIMULATED_ONLY', 'PILOT_READY', 'PRODUCTION_VERIFIED')),
    verification_level TEXT NOT NULL CHECK (verification_level IN ('UNTESTED', 'UNIT_PASSED', 'INTEGRATION_PASSED', 'INVARIANT_CERTIFIED')),
    criticality_tier TEXT NOT NULL CHECK (criticality_tier IN ('TIER_0_MISSION_CRITICAL', 'TIER_1_BUSINESS_CRITICAL', 'TIER_2_OPERATIONAL', 'TIER_3_REPORTING')),
    owner_team TEXT NOT NULL,
    last_verified_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Business Invariant Definitions & Execution Audit
CREATE TABLE IF NOT EXISTS public.business_invariant_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    invariant_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    domain_category TEXT NOT NULL CHECK (domain_category IN ('INVENTORY', 'FINANCE', 'SECURITY', 'TENANT_ISOLATION', 'STATE_MACHINE', 'AI_SAFETY', 'HARDWARE')),
    severity TEXT NOT NULL CHECK (severity IN ('SEV0_DATA_CORRUPTION', 'SEV1_FINANCIAL_LOSS', 'SEV2_OPERATIONAL_IMPACT', 'SEV3_WARNING')),
    formal_expression TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    enforcement_mode TEXT NOT NULL CHECK (enforcement_mode IN ('BLOCKING_TRIGGER', 'SYNCHRONOUS_GATE', 'CONTINUOUS_AUDITOR')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.business_invariant_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    invariant_code TEXT NOT NULL REFERENCES public.business_invariant_definitions(invariant_code) ON DELETE CASCADE,
    execution_scope TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PASS', 'VIOLATION_DETECTED', 'ERROR')),
    violations_count INT NOT NULL DEFAULT 0,
    violation_details JSONB DEFAULT '[]'::jsonb,
    evaluated_records_count INT NOT NULL DEFAULT 0,
    duration_ms INT NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Provider Certification & External Access Registry
CREATE TABLE IF NOT EXISTS public.provider_certification_statuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    provider_key TEXT NOT NULL,
    provider_category TEXT NOT NULL CHECK (provider_category IN ('OTA_CHANNEL', 'PAYMENT_GATEWAY', 'HARDWARE_LOCK', 'BUILDING_IOT', 'FISCAL_INVOICING')),
    provider_name TEXT NOT NULL,
    certification_stage TEXT NOT NULL CHECK (certification_stage IN ('ADAPTER_IMPLEMENTED', 'SANDBOX_AVAILABLE', 'CERTIFICATION_IN_PROGRESS', 'PROVIDER_APPROVED')),
    official_partner_id TEXT,
    dual_publishing_protected BOOLEAN NOT NULL DEFAULT true,
    sandbox_endpoints JSONB DEFAULT '{}'::jsonb,
    production_endpoints JSONB DEFAULT '{}'::jsonb,
    last_ping_status TEXT NOT NULL DEFAULT 'HEALTHY',
    last_ping_at TIMESTAMPTZ,
    certified_by TEXT,
    certified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, provider_key)
);

-- 4. OTA Channel Integrity Checks & Cutover Plans
CREATE TABLE IF NOT EXISTS public.ota_integrity_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    check_type TEXT NOT NULL CHECK (check_type IN ('ARI_SYNC_PARITY', 'IDEMPOTENCY_REPLAY', 'DUAL_PUBLISHING_PROBE', 'WEBHOOK_SIGNATURE')),
    status TEXT NOT NULL CHECK (status IN ('PASS', 'FAIL', 'WARNING')),
    discrepancy_count INT NOT NULL DEFAULT 0,
    details JSONB DEFAULT '{}'::jsonb,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.ota_cutover_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    legacy_channel_manager TEXT NOT NULL,
    target_cutover_at TIMESTAMPTZ NOT NULL,
    cutover_stage TEXT NOT NULL CHECK (cutover_stage IN ('AUDIT_MAPPINGS', 'REQUEST_DISCONNECTION', 'FENCING_PROBE', 'FULL_SYNC_PUSH', 'WEBHOOK_CUTOVER', 'COMPLETED', 'ROLLED_BACK')),
    is_fenced_sole_publisher BOOLEAN NOT NULL DEFAULT false,
    fencing_probe_status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Financial Integrity Checks
CREATE TABLE IF NOT EXISTS public.financial_integrity_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    check_type TEXT NOT NULL CHECK (check_type IN ('DOUBLE_ENTRY_BALANCE', 'ORPHANED_FOLIO_POSTING', 'SETTLEMENT_CLEARING_VARIANCE', 'CURRENCY_PRECISION_AUDIT')),
    fiscal_date DATE NOT NULL,
    total_debits_minor_units BIGINT NOT NULL DEFAULT 0,
    total_credits_minor_units BIGINT NOT NULL DEFAULT 0,
    variance_minor_units BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('BALANCED_ZERO_VARIANCE', 'IMBALANCE_DETECTED', 'AUDIT_EXCEPTION')),
    unreconciled_transactions_count INT NOT NULL DEFAULT 0,
    details JSONB DEFAULT '{}'::jsonb,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Security & Multi-Tenant Assurance Findings
CREATE TABLE IF NOT EXISTS public.security_assurance_findings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    asvs_category TEXT NOT NULL,
    finding_title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL')),
    remediation_status TEXT NOT NULL CHECK (remediation_status IN ('OPEN', 'INVESTIGATING', 'REMEDIATED', 'FALSE_POSITIVE', 'ACCEPTED_RISK')),
    cve_reference TEXT,
    affected_endpoints JSONB DEFAULT '[]'::jsonb,
    remediation_notes TEXT,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    resolved_at TIMESTAMPTZ
);

-- 7. Service Level Objectives & Reliability Measurements
CREATE TABLE IF NOT EXISTS public.service_level_objectives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    service_name TEXT NOT NULL,
    tier TEXT NOT NULL CHECK (tier IN ('TIER_0', 'TIER_1', 'TIER_2', 'TIER_3')),
    sli_metric TEXT NOT NULL,
    target_slo_percentage NUMERIC(6,3) NOT NULL,
    evaluation_window_days INT NOT NULL DEFAULT 30,
    error_budget_total_seconds INT NOT NULL,
    error_budget_remaining_seconds INT NOT NULL,
    current_burn_rate NUMERIC(6,2) NOT NULL DEFAULT 1.0,
    status TEXT NOT NULL CHECK (status IN ('HEALTHY', 'BUDGET_DEPLETING', 'EXHAUSTED')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.service_level_measurements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    service_name TEXT NOT NULL,
    measurement_window_start TIMESTAMPTZ NOT NULL,
    measurement_window_end TIMESTAMPTZ NOT NULL,
    total_requests BIGINT NOT NULL DEFAULT 0,
    successful_requests BIGINT NOT NULL DEFAULT 0,
    p95_latency_ms INT NOT NULL DEFAULT 0,
    p99_latency_ms INT NOT NULL DEFAULT 0,
    measured_availability_percentage NUMERIC(6,3) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Disaster Recovery Plans & Sandbox Rehearsals
CREATE TABLE IF NOT EXISTS public.recovery_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plan_name TEXT NOT NULL,
    target_rpo_seconds INT NOT NULL,
    target_rto_seconds INT NOT NULL,
    strategy TEXT NOT NULL CHECK (strategy IN ('ACTIVE_ACTIVE_MULTI_REGION', 'MULTI_AZ_FAILOVER_WITH_PITR', 'EPHEMERAL_RESTORE_SANDBOX')),
    last_drill_at TIMESTAMPTZ,
    last_measured_rto_seconds INT,
    last_drill_result TEXT CHECK (last_drill_result IN ('SUCCESS', 'FAILED', 'DEGRADED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.recovery_drill_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plan_id UUID NOT NULL REFERENCES public.recovery_plans(id) ON DELETE CASCADE,
    drill_title TEXT NOT NULL,
    sandbox_environment_id TEXT NOT NULL,
    drill_type TEXT NOT NULL CHECK (drill_type IN ('PITR_SNAPSHOT_RESTORE', 'AZ_FAILOVER_SIMULATION', 'SPLIT_BRAIN_FENCING', 'INVARIANT_STRESS_TEST')),
    measured_rto_seconds INT NOT NULL,
    measured_rpo_seconds INT NOT NULL,
    invariants_verified_count INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('PASSED', 'FAILED', 'TIMED_OUT')),
    failure_log TEXT,
    drilled_by TEXT NOT NULL,
    drilled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Legacy Hotel Migration Orchestration
CREATE TABLE IF NOT EXISTS public.hotel_migration_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    legacy_pms_vendor TEXT NOT NULL,
    total_rooms_in_inventory INT NOT NULL,
    migration_window_start TIMESTAMPTZ NOT NULL,
    migration_window_end TIMESTAMPTZ NOT NULL,
    current_stage TEXT NOT NULL CHECK (current_stage IN ('EXTRACTION', 'DRY_RUN_VALIDATION', 'RECONCILIATION_AUDIT', 'STAKEHOLDER_SIGN_OFF', 'LIVE_CUTOVER_COMPLETED', 'ABORTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.hotel_migration_dry_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plan_id UUID NOT NULL REFERENCES public.hotel_migration_plans(id) ON DELETE CASCADE,
    dry_run_number INT NOT NULL,
    imported_reservations_count INT NOT NULL DEFAULT 0,
    imported_folios_count INT NOT NULL DEFAULT 0,
    folio_balance_variance_minor_units BIGINT NOT NULL DEFAULT 0,
    overlapping_booking_conflicts INT NOT NULL DEFAULT 0,
    validation_status TEXT NOT NULL CHECK (validation_status IN ('CLEAN_PARITY', 'EXCEPTIONS_FOUND', 'FATAL_INVARIANT_VIOLATION')),
    exception_summary JSONB DEFAULT '{}'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Release Governance, Artifact Provenance & Canary
CREATE TABLE IF NOT EXISTS public.release_candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version_tag TEXT NOT NULL UNIQUE,
    slsa_level TEXT NOT NULL DEFAULT 'SLSA_LEVEL_3',
    commit_sha TEXT NOT NULL,
    artifact_digest_sha256 TEXT NOT NULL,
    sbom_uri TEXT,
    vulnerabilities_critical_count INT NOT NULL DEFAULT 0,
    vulnerabilities_high_count INT NOT NULL DEFAULT 0,
    test_suite_passed_count INT NOT NULL DEFAULT 0,
    test_suite_total_count INT NOT NULL DEFAULT 0,
    release_status TEXT NOT NULL CHECK (release_status IN ('CANDIDATE_BUILDING', 'SECURITY_VERIFIED', 'CANARY_ACTIVE', 'PROMOTED_PRODUCTION', 'ROLLED_BACK', 'REJECTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.release_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_id UUID NOT NULL REFERENCES public.release_candidates(id) ON DELETE CASCADE,
    approver_role TEXT NOT NULL CHECK (approver_role IN ('VP_ENGINEERING', 'SECURITY_DIRECTOR', 'ASSURANCE_LEAD', 'CFO')),
    approver_name TEXT NOT NULL,
    approval_decision TEXT NOT NULL CHECK (approval_decision IN ('APPROVED', 'REJECTED', 'CONDITIONAL')),
    digital_signature TEXT NOT NULL,
    notes TEXT,
    signed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.canary_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_id UUID NOT NULL REFERENCES public.release_candidates(id) ON DELETE CASCADE,
    canary_ring TEXT NOT NULL CHECK (canary_ring IN ('RING_0_INTERNAL', 'RING_1_PILOT_HOTELS', 'RING_2_REGIONAL_FLEET', 'RING_3_GLOBAL_FLEET')),
    traffic_percentage INT NOT NULL,
    observed_p95_ms INT NOT NULL,
    observed_5xx_rate NUMERIC(5,4) NOT NULL,
    evaluation_result TEXT NOT NULL CHECK (evaluation_result IN ('PROGRESS_TO_NEXT_RING', 'HOLD_AND_MONITOR', 'TRIGGER_EMERGENCY_ROLLBACK')),
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. 12-State Hotel Launch Readiness Gates & Governance Sign-Offs
CREATE TABLE IF NOT EXISTS public.hotel_launch_readiness_gates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    gate_state TEXT NOT NULL CHECK (gate_state IN (
        'NOT_STARTED', 'ASSESSING', 'BLOCKED', 'REMEDIATION', 
        'PILOT_READY', 'PILOT_IN_PROGRESS', 'PILOT_VERIFIED', 
        'PRODUCTION_READY', 'LIVE', 'DEGRADED', 'SUSPENDED', 'ARCHIVED'
    )),
    blockers_count INT NOT NULL DEFAULT 0,
    blockers_list JSONB DEFAULT '[]'::jsonb,
    is_live_ready BOOLEAN NOT NULL DEFAULT false,
    cutover_scheduled_at TIMESTAMPTZ,
    actual_live_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, property_id)
);

CREATE TABLE IF NOT EXISTS public.hotel_launch_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gate_id UUID NOT NULL REFERENCES public.hotel_launch_readiness_gates(id) ON DELETE CASCADE,
    stakeholder_role TEXT NOT NULL CHECK (stakeholder_role IN ('GENERAL_MANAGER', 'FINANCIAL_CONTROLLER', 'REVENUE_MANAGER', 'ASSURANCE_LEAD')),
    signoff_status TEXT NOT NULL CHECK (signoff_status IN ('SIGNED_OFF', 'PENDING', 'REJECTED')),
    signer_name TEXT NOT NULL,
    signer_title TEXT NOT NULL,
    signed_at TIMESTAMPTZ,
    comments TEXT,
    UNIQUE(gate_id, stakeholder_role)
);

-- Row Level Security (RLS) Policies
ALTER TABLE public.assurance_system_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_invariant_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_invariant_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_certification_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ota_integrity_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ota_cutover_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_integrity_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_assurance_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_level_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_level_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_drill_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_migration_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_migration_dry_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.release_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.release_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.canary_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_launch_readiness_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_launch_approvals ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to interact with their own tenant data
CREATE POLICY "Tenant isolation for assurance components" ON public.assurance_system_components
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for business invariants" ON public.business_invariant_definitions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for invariant executions" ON public.business_invariant_executions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for provider certifications" ON public.provider_certification_statuses
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ota integrity checks" ON public.ota_integrity_checks
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ota cutover plans" ON public.ota_cutover_plans
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for financial integrity checks" ON public.financial_integrity_checks
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for security findings" ON public.security_assurance_findings
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for SLOs" ON public.service_level_objectives
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for SLO measurements" ON public.service_level_measurements
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for recovery plans" ON public.recovery_plans
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for recovery drill records" ON public.recovery_drill_records
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for hotel migration plans" ON public.hotel_migration_plans
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for hotel migration dry runs" ON public.hotel_migration_dry_runs
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Global access for release candidates" ON public.release_candidates
    USING (true);

CREATE POLICY "Global access for release approvals" ON public.release_approvals
    USING (true);

CREATE POLICY "Global access for canary evaluations" ON public.canary_evaluations
    USING (true);

CREATE POLICY "Tenant isolation for launch readiness gates" ON public.hotel_launch_readiness_gates
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for launch approvals" ON public.hotel_launch_approvals
    USING (true);

-- Helpful Performance Indexes
CREATE INDEX IF NOT EXISTS idx_invariant_exec_code_time ON public.business_invariant_executions(invariant_code, executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_provider_cert_lookup ON public.provider_certification_statuses(tenant_id, provider_category);
CREATE INDEX IF NOT EXISTS idx_ota_integrity_lookup ON public.ota_integrity_checks(property_id, channel_key);
CREATE INDEX IF NOT EXISTS idx_financial_integrity_lookup ON public.financial_integrity_checks(property_id, fiscal_date DESC);
CREATE INDEX IF NOT EXISTS idx_launch_gates_state ON public.hotel_launch_readiness_gates(tenant_id, gate_state);
