-- ============================================================================
-- AI HOTEL OS — PHASE 14 V2 ULTIMATE
-- Enterprise Intelligence Fabric, Autonomous Analytics Governance & Global Executive Command Cloud
-- Migration: 20261118370000_phase14_v2_enterprise_intelligence_fabric.sql
-- ============================================================================

-- 1. Canonical Source Definitions & Ownership 2.0
CREATE TABLE IF NOT EXISTS public.canonical_source_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    domain_code TEXT NOT NULL, -- e.g. PROPERTY, RESERVATION, FINANCIAL_GL, etc.
    domain_name TEXT NOT NULL,
    authoritative_service TEXT NOT NULL,
    data_owner TEXT NOT NULL,
    business_owner TEXT NOT NULL,
    schema_version INTEGER NOT NULL DEFAULT 1,
    update_frequency_seconds INTEGER NOT NULL DEFAULT 300,
    classification TEXT NOT NULL DEFAULT 'INTERNAL',
    retention_days INTEGER NOT NULL DEFAULT 2555,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Master Data & Multi-Entity Identity Mappings
CREATE TABLE IF NOT EXISTS public.master_data_mappings (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    entity_type TEXT NOT NULL, -- ORGANIZATION, BRAND, LEGAL_ENTITY, PROPERTY, BUILDING, DEPARTMENT, COST_CENTER, CHANNEL, RATE_PLAN, ROOM_TYPE
    canonical_id TEXT NOT NULL,
    source_system TEXT NOT NULL,
    source_entity_id TEXT NOT NULL,
    effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    effective_to TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, PENDING_REVIEW, CONFLICT_DETECTED, ARCHIVED
    conflict_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Data Contracts as Code & Versioning
CREATE TABLE IF NOT EXISTS public.data_product_contracts (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    contract_code TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, VALIDATING, OWNER_REVIEW, APPROVED, ACTIVE, DEPRECATED, RETIRED
    owner_team TEXT NOT NULL,
    source_system TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    schema_definition JSONB NOT NULL DEFAULT '{}'::jsonb,
    primary_keys TEXT[] NOT NULL DEFAULT '{}',
    freshness_sla_seconds INTEGER NOT NULL DEFAULT 300,
    data_classification TEXT NOT NULL DEFAULT 'INTERNAL',
    residency_regions TEXT[] NOT NULL DEFAULT '{"GLOBAL"}',
    permitted_consumers TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

-- 4. Contract Test Laboratory Runs
CREATE TABLE IF NOT EXISTS public.data_contract_test_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    contract_id TEXT NOT NULL REFERENCES public.data_product_contracts(id) ON DELETE CASCADE,
    test_suite_name TEXT NOT NULL,
    test_result TEXT NOT NULL, -- PASS, WARNING, FAIL, BLOCKED
    passed_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    findings JSONB NOT NULL DEFAULT '[]'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Analytics Backfill & Historical Replay
CREATE TABLE IF NOT EXISTS public.analytics_backfill_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    property_id TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    contract_version INTEGER NOT NULL DEFAULT 1,
    transformation_version INTEGER NOT NULL DEFAULT 1,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, IN_PROGRESS, COMPLETED, FAILED
    records_reprocessed INTEGER NOT NULL DEFAULT 0,
    requested_by TEXT NOT NULL,
    approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 6. Temporal Intelligence & Analytical Snapshots 2.0
CREATE TABLE IF NOT EXISTS public.temporal_data_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    property_business_date DATE NOT NULL,
    financial_accounting_date DATE NOT NULL,
    as_of_cutoff TIMESTAMPTZ NOT NULL,
    event_occurred_at TIMESTAMPTZ,
    source_effective_at TIMESTAMPTZ,
    rooms_available INTEGER NOT NULL DEFAULT 0,
    rooms_sold INTEGER NOT NULL DEFAULT 0,
    rooms_out_of_order INTEGER NOT NULL DEFAULT 0,
    room_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    total_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    gop_minor_units BIGINT NOT NULL DEFAULT 0,
    labor_cost_minor_units BIGINT NOT NULL DEFAULT 0,
    energy_kwh NUMERIC(10, 2) NOT NULL DEFAULT 0,
    trust_status TEXT NOT NULL DEFAULT 'UNKNOWN', -- VERIFIED, PROVISIONAL, DEGRADED, STALE, BLOCKED, UNKNOWN
    quality_reasons TEXT[] NOT NULL DEFAULT '{}',
    lineage_checksum TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Semantic KPI Definitions & Change Impact 2.0
CREATE TABLE IF NOT EXISTS public.semantic_metric_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    metric_code TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    formula TEXT NOT NULL,
    unit TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, ACTIVE, SUPERSEDED, RETIRED
    business_owner TEXT NOT NULL,
    approved_by TEXT,
    impact_dashboards TEXT[] NOT NULL DEFAULT '{}',
    impact_reports TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

-- 8. Data Trust Firewall Evaluations
CREATE TABLE IF NOT EXISTS public.data_trust_evaluations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    pipeline_stage TEXT NOT NULL, -- CAPTURE, VALIDATE, RECONCILE, CLASSIFY, CALCULATE, ASSESS, PUBLISH
    trust_outcome TEXT NOT NULL, -- VERIFIED, PROVISIONAL, DEGRADED, STALE, BLOCKED, UNKNOWN
    fail_closed BOOLEAN NOT NULL DEFAULT true,
    findings_count INTEGER NOT NULL DEFAULT 0,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Cross-System Reconciliation Ledgers 2.0
CREATE TABLE IF NOT EXISTS public.reconciliation_ledgers_v2 (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    reconciliation_pair TEXT NOT NULL, -- PMS_ANALYTICS, OTA_PMS, POS_FINANCE, GUEST_DEPOSITS_GL, CORPORATE_AR_GL, PROCUREMENT_AP, PAYROLL_GL, BANK_SETTLEMENT, ROOM_STATUS_TWIN, ENERGY_METER
    source_system TEXT NOT NULL,
    target_system TEXT NOT NULL,
    source_amount_minor_units BIGINT NOT NULL DEFAULT 0,
    target_amount_minor_units BIGINT NOT NULL DEFAULT 0,
    variance_minor_units BIGINT NOT NULL DEFAULT 0,
    variance_percent NUMERIC(8, 4) NOT NULL DEFAULT 0,
    threshold_percent NUMERIC(8, 4) NOT NULL DEFAULT 0.01,
    is_balanced BOOLEAN NOT NULL DEFAULT true,
    status TEXT NOT NULL DEFAULT 'BALANCED', -- BALANCED, DISCREPANCY_FLAGGED, INVESTIGATION_REQUIRED, ACCEPTED_VARIANCE
    investigation_notes TEXT,
    assigned_owner TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Executive AI Tool Gateway Audits
CREATE TABLE IF NOT EXISTS public.executive_ai_tool_audits (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    tool_name TEXT NOT NULL, -- getApprovedMetric, compareApprovedMetrics, etc.
    arguments JSONB NOT NULL DEFAULT '{}'::jsonb,
    grounding_classification TEXT NOT NULL, -- VERIFIED_FACT, DERIVED_CALCULATION, FORECAST, SIMULATION, HYPOTHESIS, INSUFFICIENT_EVIDENCE
    evidence_datasets TEXT[] NOT NULL DEFAULT '{}',
    is_authorized BOOLEAN NOT NULL DEFAULT true,
    response_tokens INTEGER NOT NULL DEFAULT 0,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Executive Decision Memory & 11-State Cases
CREATE TABLE IF NOT EXISTS public.executive_decision_cases (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    current_state TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, EVIDENCE_GATHERING, SIMULATION_READY, PENDING_REVIEW, PENDING_APPROVAL, APPROVED, REJECTED, EXPIRED, IMPLEMENTATION_TRACKING, OUTCOME_EVALUATION, CLOSED
    proposer_id TEXT NOT NULL,
    target_kpi_code TEXT NOT NULL,
    baseline_value NUMERIC(14, 4) NOT NULL,
    target_delta NUMERIC(14, 4) NOT NULL,
    observed_actual_value NUMERIC(14, 4),
    outcome_status TEXT DEFAULT 'PENDING', -- TARGET_MET, TARGET_MISSED, PENDING
    immutable_snapshot_sha256 TEXT,
    canonical_dispatch_ref TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. GRC Continuous Control Evidence Vault 2.0
CREATE TABLE IF NOT EXISTS public.grc_control_evidence_v2 (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    control_code TEXT NOT NULL,
    framework TEXT NOT NULL, -- NIST_CSF_2_0, NIST_AI_RMF_1_0, ISO_27001, SOX
    status TEXT NOT NULL DEFAULT 'NOT_EVALUATED', -- NOT_EVALUATED, PASS, FAIL, PARTIAL, EXPIRED_EVIDENCE, NOT_APPLICABLE
    evidence_url TEXT NOT NULL,
    sha256_checksum TEXT NOT NULL,
    valid_until TIMESTAMPTZ NOT NULL,
    verified_by TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. AI Model Governance & Evaluation Lab 2.0
CREATE TABLE IF NOT EXISTS public.ai_model_registry_v2 (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    model_code TEXT NOT NULL,
    version TEXT NOT NULL,
    risk_tier TEXT NOT NULL, -- CRITICAL, HIGH, MEDIUM, LOW
    lifecycle_state TEXT NOT NULL DEFAULT 'EXPERIMENTAL', -- EXPERIMENTAL, VALIDATED, SHADOW, PILOT, APPROVED, DEPLOYED, PAUSED, RETIRED
    owner_team TEXT NOT NULL,
    drift_score NUMERIC(5, 4) NOT NULL DEFAULT 0,
    fairness_score NUMERIC(5, 4) NOT NULL DEFAULT 1.0,
    hallucination_rate NUMERIC(5, 4) NOT NULL DEFAULT 0,
    is_emergency_suspended BOOLEAN NOT NULL DEFAULT false,
    suspension_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Report Factory 2.0 & Immutable Publications
CREATE TABLE IF NOT EXISTS public.executive_report_publications (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    report_template_code TEXT NOT NULL,
    title TEXT NOT NULL,
    reporting_period TEXT NOT NULL,
    publication_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, DATA_VALIDATION, REVIEW_PENDING, APPROVED, PUBLISHED, SUPERSEDED, REVOKED
    author_id TEXT NOT NULL,
    approved_by TEXT,
    published_at TIMESTAMPTZ,
    sha256_seal TEXT,
    supersedes_report_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-throughput temporal and tenant lookups
CREATE INDEX IF NOT EXISTS idx_temporal_snapshots_tenant_prop_date 
    ON public.temporal_data_snapshots (tenant_id, property_id, property_business_date);

CREATE INDEX IF NOT EXISTS idx_master_data_mappings_tenant_canonical 
    ON public.master_data_mappings (tenant_id, canonical_id);

CREATE INDEX IF NOT EXISTS idx_reconciliation_ledgers_tenant_pair 
    ON public.reconciliation_ledgers_v2 (tenant_id, reconciliation_pair);

CREATE INDEX IF NOT EXISTS idx_ai_model_registry_tenant_risk 
    ON public.ai_model_registry_v2 (tenant_id, risk_tier);

-- Enable RLS
ALTER TABLE public.canonical_source_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_data_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_product_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_contract_test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_backfill_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temporal_data_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semantic_metric_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_trust_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reconciliation_ledgers_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.executive_ai_tool_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.executive_decision_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grc_control_evidence_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_model_registry_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.executive_report_publications ENABLE ROW LEVEL SECURITY;
