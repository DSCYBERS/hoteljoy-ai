-- ============================================================================
-- AI HOTEL OS - PHASE 16 DATABASE MIGRATION
-- Global Hotel Fleet Operations, AI Customer Success & Autonomous Support Cloud
-- Migration: 20261118400000_phase16_fleet_operations_support_cloud.sql
-- ============================================================================

-- 1. Tenant Lifecycles (15 Deterministic States)
CREATE TABLE IF NOT EXISTS public.fleet_tenant_lifecycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL UNIQUE,
    tenant_name TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN (
        'LEAD_PROSPECT', 'EVALUATION_TRIAL', 'CONTRACT_NEGOTIATION',
        'PROVISIONING_QUEUED', 'PROVISIONING_ACTIVE', 'ONBOARDING_IN_PROGRESS',
        'PHASE15_GATE_VERIFYING', 'LIVE_OPERATIONAL', 'ACTIVE_HEALTHY',
        'UNDER_SUPERVISION', 'PAYMENT_DELINQUENT', 'SUSPENDED_GRACE',
        'FROZEN_RESTRICTED', 'OFFBOARDING_SCHEDULED', 'TERMINATED_ARCHIVED'
    )),
    tier TEXT NOT NULL DEFAULT 'STANDARD' CHECK (tier IN ('STANDARD', 'PREMIUM', 'ENTERPRISE')),
    primary_contact JSONB NOT NULL DEFAULT '{}'::jsonb,
    billing_status TEXT NOT NULL DEFAULT 'CURRENT' CHECK (billing_status IN ('CURRENT', 'GRACE', 'DELINQUENT', 'FROZEN')),
    audit_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Tenant Provisioning Requests
CREATE TABLE IF NOT EXISTS public.fleet_tenant_provisioning_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    requested_by UUID NOT NULL,
    tier TEXT NOT NULL,
    isolation_mode TEXT NOT NULL DEFAULT 'SCHEMA_ISOLATED',
    target_region TEXT NOT NULL DEFAULT 'US_EAST',
    status TEXT NOT NULL CHECK (status IN ('QUEUED', 'PROVISIONING', 'COMPLETED', 'FAILED')),
    idempotency_key TEXT NOT NULL UNIQUE,
    allocated_resources JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 3. Property Onboarding Projects
CREATE TABLE IF NOT EXISTS public.fleet_property_onboarding_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID NOT NULL UNIQUE,
    property_name TEXT NOT NULL,
    template_name TEXT NOT NULL CHECK (template_name IN ('BOUTIQUE_HOTEL', 'LUXURY_RESORT', 'AIRPORT_TRANSIT', 'EXTENDED_STAY')),
    target_go_live TIMESTAMPTZ,
    current_phase TEXT NOT NULL DEFAULT 'SETUP',
    progress_pct INT NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'READY_FOR_ASSURANCE', 'GATE_FAILED', 'ACTIVATED', 'ABANDONED')),
    phase15_gate_passed BOOLEAN NOT NULL DEFAULT false,
    phase15_gate_token TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Property Onboarding Checkpoints
CREATE TABLE IF NOT EXISTS public.fleet_onboarding_checkpoints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.fleet_property_onboarding_projects(id) ON DELETE CASCADE,
    checkpoint_code TEXT NOT NULL,
    name TEXT NOT NULL,
    required_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_REVIEW', 'PASSED', 'REJECTED', 'WAIVED')),
    completed_by UUID,
    evidence_notes TEXT,
    completed_at TIMESTAMPTZ,
    UNIQUE(project_id, checkpoint_code)
);

-- 5. Fleet Health Snapshots
CREATE TABLE IF NOT EXISTS public.fleet_health_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID NOT NULL,
    overall_health_score NUMERIC(5, 2) NOT NULL CHECK (overall_health_score BETWEEN 0 AND 100),
    latency_p95_ms NUMERIC(8, 2) NOT NULL,
    error_rate_pct NUMERIC(5, 4) NOT NULL,
    sync_lag_sec NUMERIC(8, 2) NOT NULL,
    alert_severity TEXT NOT NULL CHECK (alert_severity IN ('HEALTHY', 'WARNING', 'DEGRADED', 'CRITICAL')),
    active_anomalies JSONB NOT NULL DEFAULT '[]'::jsonb,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Integration Health Signals
