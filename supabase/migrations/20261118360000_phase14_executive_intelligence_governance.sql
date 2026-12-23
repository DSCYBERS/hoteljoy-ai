-- ==============================================================================
-- AI HOTEL OS — PHASE 14: GLOBAL HOSPITALITY INTELLIGENCE CLOUD
-- Enterprise Data Fabric, Semantic Metrics, Lineage, GRC & Executive Decisions
-- Migration: 20261118360000_phase14_executive_intelligence_governance.sql
-- ==============================================================================

-- 1. SOURCE SYSTEM REGISTRATIONS & DATA PRODUCTS
CREATE TABLE IF NOT EXISTS source_system_registrations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    system_code TEXT NOT NULL, -- PMS, POS, GL, WORKFORCE, SMART_BUILDING, OTA_HUB
    system_name TEXT NOT NULL,
    owning_team TEXT NOT NULL,
    is_authoritative BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_product_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL UNIQUE,
    source_system_code TEXT NOT NULL,
    schema_version INT NOT NULL DEFAULT 1,
    classification TEXT NOT NULL DEFAULT 'INTERNAL', -- PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED, HIGHLY_RESTRICTED
    freshness_sla_seconds INT NOT NULL DEFAULT 300,
    retention_days INT NOT NULL DEFAULT 2555,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. INGESTION RUNS & ANALYTICAL SNAPSHOTS
CREATE TABLE IF NOT EXISTS data_ingestion_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    source_cursor TEXT,
    records_ingested INT NOT NULL DEFAULT 0,
    checksum TEXT,
    status TEXT NOT NULL, -- COMPLETED, DEGRADED, FAILED
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS analytical_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    business_date DATE NOT NULL,
    available_room_nights INT NOT NULL DEFAULT 0,
    sold_room_nights INT NOT NULL DEFAULT 0,
    net_room_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    fnb_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    gross_operating_profit_minor_units BIGINT NOT NULL DEFAULT 0,
    departmental_labor_cost_minor_units BIGINT NOT NULL DEFAULT 0,
    energy_kwh NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'INR',
    data_cutoff TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SEMANTIC KPI REGISTRY & VERSIONING
