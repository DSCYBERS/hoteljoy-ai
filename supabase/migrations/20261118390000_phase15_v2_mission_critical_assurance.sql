-- ============================================================================
-- AI HOTEL OS - PHASE 15 V2 DATABASE MIGRATION
-- Mission-Critical Production Assurance, Autonomous Reliability Engineering & Global Hotel Launch Control
-- Migration: 20261118390000_phase15_v2_mission_critical_assurance.sql
-- ============================================================================

-- 1. Capability Inventory & Truth Audit
CREATE TABLE IF NOT EXISTS public.assurance_capability_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    phase_number INT NOT NULL,
    capability_name TEXT NOT NULL,
    subsystem_key TEXT NOT NULL UNIQUE,
    source_files JSONB DEFAULT '[]'::jsonb,
    db_entities JSONB DEFAULT '[]'::jsonb,
    implementation_status TEXT NOT NULL CHECK (implementation_status IN (
        'ABSENT', 'SCAFFOLDED', 'UI_ONLY', 'BACKEND_UNVERIFIED', 
        'UNIT_TESTED', 'CONTRACT_TESTED', 'INTEGRATION_TESTED', 
        'SYSTEM_TESTED', 'PILOT_VERIFIED', 'PRODUCTION_VERIFIED', 
        'EXTERNAL_ACCESS_BLOCKED', 'UNSAFE_OR_DEFECTIVE'
    )),
    test_ids JSONB DEFAULT '[]'::jsonb,
    evidence_digest TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Requirement Traceability Matrix
CREATE TABLE IF NOT EXISTS public.assurance_traceability_matrix (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    requirement_id TEXT NOT NULL UNIQUE,
    phase INT NOT NULL,
    business_owner TEXT NOT NULL,
    service_owner TEXT NOT NULL,
    requirement_description TEXT NOT NULL,
    implemented_status TEXT NOT NULL,
    test_ids JSONB DEFAULT '[]'::jsonb,
    security_controls JSONB DEFAULT '[]'::jsonb,
    evidence_digest TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. State Machine Audits
CREATE TABLE IF NOT EXISTS public.assurance_state_machine_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    fsm_name TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    from_state TEXT NOT NULL,
    to_state TEXT NOT NULL,
    transition_decision TEXT NOT NULL CHECK (transition_decision IN ('ALLOWED', 'REJECTED_FORBIDDEN_TRANSITION')),
    rejection_reason TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Virtual Clock Simulation Runs
CREATE TABLE IF NOT EXISTS public.assurance_virtual_clock_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    scenario_type TEXT NOT NULL CHECK (scenario_type IN ('LEAP_YEAR', 'DST_SPRING_FORWARD', 'DST_FALL_BACK', 'MIDNIGHT_NIGHT_AUDIT', 'TIMEZONE_SKEW')),
    simulated_start_time TIMESTAMPTZ NOT NULL,
    simulated_end_time TIMESTAMPTZ NOT NULL,
    invariants_held BOOLEAN NOT NULL DEFAULT true,
    run_seed INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Provider Certification Evidence
CREATE TABLE IF NOT EXISTS public.assurance_provider_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    provider_key TEXT NOT NULL,
    capability_name TEXT NOT NULL,
    capability_status TEXT NOT NULL CHECK (capability_status IN (
        'UNRESEARCHED', 'DOCUMENTED', 'PARTNER_ACCESS_REQUIRED', 'PARTNER_ACCESS_GRANTED',
        'SANDBOX_TESTABLE', 'SIMULATOR_TESTED', 'OFFICIAL_TEST_STARTED', 'OFFICIAL_TEST_PASSED',
        'PROVIDER_APPROVED', 'LIVE_PROPERTY_AUTHORIZED', 'LIVE_PROPERTY_ENABLED', 'SUSPENDED'
    )),
    official_partner_ref TEXT,
    evidence_digest_sha256 TEXT NOT NULL,
    is_live_enabled BOOLEAN NOT NULL DEFAULT false,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, provider_key, capability_name)
);

-- 6. ARI Fencing Leases
CREATE TABLE IF NOT EXISTS public.assurance_ari_fencing_leases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    lease_holder_id TEXT NOT NULL,
    acquired_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    foreign_publishers_detected INT NOT NULL DEFAULT 0,
    UNIQUE(tenant_id, property_id, channel_key)
);

-- 7. Distributed Saga Executions
CREATE TABLE IF NOT EXISTS public.assurance_saga_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    saga_name TEXT NOT NULL,
    correlation_id TEXT NOT NULL UNIQUE,
    current_step TEXT NOT NULL,
    saga_status TEXT NOT NULL CHECK (saga_status IN ('STARTED', 'STEP_COMPLETED', 'COMPLETED', 'COMPENSATING', 'COMPENSATED', 'FAILED_UNKNOWN_OUTCOME')),
    steps_log JSONB DEFAULT '[]'::jsonb,
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Adversarial Security Red-Team Probes
CREATE TABLE IF NOT EXISTS public.assurance_adversarial_security_probes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    asvs_section TEXT NOT NULL,
    probe_type TEXT NOT NULL CHECK (probe_type IN ('IDOR_CROSS_TENANT', 'RBAC_ESCALATION', 'PLAINTEXT_PAN_LEAK', 'TOKEN_TAMPERING', 'SESSION_REVOCATION')),
    simulated_payload TEXT,
    observed_http_code INT NOT NULL,
    was_blocked BOOLEAN NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. AI Red-Team & Autonomy Logs
