-- ==============================================================================
-- AI HOTEL OS — PHASE 9 V2: ENTERPRISE COGNITIVE HOTEL INTELLIGENCE
-- Migration: 20261118270000_phase9_v2_cognitive_enterprise.sql
-- ==============================================================================

-- 1. Digital Twin 2.0 Definitions & Reconciliation Findings
CREATE TABLE IF NOT EXISTS public.twin_v2_definitions (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    total_physical_rooms INTEGER NOT NULL DEFAULT 80,
    floors_count INTEGER NOT NULL DEFAULT 4,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.twin_v2_reconciliation_findings (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    discrepancy_type TEXT NOT NULL,
    canonical_value TEXT NOT NULL,
    projected_value TEXT NOT NULL,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- 2. Simulation Lab V2 Scenario Branches
CREATE TABLE IF NOT EXISTS public.simulation_v2_branches (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    branch_name TEXT NOT NULL, -- e.g. 'BRANCH_A_CLEANER_DEFICIT'
    scenario_type TEXT NOT NULL,
    input_parameters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    baseline_snapshot_id TEXT NOT NULL,
    projected_metrics_json JSONB NOT NULL,
    assumptions_log_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_reproducible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Constraint Optimization Jobs & Feasibility
CREATE TABLE IF NOT EXISTS public.optimization_v2_jobs (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    optimization_domain TEXT NOT NULL, -- 'HOUSEKEEPING', 'FRONTDESK', 'KITCHEN', 'MAINTENANCE'
    solver_status TEXT NOT NULL CHECK (solver_status IN ('OPTIMAL', 'FEASIBLE', 'INFEASIBLE', 'TIME_LIMIT', 'ERROR')),
    hard_constraints_satisfied BOOLEAN NOT NULL DEFAULT TRUE,
    assignments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    infeasible_reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    fairness_score NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
    solved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Operational Risk Radar Signals
CREATE TABLE IF NOT EXISTS public.operational_risk_radar_signals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    risk_category TEXT NOT NULL CHECK (risk_category IN (
        'HOUSEKEEPING_SLA_BREACH',
        'MAINTENANCE_RECURRING_FAILURE',
        'FRONTDESK_ARRIVAL_CONGESTION',
        'KITCHEN_ORDER_DELAY',
        'BOOKING_ANOMALY',
        'SAFETY_BLOCK_VIOLATION'
    )),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    title TEXT NOT NULL,
    evidence_ids TEXT[] NOT NULL DEFAULT '{}',
    suggested_mitigation TEXT,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Operational Decision Memory
CREATE TABLE IF NOT EXISTS public.operational_decision_memory (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    decision_type TEXT NOT NULL,
    problem_statement TEXT NOT NULL,
    evidence_snapshot_json JSONB NOT NULL,
    agent_name TEXT NOT NULL,
    alternatives_considered_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    chosen_action_json JSONB NOT NULL,
    approved_by_user_id TEXT,
    actual_outcome_json JSONB,
    evaluation_score NUMERIC(4, 2),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Autonomy Control Plane V2 Policies
CREATE TABLE IF NOT EXISTS public.ai_autonomy_v2_policies (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    autonomy_mode TEXT NOT NULL DEFAULT 'APPROVAL_REQUIRED' CHECK (autonomy_mode IN (
        'OBSERVE_ONLY',
        'RECOMMEND_ONLY',
        'DRAFT_ONLY',
        'APPROVAL_REQUIRED',
        'LIMITED_POLICY_EXECUTION',
        'DISABLED'
    )),
    emergency_stop_scopes JSONB NOT NULL DEFAULT '{"global": false, "property": false, "agents": []}'::jsonb,
    daily_budget INTEGER NOT NULL DEFAULT 100,
    executions_today INTEGER NOT NULL DEFAULT 0,
    two_person_rule_enforced BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Formal Action Proposals V2 & Executions
CREATE TABLE IF NOT EXISTS public.action_v2_proposals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    initiator_agent TEXT NOT NULL,
    initiator_user_id TEXT,
    action_type TEXT NOT NULL,
    target_entity_type TEXT NOT NULL,
    target_entity_id TEXT NOT NULL,
    desired_change_json JSONB NOT NULL,
    evidence_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    risk_tier TEXT NOT NULL CHECK (risk_tier IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN (
        'DRAFT',
        'VALIDATING',
        'PENDING_APPROVAL',
        'APPROVED',
        'REJECTED',
        'WITHDRAWN',
        'EXPIRED',
        'SUPERSEDED',
        'APPLIED',
        'FAILED'
    )),
    resource_version TEXT NOT NULL DEFAULT 'v1.0',
    reviewer_user_id TEXT,
    decision_notes TEXT,
    reviewed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.action_v2_executions (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES public.action_v2_proposals(id) ON DELETE CASCADE,
    executed_by TEXT NOT NULL,
    canonical_service_invoked TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    execution_status TEXT NOT NULL CHECK (execution_status IN ('NOT_STARTED', 'QUEUED', 'EXECUTING', 'APPLIED', 'FAILED', 'UNKNOWN', 'RECONCILIATION_REQUIRED')),
    result_payload_json JSONB,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.twin_v2_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twin_v2_reconciliation_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_v2_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.optimization_v2_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_risk_radar_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_decision_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_autonomy_v2_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_v2_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_v2_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for twin v2 definitions" ON public.twin_v2_definitions
    USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Tenant isolation for simulation v2 branches" ON public.simulation_v2_branches
    USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Tenant isolation for action v2 proposals" ON public.action_v2_proposals
    USING (tenant_id = auth.jwt() ->> 'tenant_id');