CREATE TABLE IF NOT EXISTS metric_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    metric_code TEXT NOT NULL, -- metric.occupancy_rate, metric.adr, metric.revpar, metric.goppar
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    version_number INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- DRAFT, IN_REVIEW, TESTED, APPROVED, ACTIVE, SUPERSEDED, RETIRED
    formula_expression TEXT NOT NULL,
    date_grain TEXT NOT NULL DEFAULT 'DAILY',
    currency TEXT NOT NULL DEFAULT 'INR',
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DATA QUALITY RULES & FINDINGS
CREATE TABLE IF NOT EXISTS data_quality_rules (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    rule_code TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    rule_category TEXT NOT NULL, -- SCHEMA, FRESHNESS, FINANCIAL_RECONCILIATION, UNIQUENESS
    severity TEXT NOT NULL DEFAULT 'HIGH', -- LOW, MEDIUM, HIGH, CRITICAL
    assertion_expression TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_quality_findings (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    rule_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    status TEXT NOT NULL, -- PASS, WARN, FAIL
    violation_message TEXT,
    affected_dashboards JSONB NOT NULL DEFAULT '[]'::JSONB,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. OPENLINEAGE NODES & EDGES
CREATE TABLE IF NOT EXISTS data_lineage_nodes (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    node_type TEXT NOT NULL, -- DATASET, JOB, TRANSFORMATION, METRIC, DASHBOARD, DECISION
    node_name TEXT NOT NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_lineage_edges (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    source_node_id TEXT NOT NULL,
    target_node_id TEXT NOT NULL,
    transformation_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. CROSS-SYSTEM RECONCILIATIONS
CREATE TABLE IF NOT EXISTS cross_system_reconciliations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    reconciliation_type TEXT NOT NULL, -- PMS_ROOMS_VS_REPORTING, POS_VS_GL_SALES, PAYROLL_VS_GL_LABOR
    source_system_value NUMERIC(14,2) NOT NULL,
    target_system_value NUMERIC(14,2) NOT NULL,
    delta_value NUMERIC(14,2) NOT NULL,
    status TEXT NOT NULL, -- RECONCILED, DISCREPANCY_FLAGGED, UNDER_INVESTIGATION
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. EXECUTIVE ANALYSIS RUNS (Grounded AI)
CREATE TABLE IF NOT EXISTS executive_analysis_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    query_text TEXT NOT NULL,
    analysis_type TEXT NOT NULL DEFAULT 'FACTOR_DECOMPOSITION',
    metrics_used JSONB NOT NULL DEFAULT '[]'::JSONB,
    factors_json JSONB NOT NULL DEFAULT '[]'::JSONB,
    summary_text TEXT NOT NULL,
    data_cutoff TIMESTAMPTZ NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. EXECUTIVE DECISION GOVERNANCE & INITIATIVES
CREATE TABLE IF NOT EXISTS executive_decisions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT,
    title TEXT NOT NULL,
    category TEXT NOT NULL, -- CAPITAL_INVESTMENT, STAFFING_EXPANSION, MARKETING_CAMPAIGN, RENOVATION
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, EVIDENCE_COLLECTION, SCENARIO_EVALUATION, PENDING_APPROVAL, APPROVED, REJECTED, IMPLEMENTED, CLOSED
    version_number INT NOT NULL DEFAULT 1,
    problem_statement TEXT NOT NULL,
    financial_impact_minor_units BIGINT NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS executive_decision_approvals (
    id TEXT PRIMARY KEY,
    decision_id TEXT NOT NULL,
    approver_user_id TEXT NOT NULL,
    approver_role TEXT NOT NULL, -- CEO, CFO, OWNER, REGIONAL_VP
    decision TEXT NOT NULL, -- APPROVE, REJECT
    reason TEXT,
    approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_initiatives (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    decision_id TEXT NOT NULL,
    title TEXT NOT NULL,
    responsible_owner TEXT NOT NULL,
    target_kpi_code TEXT NOT NULL,
    baseline_value NUMERIC(12,2) NOT NULL,
    target_value NUMERIC(12,2) NOT NULL,
    observed_actual_value NUMERIC(12,2),
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, ACHIEVED, MISSED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. GRC: RISKS, CONTROLS & CONTINUOUS MONITORING
CREATE TABLE IF NOT EXISTS governance_risks (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    risk_code TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL, -- CYBERSECURITY, FINANCIAL, OPERATIONAL, COMPLIANCE
    inherent_severity TEXT NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    residual_severity TEXT NOT NULL,
    owner_user_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS governance_controls (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    control_code TEXT NOT NULL, -- NIST_CSF_PR_AC_01, NIST_AI_RMF_GOVERN_01
    framework TEXT NOT NULL DEFAULT 'NIST_CSF_2_0',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    evaluation_method TEXT NOT NULL DEFAULT 'AUTOMATED', -- AUTOMATED, MANUAL_EVIDENCE
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS governance_control_evaluations (
    id TEXT PRIMARY KEY,
    control_id TEXT NOT NULL,
    status TEXT NOT NULL, -- PASS, FAIL, PARTIAL, EVIDENCE_EXPIRED, NOT_TESTED
    evidence_reference TEXT,
    evaluated_by TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AI MODEL GOVERNANCE & EXECUTIVE REPORTS
CREATE TABLE IF NOT EXISTS ai_model_governance_records (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    model_name TEXT NOT NULL,
    version_tag TEXT NOT NULL,
    primary_purpose TEXT NOT NULL,
    risk_tier TEXT NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, CRITICAL
    deployment_status TEXT NOT NULL DEFAULT 'APPROVED', -- SHADOW, PILOT, APPROVED, PAUSED, RETIRED
    emergency_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    last_evaluated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS executive_report_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    report_title TEXT NOT NULL,
    period_label TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, GENERATING, QUALITY_CHECK, APPROVED, PUBLISHED, SUPERSEDED
    report_payload_json JSONB NOT NULL,
    data_cutoff TIMESTAMPTZ NOT NULL,
    export_checksum TEXT NOT NULL,
    authorized_recipients JSONB NOT NULL DEFAULT '[]'::JSONB,
    published_by TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_dependencies (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    service_name TEXT NOT NULL,
    criticality TEXT NOT NULL, -- TIER_0_CRITICAL, TIER_1_IMPORTANT, TIER_2_STANDARD
    status TEXT NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, DEGRADED, OUTAGE
    recovery_plan_reference TEXT NOT NULL,
    last_tested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR EXECUTIVE QUERIES
CREATE INDEX IF NOT EXISTS idx_analytical_snap_prop_date ON analytical_snapshots(tenant_id, property_id, business_date);
CREATE INDEX IF NOT EXISTS idx_quality_finding_dataset ON data_quality_findings(tenant_id, dataset_id, evaluated_at);
CREATE INDEX IF NOT EXISTS idx_exec_decisions_status ON executive_decisions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_control_eval_control ON governance_control_evaluations(control_id, evaluated_at);
