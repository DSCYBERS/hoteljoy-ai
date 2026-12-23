-- ============================================================================
-- AI HOTEL OS — PHASE 22 SCHEMA MIGRATION
-- Global Hotel Development Execution, Construction Intelligence & Pre-Opening OS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.development_projects (
    project_id VARCHAR(64) PRIMARY KEY,
    deal_id VARCHAR(64) NOT NULL,
    legal_entity_id VARCHAR(64) NOT NULL,
    project_name VARCHAR(255) NOT NULL,
    project_code VARCHAR(64) UNIQUE NOT NULL,
    project_type VARCHAR(64) NOT NULL, -- NEW_BUILD_HOTEL, MAJOR_RENOVATION, CONVERSION
    room_count INTEGER NOT NULL CHECK (room_count > 0),
    current_stage VARCHAR(64) NOT NULL DEFAULT 'DRAFT',
    target_opening_date DATE NOT NULL,
    approved_budget_usd NUMERIC(15,2) NOT NULL CHECK (approved_budget_usd >= 0),
    contingency_budget_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    sponsor_name VARCHAR(255) NOT NULL,
    project_manager VARCHAR(255) NOT NULL,
    is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    blocker_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.development_work_packages (
    package_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    parent_id VARCHAR(64),
    wbs_code VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    deliverable TEXT NOT NULL,
    responsible_org VARCHAR(255) NOT NULL,
    budget_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    status VARCHAR(64) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.development_schedule_activities (
    activity_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    package_id VARCHAR(64) NOT NULL REFERENCES public.development_work_packages(package_id),
    activity_code VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    duration_days INTEGER NOT NULL CHECK (duration_days >= 0),
    early_start DATE,
    early_finish DATE,
    late_start DATE,
    late_finish DATE,
    total_float INTEGER NOT NULL DEFAULT 0,
    free_float INTEGER NOT NULL DEFAULT 0,
    is_critical BOOLEAN NOT NULL DEFAULT FALSE,
    actual_start DATE,
    actual_finish DATE,
    status VARCHAR(64) NOT NULL DEFAULT 'PLANNED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.development_schedule_dependencies (
    dependency_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    predecessor_id VARCHAR(64) NOT NULL REFERENCES public.development_schedule_activities(activity_id),
    successor_id VARCHAR(64) NOT NULL REFERENCES public.development_schedule_activities(activity_id),
    dependency_type VARCHAR(16) NOT NULL DEFAULT 'FS', -- FS, SS, FF, SF
    lag_days INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.construction_contracts (
    contract_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    contractor_name VARCHAR(255) NOT NULL,
    contract_code VARCHAR(64) NOT NULL,
    contract_form VARCHAR(64) NOT NULL, -- FIDIC_RED, FIDIC_SILVER, AIA_A101, JCT
    contract_value_usd NUMERIC(15,2) NOT NULL CHECK (contract_value_usd > 0),
    retention_pct NUMERIC(5,4) NOT NULL DEFAULT 0.0500,
    effective_date DATE NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_variations (
    variation_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    contract_id VARCHAR(64) NOT NULL REFERENCES public.construction_contracts(contract_id),
    variation_code VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    scope_delta TEXT NOT NULL,
    cost_delta_usd NUMERIC(15,2) NOT NULL,
    schedule_impact_days INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
    authorized_by VARCHAR(255),
    authorized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_payment_certificates (
    certificate_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    contract_id VARCHAR(64) NOT NULL REFERENCES public.construction_contracts(contract_id),
    certificate_number VARCHAR(64) NOT NULL,
    period_end_date DATE NOT NULL,
    application_amount_usd NUMERIC(15,2) NOT NULL,
    certified_amount_usd NUMERIC(15,2) NOT NULL,
    retention_deduction_usd NUMERIC(15,2) NOT NULL,
    net_certified_usd NUMERIC(15,2) NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'CERTIFIED',
    certified_by VARCHAR(255) NOT NULL,
    certified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.design_document_revisions (
    document_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    drawing_number VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    discipline VARCHAR(64) NOT NULL, -- ARCHITECTURAL, STRUCTURAL, MEP, INTERIOR
    revision VARCHAR(16) NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'ISSUED_FOR_CONSTRUCTION',
    file_hash_sha256 VARCHAR(64) NOT NULL,
    is_superseded BOOLEAN NOT NULL DEFAULT FALSE,
    superseded_by VARCHAR(64),
    published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_inspections (
    inspection_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    package_id VARCHAR(64) NOT NULL REFERENCES public.development_work_packages(package_id),
    inspection_type VARCHAR(64) NOT NULL,
    inspector_name VARCHAR(255) NOT NULL,
    inspector_role VARCHAR(64) NOT NULL,
    location VARCHAR(255) NOT NULL,
    result VARCHAR(32) NOT NULL, -- PASSED, FAILED, PASSED_WITH_CONDITIONS
    hold_point_released BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_ref VARCHAR(255),
    inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_defects_ncrs (
    defect_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    room_number VARCHAR(32),
    system_code VARCHAR(64),
    severity VARCHAR(32) NOT NULL, -- CRITICAL_LIFE_SAFETY, MAJOR_FUNCTIONAL, MINOR_COSMETIC
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN', -- OPEN, REMEDIATION_IN_PROGRESS, REINSPECTION_REQUIRED, VERIFIED_CLOSED
    photo_evidence_ref VARCHAR(255),
    contractor_name VARCHAR(255) NOT NULL,
    resolved_at TIMESTAMPTZ,
    verified_by VARCHAR(255),
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commissioning_tests (
    test_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    system_code VARCHAR(64) NOT NULL,
    test_name VARCHAR(255) NOT NULL,
    procedure_version VARCHAR(32) NOT NULL,
    measured_values JSONB NOT NULL DEFAULT '{}'::jsonb,
    acceptance_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
    result VARCHAR(32) NOT NULL, -- PASSED, FAILED, RETEST_REQUIRED
    witness_name VARCHAR(255) NOT NULL,
    witness_role VARCHAR(64) NOT NULL,
    is_ai_certified BOOLEAN NOT NULL DEFAULT FALSE, -- MUST BE FALSE (Humans witness only)
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.physical_room_readiness (
    readiness_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    room_number VARCHAR(32) NOT NULL,
    pms_room_id VARCHAR(64),
    floor_number INTEGER NOT NULL,
    physical_status VARCHAR(64) NOT NULL DEFAULT 'CONSTRUCTION_IN_PROGRESS',
    open_defect_count INTEGER NOT NULL DEFAULT 0,
    housekeeping_cleaned BOOLEAN NOT NULL DEFAULT FALSE,
    life_safety_cleared BOOLEAN NOT NULL DEFAULT FALSE,
    physically_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    released_to_pms BOOLEAN NOT NULL DEFAULT FALSE,
    accepted_by VARCHAR(255),
    accepted_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_project_room UNIQUE (project_id, room_number)
);

CREATE TABLE IF NOT EXISTS public.hotel_opening_plans (
    opening_plan_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    property_id VARCHAR(64) NOT NULL,
    environment VARCHAR(32) NOT NULL, -- SYNTHETIC_SANDBOX, AUTHORIZED_PRODUCTION
    requested_scope JSONB NOT NULL DEFAULT '{}'::jsonb,
    gate_evaluations JSONB NOT NULL DEFAULT '{}'::jsonb,
    decision VARCHAR(32) NOT NULL, -- GO, GO_WITH_RESTRICTIONS, NO_GO
    is_production_active BOOLEAN NOT NULL DEFAULT FALSE,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dev_project_stage ON public.development_projects(current_stage);
CREATE INDEX IF NOT EXISTS idx_dev_activities_crit ON public.development_schedule_activities(project_id, is_critical);
CREATE INDEX IF NOT EXISTS idx_dev_defects_status ON public.construction_defects_ncrs(project_id, status);
CREATE INDEX IF NOT EXISTS idx_dev_room_readiness ON public.physical_room_readiness(project_id, physical_status);
