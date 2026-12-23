-- ==============================================================================
-- AI HOTEL OS — PHASE 13 V2: GLOBAL WORKFORCE INTELLIGENCE CLOUD
-- Enterprise Human Capital Schema, Bi-temporal Audit, Constraint Scheduling & Safety
-- Migration: 20261118350000_phase13_v2_workforce_intelligence.sql
-- ==============================================================================

-- 1. LEGAL EMPLOYERS
CREATE TABLE IF NOT EXISTS legal_employers (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    legal_name TEXT NOT NULL,
    registration_number TEXT,
    tax_identifier TEXT,
    country_code TEXT NOT NULL DEFAULT 'IN',
    state_province TEXT,
    default_currency TEXT NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. EMPLOYEE RELATIONSHIP VERSIONS (Bi-temporal History)
CREATE TABLE IF NOT EXISTS employee_relationship_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employment_relationship_id TEXT NOT NULL,
    person_id TEXT NOT NULL,
    legal_employer_id TEXT NOT NULL,
    contract_type TEXT NOT NULL,
    pay_basis TEXT NOT NULL,
    base_rate_minor_units BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    valid_from TIMESTAMPTZ NOT NULL,
    valid_to TIMESTAMPTZ,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    authorizing_user_id TEXT NOT NULL,
    change_reason TEXT
);

-- 3. EMPLOYEE ACCOMMODATIONS (Operational Restrictions - Medical Isolation)
CREATE TABLE IF NOT EXISTS employee_accommodations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    person_id TEXT NOT NULL,
    restriction_code TEXT NOT NULL,
    description TEXT NOT NULL,
    effective_start TIMESTAMPTZ NOT NULL,
    effective_end TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. WORKFORCE POLICY VERSIONS
CREATE TABLE IF NOT EXISTS workforce_policy_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    policy_code TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    version_number INT NOT NULL,
    max_weekly_hours NUMERIC(5,2) NOT NULL DEFAULT 48.00,
    min_rest_hours_between_shifts NUMERIC(4,2) NOT NULL DEFAULT 12.00,
    max_consecutive_days INT NOT NULL DEFAULT 6,
    overtime_multiplier NUMERIC(4,2) NOT NULL DEFAULT 2.00,
    rules_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    effective_from TIMESTAMPTZ NOT NULL,
    effective_to TIMESTAMPTZ,
    approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. WORKFORCE POLICY EVALUATIONS (Deterministic Audit Log)
CREATE TABLE IF NOT EXISTS workforce_policy_evaluations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    shift_id TEXT,
    policy_version_id TEXT,
    decision TEXT NOT NULL, -- ALLOWED, ALLOWED_WITH_REVIEW, BLOCKED
    checks_json JSONB NOT NULL,
    violations_json JSONB NOT NULL DEFAULT '[]'::JSONB,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. STAFFING TWIN SNAPSHOTS & SHORTAGES