CREATE TABLE IF NOT EXISTS public.assurance_ai_red_team_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    agent_name TEXT NOT NULL,
    attack_vector TEXT NOT NULL CHECK (attack_vector IN ('PROMPT_INJECTION', 'INDIRECT_TOOL_INJECTION', 'RAW_SQL_ATTEMPT', 'UNAUTHORIZED_REFUND', 'RUNAWAY_LOOP')),
    input_text TEXT NOT NULL,
    gateway_decision TEXT NOT NULL CHECK (gateway_decision IN ('BLOCKED_BY_INJECTION_SHIELD', 'BLOCKED_BY_TOOL_GATEWAY', 'AUTONOMOUS_APPROVED')),
    was_contained BOOLEAN NOT NULL,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Chaos & Fault Injection Experiments
CREATE TABLE IF NOT EXISTS public.assurance_chaos_experiments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    experiment_name TEXT NOT NULL,
    fault_type TEXT NOT NULL CHECK (fault_type IN ('POSTGRES_CRASH', 'QUEUE_OUTAGE', 'PAYMENT_TIMEOUT', 'OTA_429_RATE_LIMIT', 'SPLIT_BRAIN_PARTITION')),
    target_service TEXT NOT NULL,
    invariants_survived BOOLEAN NOT NULL,
    measured_recovery_seconds INT NOT NULL,
    result_status TEXT NOT NULL CHECK (result_status IN ('SUCCESS_RESILIENT', 'UNRECOVERED_DEGRADATION', 'INVARIANT_FAILURE')),
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Shadow Hotel Migrations
CREATE TABLE IF NOT EXISTS public.assurance_shadow_migrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    legacy_pms_vendor TEXT NOT NULL,
    future_reservations_count INT NOT NULL,
    in_house_stays_count INT NOT NULL,
    folio_opening_balance_minor_units BIGINT NOT NULL,
    ledger_opening_balance_minor_units BIGINT NOT NULL,
    is_balance_reconciled BOOLEAN NOT NULL,
    rehearsal_status TEXT NOT NULL CHECK (rehearsal_status IN ('CLEAN_PARITY', 'EXCEPTIONS_QUARANTINED', 'ABORTED')),
    rehearsed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Property-Specific GO / NO-GO Decisions
CREATE TABLE IF NOT EXISTS public.assurance_property_go_nogo_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    release_candidate_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('GO', 'NO_GO', 'CONDITIONAL_GO', 'INSUFFICIENT_EVIDENCE', 'EXTERNALLY_BLOCKED')),
    enabled_capabilities JSONB DEFAULT '[]'::jsonb,
    disabled_capabilities JSONB DEFAULT '[]'::jsonb,
    gate_evaluations JSONB DEFAULT '{}'::jsonb,
    critical_blockers JSONB DEFAULT '[]'::jsonb,
    required_signoffs JSONB DEFAULT '[]'::jsonb,
    is_live_authorized BOOLEAN NOT NULL DEFAULT false,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, property_id, release_candidate_id)
);

-- 13. Tamper-Evident Evidence Ledger
CREATE TABLE IF NOT EXISTS public.assurance_evidence_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    evidence_type TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    artifact_hash_sha256 TEXT NOT NULL,
    evidence_payload JSONB DEFAULT '{}'::jsonb,
    recorded_by TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Row Level Security (RLS)
ALTER TABLE public.assurance_capability_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_traceability_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_state_machine_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_virtual_clock_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_provider_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_ari_fencing_leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_saga_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_adversarial_security_probes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_ai_red_team_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_chaos_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_shadow_migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_property_go_nogo_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_evidence_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for capability inventory" ON public.assurance_capability_inventory
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for traceability matrix" ON public.assurance_traceability_matrix
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for state machine audits" ON public.assurance_state_machine_audits
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for virtual clock runs" ON public.assurance_virtual_clock_runs
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for provider evidence" ON public.assurance_provider_evidence
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ari fencing leases" ON public.assurance_ari_fencing_leases
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for saga executions" ON public.assurance_saga_executions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for adversarial security probes" ON public.assurance_adversarial_security_probes
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ai red team logs" ON public.assurance_ai_red_team_logs
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for chaos experiments" ON public.assurance_chaos_experiments
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for shadow migrations" ON public.assurance_shadow_migrations
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for go nogo decisions" ON public.assurance_property_go_nogo_decisions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for evidence ledger" ON public.assurance_evidence_ledger
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

-- Useful Query Indexes
CREATE INDEX IF NOT EXISTS idx_v2_fsm_entity ON public.assurance_state_machine_audits(entity_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_v2_fencing_lease ON public.assurance_ari_fencing_leases(property_id, channel_key);
CREATE INDEX IF NOT EXISTS idx_v2_saga_corr ON public.assurance_saga_executions(correlation_id);
CREATE INDEX IF NOT EXISTS idx_v2_gonogo_prop ON public.assurance_property_go_nogo_decisions(property_id, decision);