CREATE TABLE IF NOT EXISTS public.fleet_integration_health_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    integration_category TEXT NOT NULL CHECK (integration_category IN ('OTA', 'PAYMENT', 'LOCK', 'GATEWAY', 'ERP')),
    provider_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('HEALTHY', 'DEGRADED', 'DOWN', 'MAINTENANCE')),
    last_successful_sync TIMESTAMPTZ,
    consecutive_failures INT NOT NULL DEFAULT 0,
    circuit_breaker_state TEXT NOT NULL DEFAULT 'CLOSED' CHECK (circuit_breaker_state IN ('CLOSED', 'HALF_OPEN', 'OPEN')),
    error_detail TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, integration_category, provider_name)
);

-- 7. Fleet Support Cases
CREATE TABLE IF NOT EXISTS public.fleet_support_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_number TEXT NOT NULL UNIQUE,
    organization_id UUID NOT NULL,
    property_id UUID,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    priority TEXT NOT NULL CHECK (priority IN ('P1_CRITICAL', 'P2_MAJOR', 'P3_STANDARD', 'P4_LOW')),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'AWAITING_APPROVAL', 'RESOLVED', 'CLOSED')),
    assigned_to UUID,
    sla_breached BOOLEAN NOT NULL DEFAULT false,
    sla_due_at TIMESTAMPTZ NOT NULL,
    root_cause TEXT,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Support Case Events
CREATE TABLE IF NOT EXISTS public.fleet_support_case_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    actor_id UUID NOT NULL,
    actor_role TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Support AI Diagnoses
CREATE TABLE IF NOT EXISTS public.fleet_support_ai_diagnoses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    confidence_score NUMERIC(5, 2) NOT NULL CHECK (confidence_score BETWEEN 0 AND 100),
    suggested_runbook_id TEXT,
    suspected_subsystem TEXT NOT NULL,
    read_only_evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    risk_assessment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Support AI Diagnostic Tool Runs
CREATE TABLE IF NOT EXISTS public.fleet_support_ai_tool_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    diagnosis_id UUID REFERENCES public.fleet_support_ai_diagnoses(id) ON DELETE SET NULL,
    case_id UUID NOT NULL REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    tool_name TEXT NOT NULL,
    bounded_args JSONB NOT NULL DEFAULT '{}'::jsonb,
    execution_result JSONB NOT NULL DEFAULT '{}'::jsonb,
    execution_duration_ms INT NOT NULL,
    is_read_only BOOLEAN NOT NULL DEFAULT true,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Remediation Runbooks Catalog
CREATE TABLE IF NOT EXISTS public.fleet_remediation_runbooks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    risk_level TEXT NOT NULL CHECK (risk_level IN ('L0', 'L1', 'L2', 'L3', 'L4')),
    allowed_subsystems JSONB NOT NULL DEFAULT '[]'::jsonb,
    requires_supervisor_approval BOOLEAN NOT NULL DEFAULT false,
    requires_two_person_rule BOOLEAN NOT NULL DEFAULT false,
    is_prohibited BOOLEAN NOT NULL DEFAULT false,
    script_handler TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Remediation Executions
CREATE TABLE IF NOT EXISTS public.fleet_remediation_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_id UUID NOT NULL REFERENCES public.fleet_remediation_runbooks(id),
    case_id UUID REFERENCES public.fleet_support_cases(id) ON DELETE SET NULL,
    property_id UUID NOT NULL,
    risk_level TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('SIMULATING', 'PENDING_APPROVAL', 'APPROVED', 'EXECUTING', 'SUCCEEDED', 'FAILED', 'ABORTED')),
    triggered_by UUID NOT NULL,
    approved_by UUID,
    second_approver_by UUID,
    execution_log JSONB NOT NULL DEFAULT '[]'::jsonb,
    rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 13. Just-In-Time (JIT) Support Access Grants