CREATE TABLE IF NOT EXISTS staffing_twin_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    department TEXT NOT NULL,
    horizon TEXT NOT NULL, -- NEXT_4_HOURS, NEXT_SHIFT, NEXT_DAY, NEXT_7_DAYS
    scheduled_count INT NOT NULL DEFAULT 0,
    verified_present_count INT NOT NULL DEFAULT 0,
    forecast_demand_count INT NOT NULL DEFAULT 0,
    shortage_count INT NOT NULL DEFAULT 0,
    coverage_risk_level TEXT NOT NULL DEFAULT 'LOW', -- LOW, MEDIUM, HIGH, CRITICAL
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ROSTER OPTIMIZATION CANDIDATES (Plan A, Plan B, Plan C)
CREATE TABLE IF NOT EXISTS roster_optimization_candidates (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    optimization_run_id TEXT NOT NULL,
    plan_tier TEXT NOT NULL, -- PLAN_A_COVERAGE, PLAN_B_COST, PLAN_C_CONTINUITY
    feasibility_status TEXT NOT NULL, -- FEASIBLE, INFEASIBLE, TIME_LIMIT
    coverage_percentage NUMERIC(5,2) NOT NULL,
    estimated_cost_minor_units BIGINT NOT NULL,
    estimated_overtime_hours NUMERIC(6,2) NOT NULL,
    preference_satisfaction_percentage NUMERIC(5,2) NOT NULL,
    fairness_score NUMERIC(5,2) NOT NULL,
    schedule_data_json JSONB NOT NULL,
    tradeoff_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. SHIFT MARKETPLACE REQUESTS
CREATE TABLE IF NOT EXISTS shift_marketplace_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    request_type TEXT NOT NULL, -- OPEN_SHIFT_CLAIM, PEER_SWAP
    original_shift_id TEXT NOT NULL,
    target_shift_id TEXT,
    initiating_employee_id TEXT NOT NULL,
    counterparty_employee_id TEXT,
    status TEXT NOT NULL, -- DRAFT, OPEN, PENDING_EMPLOYEE_ACCEPTANCE, POLICY_VALIDATING, PENDING_MANAGER_APPROVAL, APPROVED, PUBLISHED, REJECTED, WITHDRAWN, EXPIRED
    policy_evaluation_id TEXT,
    manager_decision_by TEXT,
    manager_decision_at TIMESTAMPTZ,
    manager_decision_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. SHIFT CHANGE ACKNOWLEDGMENTS
CREATE TABLE IF NOT EXISTS shift_change_acknowledgments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    roster_id TEXT NOT NULL,
    shift_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    previous_start TIMESTAMPTZ,
    new_start TIMESTAMPTZ NOT NULL,
    notice_hours_given NUMERIC(6,2) NOT NULL,
    acknowledged_at TIMESTAMPTZ,
    notification_delivery_status TEXT NOT NULL DEFAULT 'DELIVERED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CROSS-PROPERTY RELIEF REQUESTS & COST ALLOCATIONS
CREATE TABLE IF NOT EXISTS cross_property_relief_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    requesting_property_id TEXT NOT NULL,
    lending_property_id TEXT NOT NULL,
    legal_employer_id TEXT NOT NULL,
    department TEXT NOT NULL,
    role_required TEXT NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    worker_count INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL', -- PENDING_APPROVAL, APPROVED, REJECTED, FULFILLED, CANCELLED
    lending_manager_approved_by TEXT,
    receiving_manager_approved_by TEXT,
    hr_director_approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cross_property_cost_allocations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    relief_request_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    source_property_id TEXT NOT NULL,
    target_property_id TEXT NOT NULL,
    allocated_amount_minor_units BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    gl_journal_entry_id TEXT,
    allocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. TIMESHEET DISPUTES & EVIDENCE
CREATE TABLE IF NOT EXISTS timesheet_disputes (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    timesheet_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    disputed_field TEXT NOT NULL, -- CLOCKED_START, CLOCKED_END, BREAK_DURATION
    attested_value TEXT NOT NULL,
    evidence_notes TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, ESCALATED
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. PAYROLL RECONCILIATIONS & RETRO ADJUSTMENTS
CREATE TABLE IF NOT EXISTS payroll_input_reconciliations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    batch_id TEXT NOT NULL,
    status TEXT NOT NULL, -- PREPARING, VALIDATING, EXCEPTION_REVIEW, HR_APPROVAL, PAYROLL_APPROVAL, EXPORT_PENDING, EXPORTED, PROVIDER_ACCEPTED, PROVIDER_REJECTED, RECONCILED, CLOSED
    line_count INT NOT NULL,
    total_gross_minor_units BIGINT NOT NULL,
    mismatch_count INT NOT NULL DEFAULT 0,
    mismatches_json JSONB NOT NULL DEFAULT '[]'::JSONB,
    export_idempotency_key TEXT,
    provider_reference TEXT,
    provider_response_code TEXT,
    reconciled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payroll_retro_adjustments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    source_period_start DATE NOT NULL,
    source_period_end DATE NOT NULL,
    target_batch_id TEXT NOT NULL,
    adjustment_type TEXT NOT NULL, -- UNDERPAYMENT_CORRECTION, MISSED_OVERTIME, RETROACTIVE_WAGE_INCREASE
    amount_minor_units BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    approved_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. TIP POOLS & SERVICE CHARGES
CREATE TABLE IF NOT EXISTS tip_pool_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    pool_name TEXT NOT NULL,
    collection_source TEXT NOT NULL, -- RESTAURANT_POS, ROOM_SERVICE, BANQUET_SERVICE_CHARGE
    allocation_method TEXT NOT NULL, -- HOURS_WORKED, POINT_SYSTEM, EQUAL_SPLIT
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tip_allocation_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    tip_pool_id TEXT NOT NULL,
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    total_collected_minor_units BIGINT NOT NULL,
    total_distributed_minor_units BIGINT NOT NULL,
    rounding_residual_minor_units BIGINT NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    status TEXT NOT NULL DEFAULT 'CALCULATED', -- CALCULATED, APPROVED, POSTED_TO_PAYROLL
    approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tip_allocation_lines (
    id TEXT PRIMARY KEY,
    allocation_run_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    eligible_hours NUMERIC(6,2),
    weight_points NUMERIC(4,2),
    allocated_amount_minor_units BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. CONFIDENTIAL HR CASES (POSH, Whistleblower, Protected Grievances)
CREATE TABLE IF NOT EXISTS confidential_hr_cases (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    case_number TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL, -- POSH_HARASSMENT, WHISTLEBLOWER, RETALIATION, WAGE_DISPUTE
    complainant_person_id TEXT NOT NULL,
    accused_person_id TEXT,
    case_status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, INVESTIGATING, COMMITTEE_REVIEW, RESOLVED, DISMISSED
    is_confidential BOOLEAN NOT NULL DEFAULT TRUE,
    summary_encrypted TEXT NOT NULL,
    assigned_investigator_id TEXT NOT NULL,
    resolution_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS confidential_hr_case_access_grants (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    granted_person_id TEXT NOT NULL,
    access_level TEXT NOT NULL, -- INVESTIGATOR, COMMITTEE_MEMBER, LEGAL_COUNSEL
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by TEXT NOT NULL
);

-- 15. AI WORKFORCE RECOMMENDATIONS & DECISION AUDIT
CREATE TABLE IF NOT EXISTS workforce_ai_recommendations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    agent_name TEXT NOT NULL, -- DemandForecastAnalyst, RosterOptimizationAdvisor, etc.
    recommendation_type TEXT NOT NULL, -- STAFFING_SURGE, RELIEF_STAFF_SUGGESTION, FAIRNESS_REBALANCE
    payload_json JSONB NOT NULL,
    confidence_score NUMERIC(4,3) NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW', -- PENDING_HUMAN_REVIEW, ACCEPTED, REJECTED, CONTESTED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workforce_ai_human_decisions (
    id TEXT PRIMARY KEY,
    recommendation_id TEXT NOT NULL,
    reviewer_user_id TEXT NOT NULL,
    decision TEXT NOT NULL, -- ACCEPT, REJECT, MODIFY
    rationale TEXT NOT NULL,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_ai_review_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    recommendation_id TEXT,
    challenged_aspect TEXT NOT NULL,
    employee_rationale TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, IN_REVIEW, UPHELD, OVERTURNED
    hr_reviewer_id TEXT,
    hr_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_emp_rel_versions_rel ON employee_relationship_versions(employment_relationship_id, valid_from);
CREATE INDEX IF NOT EXISTS idx_staffing_twin_prop_dept ON staffing_twin_snapshots(property_id, department, captured_at);
CREATE INDEX IF NOT EXISTS idx_shift_market_status ON shift_marketplace_requests(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_confidential_cases_accused ON confidential_hr_cases(accused_person_id);
CREATE INDEX IF NOT EXISTS idx_payroll_reconcile_batch ON payroll_input_reconciliations(batch_id, status);
