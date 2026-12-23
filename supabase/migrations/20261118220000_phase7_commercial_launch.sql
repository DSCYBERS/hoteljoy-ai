-- AI HOTEL OS — PHASE 7
-- Real Hotel Pilots, OTA Certification, Enterprise Launch & Commercial Operations Schema

-- 1. Hotel Implementation & Onboarding
CREATE TABLE IF NOT EXISTS hotel_implementation_projects (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'LEAD', -- LEAD, QUALIFIED, CONTRACT_REVIEW, SIGNED, TECHNICAL_ASSESSMENT, MIGRATION_PREPARATION, CONFIGURATION, TESTING, PARALLEL_OPERATIONS, CUTOVER_READY, GO_LIVE, STABILIZATION, ACCEPTED, ON_HOLD, CANCELLED
    hotel_name TEXT NOT NULL,
    room_count INTEGER NOT NULL DEFAULT 0,
    incumbent_pms TEXT,
    incumbent_channel_manager TEXT,
    assigned_implementation_lead TEXT,
    hotel_decision_maker TEXT,
    authorized_at TIMESTAMPTZ,
    target_go_live_date DATE,
    actual_go_live_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_implementation_milestones (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    milestone_order INTEGER NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    verified_by TEXT
);

-- 2. Data Migration Studio & Ingestion
CREATE TABLE IF NOT EXISTS migration_jobs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    source_system TEXT NOT NULL,
    schema_version TEXT NOT NULL DEFAULT '1.0',
    source_checksum_sha256 TEXT NOT NULL,
    import_mode TEXT NOT NULL DEFAULT 'FULL_REPLACE', -- FULL_REPLACE, DELTA_APPEND
    status TEXT NOT NULL DEFAULT 'UPLOADED', -- UPLOADED, PARSED, NORMALIZE, MAPPED, VALIDATED, RECONCILED, APPROVED, IMPORTED, VERIFIED, FAILED
    total_records INTEGER NOT NULL DEFAULT 0,
    validated_records INTEGER NOT NULL DEFAULT 0,
    rejected_records INTEGER NOT NULL DEFAULT 0,
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    imported_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS migration_mappings (
    id TEXT PRIMARY KEY,
    migration_job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    mapping_type TEXT NOT NULL, -- ROOM_TYPE, RATE_PLAN, GUEST, BOOKING_SOURCE
    legacy_identifier TEXT NOT NULL,
    canonical_identifier TEXT NOT NULL,
    legacy_label TEXT,
    canonical_label TEXT,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS migration_validation_issues (
    id TEXT PRIMARY KEY,
    migration_job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    record_index INTEGER NOT NULL,
    severity TEXT NOT NULL DEFAULT 'ERROR', -- WARNING, ERROR, CRITICAL_BLOCKER
    field_name TEXT NOT NULL,
    issue_code TEXT NOT NULL,
    message TEXT NOT NULL,
    legacy_raw_value TEXT,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS migration_reconciliations (
    id TEXT PRIMARY KEY,
    migration_job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    source_reservations_count INTEGER NOT NULL,
    target_reservations_count INTEGER NOT NULL,
    source_room_nights INTEGER NOT NULL,
    target_room_nights INTEGER NOT NULL,
    source_folio_balance_cents BIGINT NOT NULL,
    target_folio_balance_cents BIGINT NOT NULL,
    source_advance_deposits_cents BIGINT NOT NULL,
    target_advance_deposits_cents BIGINT NOT NULL,
    discrepancy_count INTEGER NOT NULL DEFAULT 0,
    is_balanced BOOLEAN NOT NULL DEFAULT FALSE,
    reconciled_by TEXT,
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS legacy_identifier_maps (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL, -- RESERVATION, GUEST, FOLIO, ROOM
    legacy_id TEXT NOT NULL,
    canonical_id TEXT NOT NULL,
    migration_job_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(property_id, entity_type, legacy_id)
);

-- 3. Cutover Orchestration
CREATE TABLE IF NOT EXISTS cutover_plans (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    planned_window_start TIMESTAMPTZ NOT NULL,
    planned_window_end TIMESTAMPTZ NOT NULL,
    stage TEXT NOT NULL DEFAULT 'PLANNED', -- PLANNED, PRECHECK, DATA_FREEZE, FINAL_DELTA_IMPORT, RECONCILIATION, OWNER_APPROVAL, ACTIVATING, VALIDATING, LIVE, ROLLED_BACK, BLOCKED
    single_inventory_publisher_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    hotel_owner_signed_off BOOLEAN NOT NULL DEFAULT FALSE,
    signed_off_by TEXT,
    signed_off_at TIMESTAMPTZ,
    rollback_runbook_verified BOOLEAN NOT NULL DEFAULT FALSE,
    activated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cutover_events (
    id TEXT PRIMARY KEY,
    cutover_plan_id TEXT NOT NULL REFERENCES cutover_plans(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    actor TEXT NOT NULL,
    event_message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. OTA Partner Certification & Applications
CREATE TABLE IF NOT EXISTS ota_partner_applications (
    id TEXT PRIMARY KEY,
    channel_name TEXT NOT NULL, -- BOOKING_COM, EXPEDIA, AGODA, AIRBNB, GO_MMT, TRIP_COM, GOOGLE_HOTEL_CENTER
    application_status TEXT NOT NULL DEFAULT 'UNVERIFIED', -- UNVERIFIED, APPLICATION_NOT_STARTED, APPLICATION_SUBMITTED, AWAITING_PROVIDER, ACCESS_GRANTED, IMPLEMENTATION_TESTING, CERTIFICATION_PENDING, CERTIFIED, PILOT_ACTIVE, PRODUCTION_ACTIVE, REJECTED, PAUSED
    partner_program_tier TEXT,
    legal_agreement_signed BOOLEAN NOT NULL DEFAULT FALSE,
    sandbox_credentials_active BOOLEAN NOT NULL DEFAULT FALSE,
    production_credentials_active BOOLEAN NOT NULL DEFAULT FALSE,
    supported_capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
    official_portal_url TEXT,
    account_owner TEXT,
    last_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ota_certification_runs (
    id TEXT PRIMARY KEY,
    channel_name TEXT NOT NULL,
    test_suite_name TEXT NOT NULL,
    total_contract_tests INTEGER NOT NULL,
    passed_contract_tests INTEGER NOT NULL,
    failed_contract_tests INTEGER NOT NULL,
    is_certified BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_archive_url TEXT,
    run_by TEXT NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ota_property_activations (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    channel_name TEXT NOT NULL,
    is_property_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    is_certified_connector BOOLEAN NOT NULL DEFAULT FALSE,
    live_sync_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    activated_by TEXT,
    activated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(property_id, channel_name)
);

-- 5. Pilot Hotel Management & Customer Acceptance
CREATE TABLE IF NOT EXISTS pilot_properties (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    pilot_stage TEXT NOT NULL DEFAULT 'STAGE_A_SHADOW', -- STAGE_A_SHADOW, STAGE_B_CONFIG_TRAINING, STAGE_C_OPERATIONS, STAGE_D_DIRECT_BOOKING, STAGE_E_FULL_HOTEL_OS, STAGE_F_OTA_ACTIVATION
    pilot_profile TEXT NOT NULL, -- SMALL_INDEPENDENT, HOTEL_WITH_RESTAURANT, MULTI_PROPERTY_GROUP, OTA_CONNECTED_PROPERTY
    start_date DATE NOT NULL,
    target_end_date DATE NOT NULL,
    is_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    acceptance_signoff_by TEXT,
    acceptance_signoff_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pilot_test_executions (
    id TEXT PRIMARY KEY,
    pilot_property_id TEXT NOT NULL REFERENCES pilot_properties(id) ON DELETE CASCADE,
    test_scenario_id TEXT NOT NULL,
    test_title TEXT NOT NULL,
    expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    is_passed BOOLEAN NOT NULL,
    executed_by TEXT NOT NULL,
    evidence_url TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Hotel Staff Training Academy
CREATE TABLE IF NOT EXISTS hotel_training_courses (
    id TEXT PRIMARY KEY,
    role_category TEXT NOT NULL, -- RECEPTIONIST, RESERVATIONS_MANAGER, GENERAL_MANAGER, REVENUE_MANAGER, HOUSEKEEPING_SUPERVISOR, HOUSEKEEPING_STAFF, RESTAURANT_CASHIER, KITCHEN_STAFF, ACCOUNTANT, HOTEL_OWNER
    course_title TEXT NOT NULL,
    description TEXT NOT NULL,
    module_count INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS training_enrollments (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES hotel_training_courses(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    staff_user_id TEXT NOT NULL,
    staff_name TEXT NOT NULL,
    progress_percentage INTEGER NOT NULL DEFAULT 0,
    assessment_score INTEGER,
    is_certified BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ
);

-- 7. Customer Success OS & Support Desk
CREATE TABLE IF NOT EXISTS customer_success_accounts (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    assigned_csm TEXT,
    health_score INTEGER NOT NULL DEFAULT 100, -- 0 to 100
    onboarding_completion_pct INTEGER NOT NULL DEFAULT 0,
    support_ticket_volume_30d INTEGER NOT NULL DEFAULT 0,
    nrr_expansion_pct NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ONBOARDING, HEALTHY, AT_RISK, CHURNED
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    ticket_category TEXT NOT NULL, -- RESERVATION_ISSUE, INVENTORY_MISMATCH, OTA_DISCONNECTION, BILLING_PROBLEM, POS_FAILURE, GUEST_PORTAL, ACCESS_ISSUE, MIGRATION_ISSUE, PERFORMANCE_ISSUE, GENERAL
    severity TEXT NOT NULL DEFAULT 'SEV3', -- SEV1, SEV2, SEV3, SEV4
    status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, TRIAGED, ASSIGNED, INVESTIGATING, WAITING_FOR_CUSTOMER, WAITING_FOR_PROVIDER, RESOLVED, CLOSED
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    reported_by_user_id TEXT NOT NULL,
    reported_by_name TEXT NOT NULL,
    assigned_agent TEXT,
    sla_response_due_at TIMESTAMPTZ NOT NULL,
    sla_resolution_due_at TIMESTAMPTZ NOT NULL,
    first_responded_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_ticket_events (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    actor TEXT NOT NULL,
    is_customer_visible BOOLEAN NOT NULL DEFAULT TRUE,
    event_type TEXT NOT NULL DEFAULT 'COMMENT', -- COMMENT, STATUS_CHANGE, SEV_ESCALATION, DIAGNOSTIC_ACCESS
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Automated Launch Readiness Evaluator
CREATE TABLE IF NOT EXISTS hotel_readiness_assessments (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    evaluation_version TEXT NOT NULL DEFAULT '1.0',
    status TEXT NOT NULL DEFAULT 'BLOCKED', -- READY, CONDITIONALLY_READY, BLOCKED
    checklist_results JSONB NOT NULL, -- 10 checklist evaluations
    blocking_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
    evaluated_by TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indices for rapid multi-tenant lookup
CREATE INDEX IF NOT EXISTS idx_impl_proj_org ON hotel_implementation_projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_impl_proj_prop ON hotel_implementation_projects(property_id);
CREATE INDEX IF NOT EXISTS idx_mig_jobs_prop ON migration_jobs(property_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_prop ON support_tickets(property_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