CREATE TABLE IF NOT EXISTS public.fleet_support_access_grants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID,
    support_engineer_id UUID NOT NULL,
    supervisor_id UUID NOT NULL,
    reason TEXT NOT NULL,
    justification_ticket_id UUID REFERENCES public.fleet_support_cases(id),
    granted_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
    valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    valid_until TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. Support Access Audits
CREATE TABLE IF NOT EXISTS public.fleet_support_access_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grant_id UUID NOT NULL REFERENCES public.fleet_support_access_grants(id) ON DELETE CASCADE,
    action_name TEXT NOT NULL,
    resource_accessed TEXT NOT NULL,
    request_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    response_code INT NOT NULL,
    ip_address TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. SLA Policies
CREATE TABLE IF NOT EXISTS public.fleet_sla_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier TEXT NOT NULL CHECK (tier IN ('STANDARD', 'PREMIUM', 'ENTERPRISE')),
    priority TEXT NOT NULL CHECK (priority IN ('P1_CRITICAL', 'P2_MAJOR', 'P3_STANDARD', 'P4_LOW')),
    target_first_response_minutes INT NOT NULL,
    target_resolution_minutes INT NOT NULL,
    business_hours_only BOOLEAN NOT NULL DEFAULT false,
    holiday_calendar_id TEXT,
    UNIQUE(tier, priority)
);

-- 16. SLA Clock Executions
CREATE TABLE IF NOT EXISTS public.fleet_sla_clock_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL UNIQUE REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    policy_id UUID NOT NULL REFERENCES public.fleet_sla_policies(id),
    first_response_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    response_sla_met BOOLEAN,
    resolution_sla_met BOOLEAN,
    paused_minutes INT NOT NULL DEFAULT 0,
    total_active_minutes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 17. Customer Health Snapshots
