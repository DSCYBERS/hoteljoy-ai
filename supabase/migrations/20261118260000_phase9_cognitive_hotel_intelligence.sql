-- ==============================================================================
-- AI HOTEL OS — PHASE 9: COGNITIVE HOTEL INTELLIGENCE & DIGITAL TWIN
-- Migration: 20261118260000_phase9_cognitive_hotel_intelligence.sql
-- ==============================================================================

-- 1. Twin State Snapshots (Derived operational representation)
CREATE TABLE IF NOT EXISTS public.twin_state_snapshots (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    business_date DATE NOT NULL,
    occupancy_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    total_rooms INTEGER NOT NULL DEFAULT 0,
    clean_rooms INTEGER NOT NULL DEFAULT 0,
    dirty_rooms INTEGER NOT NULL DEFAULT 0,
    inspected_rooms INTEGER NOT NULL DEFAULT 0,
    maintenance_blocked_rooms INTEGER NOT NULL DEFAULT 0,
    expected_arrivals INTEGER NOT NULL DEFAULT 0,
    expected_departures INTEGER NOT NULL DEFAULT 0,
    active_stays INTEGER NOT NULL DEFAULT 0,
    pending_guest_requests INTEGER NOT NULL DEFAULT 0,
    on_duty_staff INTEGER NOT NULL DEFAULT 0,
    freshness_status TEXT NOT NULL DEFAULT 'FRESH' CHECK (freshness_status IN ('FRESH', 'DELAYED', 'STALE', 'PARTIAL', 'UNAVAILABLE')),
    event_lag_seconds INTEGER NOT NULL DEFAULT 0,
    source_checkpoint_id TEXT,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_twin_snapshots_property_date ON public.twin_state_snapshots(property_id, business_date);

-- 2. Twin Projection Checkpoints (Event ingestion & lag tracking)
CREATE TABLE IF NOT EXISTS public.twin_projection_checkpoints (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    last_processed_event_id TEXT,
    last_event_timestamp TIMESTAMPTZ,
    lag_seconds INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'FRESH' CHECK (status IN ('FRESH', 'DELAYED', 'STALE', 'PARTIAL', 'UNAVAILABLE')),
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. What-If Simulation Scenarios & Runs
CREATE TABLE IF NOT EXISTS public.simulation_scenarios (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    scenario_type TEXT NOT NULL CHECK (scenario_type IN (
        'HIGH_OCCUPANCY',
        'DELAYED_CHECKOUT',
        'HOUSEKEEPING_STAFF_SHORTAGE',
        'MAINTENANCE_ROOM_OUTAGE',
        'RESTAURANT_DEMAND_SPIKE',
        'LATE_GROUP_ARRIVAL',
        'BOOKING_CANCELLATION_SPIKE',
        'RESOURCE_ALLOCATION_CHANGE'
    )),
    name TEXT NOT NULL,
    parameters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.simulation_runs (
    id TEXT PRIMARY KEY,
    scenario_id TEXT NOT NULL REFERENCES public.simulation_scenarios(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    baseline_date DATE NOT NULL,
    input_snapshot_json JSONB NOT NULL,
    results_json JSONB NOT NULL,
    assumptions_log_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_simulation_runs_property ON public.simulation_runs(property_id, executed_at DESC);

-- 4. Operational Workload Forecasts
CREATE TABLE IF NOT EXISTS public.operational_forecasts (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    target_date DATE NOT NULL,
    forecast_type TEXT NOT NULL CHECK (forecast_type IN (
        'HOUSEKEEPING_WORKLOAD',
        'ROOM_TURNAROUND_RISK',
        'MAINTENANCE_FAILURE_RISK',
        'FRONTDESK_ARRIVAL_SPIKE',
        'KITCHEN_ORDER_LOAD'
    )),
    predicted_values_json JSONB NOT NULL,
    confidence_interval_json JSONB NOT NULL,
    as_of_timestamp TIMESTAMPTZ NOT NULL,
    model_version TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_operational_forecasts_target ON public.operational_forecasts(property_id, target_date);

-- 5. AI Action Proposals & Human Approvals
CREATE TABLE IF NOT EXISTS public.action_proposals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    agent_name TEXT NOT NULL,
    action_type TEXT NOT NULL,
    target_entity_type TEXT NOT NULL,
    target_entity_id TEXT NOT NULL,
    proposed_payload_json JSONB NOT NULL,
    autonomy_tier INTEGER NOT NULL CHECK (autonomy_tier BETWEEN 0 AND 4),
    status TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN (
        'DRAFT',
        'PENDING_REVIEW',
        'APPROVED',
        'REJECTED',
        'EXPIRED',
        'CANCELLED',
        'EXECUTED'
    )),
    evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    current_resource_version TEXT NOT NULL DEFAULT 'v1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.action_approvals (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES public.action_proposals(id) ON DELETE CASCADE,
    reviewer_user_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('APPROVE', 'REJECT')),
    decision_notes TEXT,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.action_executions (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES public.action_proposals(id) ON DELETE CASCADE,
    executed_by TEXT NOT NULL,
    canonical_service_called TEXT NOT NULL,
    execution_status TEXT NOT NULL CHECK (execution_status IN ('SUCCESS', 'FAILED', 'REQUIRES_RECONCILIATION')),
    result_json JSONB,
    error_message TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Autonomy Policies & Emergency Stop
CREATE TABLE IF NOT EXISTS public.ai_autonomy_policies (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    rollout_mode TEXT NOT NULL DEFAULT 'APPROVAL_REQUIRED' CHECK (rollout_mode IN (
        'DISABLED',
        'READ_ONLY',
        'SIMULATION',
        'SHADOW',
        'APPROVAL_REQUIRED',
        'POLICY_AUTOMATED'
    )),
    emergency_stop_active BOOLEAN NOT NULL DEFAULT FALSE,
    emergency_stop_reason TEXT,
    daily_execution_budget INTEGER NOT NULL DEFAULT 50,
    executions_today INTEGER NOT NULL DEFAULT 0,
    last_reset_date DATE NOT NULL DEFAULT CURRENT_DATE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS Enforcement
ALTER TABLE public.twin_state_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operational_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_autonomy_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for twin snapshots" ON public.twin_state_snapshots
    USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Tenant isolation for simulation scenarios" ON public.simulation_scenarios
    USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Tenant isolation for action proposals" ON public.action_proposals
    USING (tenant_id = auth.jwt() ->> 'tenant_id');

CREATE POLICY "Tenant isolation for autonomy policies" ON public.ai_autonomy_policies
    USING (tenant_id = auth.jwt() ->> 'tenant_id');