CREATE TABLE IF NOT EXISTS public.fleet_customer_health_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    overall_score NUMERIC(5, 2) NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    adoption_score NUMERIC(5, 2) NOT NULL CHECK (adoption_score BETWEEN 0 AND 100),
    satisfaction_score NUMERIC(5, 2) NOT NULL CHECK (satisfaction_score BETWEEN 0 AND 100),
    financial_health_score NUMERIC(5, 2) NOT NULL CHECK (financial_health_score BETWEEN 0 AND 100),
    renewal_risk TEXT NOT NULL CHECK (renewal_risk IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    trailing_30d_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 18. Customer Success Plans
CREATE TABLE IF NOT EXISTS public.fleet_customer_success_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RECOVERY', 'OFFBOARDING')),
    playbook_type TEXT NOT NULL,
    target_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
    assigned_csm UUID,
    next_qbr_date TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 19. Subscription Reconciliations
CREATE TABLE IF NOT EXISTS public.fleet_subscription_reconciliations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    plan_id TEXT NOT NULL,
    billing_cycle TEXT NOT NULL,
    rooms_billed INT NOT NULL,
    rooms_active INT NOT NULL,
    base_fee NUMERIC(12, 2) NOT NULL,
    overage_fee NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_due NUMERIC(12, 2) NOT NULL,
    reconciliation_status TEXT NOT NULL CHECK (reconciliation_status IN ('MATCH', 'DISCREPANCY_UNDER', 'DISCREPANCY_OVER', 'DISPUTED')),
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 20. Entitlement Evaluations
CREATE TABLE IF NOT EXISTS public.fleet_entitlement_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    feature_key TEXT NOT NULL,
    is_entitled BOOLEAN NOT NULL,
    limit_max INT,
    current_usage INT,
    grace_period_until TIMESTAMPTZ,
    evaluation_context JSONB NOT NULL DEFAULT '{}'::jsonb,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 21. Fleet Feature Flags
CREATE TABLE IF NOT EXISTS public.fleet_feature_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flag_key TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    flag_type TEXT NOT NULL DEFAULT 'BOOLEAN' CHECK (flag_type IN ('BOOLEAN', 'MULTIVARIATE', 'JSON')),
    default_value JSONB NOT NULL,
    rollout_ring TEXT NOT NULL DEFAULT 'CANARY' CHECK (rollout_ring IN ('CANARY', 'EARLY_ADOPTER', 'GENERAL_AVAILABILITY', 'BETA')),
    targeting_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 22. Feature Rollout Plans
CREATE TABLE IF NOT EXISTS public.fleet_feature_rollout_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flag_key TEXT NOT NULL REFERENCES public.fleet_feature_flags(flag_key) ON DELETE CASCADE,
    target_stage TEXT NOT NULL,
    target_percentage INT NOT NULL CHECK (target_percentage BETWEEN 0 AND 100),
    property_whitelist JSONB NOT NULL DEFAULT '[]'::jsonb,
    property_blacklist JSONB NOT NULL DEFAULT '[]'::jsonb,
    min_health_score NUMERIC(5, 2) NOT NULL DEFAULT 85.00,
    rollback_threshold_errors NUMERIC(5, 2) NOT NULL DEFAULT 1.00,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('PENDING', 'ACTIVE', 'PAUSED', 'ROLLED_BACK', 'COMPLETED')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 23. FinOps Cost Attributions
CREATE TABLE IF NOT EXISTS public.fleet_finops_cost_attributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID NOT NULL,
    billing_period TEXT NOT NULL,
    compute_cost NUMERIC(10, 2) NOT NULL,
    db_storage_cost NUMERIC(10, 2) NOT NULL,
    queue_bandwidth_cost NUMERIC(10, 2) NOT NULL,
    ai_tokens_cost NUMERIC(10, 2) NOT NULL,
    total_attributed_cost NUMERIC(10, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 24. Capacity Forecasts
CREATE TABLE IF NOT EXISTS public.fleet_capacity_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    forecast_horizon_days INT NOT NULL,
    projected_p95_rps NUMERIC(10, 2) NOT NULL,
    projected_db_iops INT NOT NULL,
    projected_storage_gb NUMERIC(10, 2) NOT NULL,
    recommended_nodes INT NOT NULL,
    estimated_cost_delta NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 25. Customer Data Export Requests
CREATE TABLE IF NOT EXISTS public.fleet_data_export_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    requested_by UUID NOT NULL,
    export_type TEXT NOT NULL CHECK (export_type IN ('FULL_ARCHIVE', 'GDPR_COMPLIANCE', 'FINANCIAL_AUDIT')),
    encryption_algorithm TEXT NOT NULL DEFAULT 'AES-256-GCM',
    output_checksum TEXT,
    archive_url TEXT,
    status TEXT NOT NULL CHECK (status IN ('QUEUED', 'PACKAGING', 'ENCRYPTED', 'AVAILABLE', 'DOWNLOADED', 'PURGED')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 26. Customer Offboarding Plans
CREATE TABLE IF NOT EXISTS public.fleet_offboarding_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL UNIQUE,
    effective_termination_date TIMESTAMPTZ NOT NULL,
    reason TEXT NOT NULL,
    integrations_revoked BOOLEAN NOT NULL DEFAULT false,
    auth_credentials_purged BOOLEAN NOT NULL DEFAULT false,
    tenant_frozen BOOLEAN NOT NULL DEFAULT false,
    data_retention_days INT NOT NULL DEFAULT 90,
    status TEXT NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'PROCESSING', 'COMPLETED', 'ARCHIVED')),
    completed_at TIMESTAMPTZ
);

-- Indexes for Fleet Operations Performance
CREATE INDEX IF NOT EXISTS idx_fleet_tenant_lifecycles_state ON public.fleet_tenant_lifecycles(state);
CREATE INDEX IF NOT EXISTS idx_fleet_onboarding_projects_org ON public.fleet_property_onboarding_projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_fleet_health_snapshots_property ON public.fleet_health_snapshots(property_id, captured_at DESC);
CREATE INDEX IF NOT EXISTS idx_fleet_support_cases_status ON public.fleet_support_cases(status, priority);
CREATE INDEX IF NOT EXISTS idx_fleet_support_access_grants_active ON public.fleet_support_access_grants(support_engineer_id, valid_until) WHERE is_revoked = false;
