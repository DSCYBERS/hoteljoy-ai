-- AI HOTEL OS — PHASE 7 V2
-- Enterprise Hotel Migration, OTA Certification, Zero-Loss Cutover & Commercial Operations Schema

-- 1. Implementation CRM & Assessment Extensions
CREATE TABLE IF NOT EXISTS hotel_implementation_assessments (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    hotel_type TEXT NOT NULL, -- BOUTIQUE, RESORT, BUSINESS_HOTEL, CHAIN_PROPERTY
    room_count INTEGER NOT NULL,
    floor_count INTEGER NOT NULL DEFAULT 1,
    fnb_outlets_count INTEGER NOT NULL DEFAULT 0,
    current_pms TEXT NOT NULL,
    current_channel_manager TEXT NOT NULL,
    network_bandwidth_mbps INTEGER NOT NULL DEFAULT 100,
    hardware_constraints TEXT,
    requirements_matrix JSONB NOT NULL DEFAULT '[]'::jsonb,
    assessment_status TEXT NOT NULL DEFAULT 'COMPLETED',
    assessed_by TEXT NOT NULL,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS implementation_dependencies (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    dependency_type TEXT NOT NULL, -- HARDWARE, OTA_CREDENTIALS, LEGAL_SIGNATURE, DATA_EXPORT
    status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, IN_PROGRESS, RESOLVED, BLOCKED
    blocking_reason TEXT,
    due_date DATE
);

CREATE TABLE IF NOT EXISTS implementation_risks (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    risk_title TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, CRITICAL
    mitigation_strategy TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'IDENTIFIED',
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Advanced Migration Manifests & Source Adapters
CREATE TABLE IF NOT EXISTS migration_source_manifests (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    source_format TEXT NOT NULL, -- CSV, XLSX, JSON, AUTHORIZED_API, LEGACY_DB_EXPORT
    source_filename TEXT NOT NULL,
    file_checksum_sha256 TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    encoding TEXT NOT NULL DEFAULT 'UTF-8',
    date_format TEXT NOT NULL DEFAULT 'YYYY-MM-DD',
    currency_code TEXT NOT NULL DEFAULT 'USD',
    is_formula_escaped BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mapping_suggestions (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    source_field TEXT NOT NULL,
    target_field TEXT NOT NULL,
    suggested_by_agent TEXT NOT NULL, -- MigrationMappingAdvisor
    confidence_score NUMERIC(4, 3) NOT NULL, -- 0.000 to 1.000
    compatibility_notes TEXT,
    risk_level TEXT NOT NULL DEFAULT 'LOW',
    approval_status TEXT NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW', -- PENDING_HUMAN_REVIEW, APPROVED, REJECTED
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ
);

-- 3. Reservation Integrity & Date Audits
CREATE TABLE IF NOT EXISTS reservation_integrity_findings (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    legacy_reservation_id TEXT NOT NULL,
    external_ota_reference TEXT,
    discrepancy_category TEXT NOT NULL, -- MISSING, DUPLICATED, CONFLICTING, UNMAPPED, INVALID_STATUS, INVENTORY_MISMATCH, FINANCIAL_MISMATCH
    stay_date DATE,
    source_value TEXT,
    expected_value TEXT,
    resolution_status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, RESOLVED, WAIVED_WITH_JUSTIFICATION
    resolved_by TEXT,
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS inventory_reconciliation_days (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_type_id TEXT NOT NULL,
    stay_date DATE NOT NULL,
    source_sold_nights INTEGER NOT NULL,
    target_sold_nights INTEGER NOT NULL,
    variance_nights INTEGER NOT NULL,
    is_balanced BOOLEAN NOT NULL,
    audited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Single-Writer Distribution Takeover
CREATE TABLE IF NOT EXISTS distribution_ownership_transfers (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    channel_name TEXT NOT NULL,
    ownership_state TEXT NOT NULL DEFAULT 'LEGACY_MANAGER', -- LEGACY_MANAGER, HANDOVER_PENDING, AI_HOTEL_OS, MANUAL_EXTERNAL_CONTROL, BLOCKED
    incumbent_manager_name TEXT NOT NULL,
    disconnect_confirmed_by TEXT,
    disconnect_confirmed_at TIMESTAMPTZ,
    ai_hotel_os_activated_by TEXT,
    ai_hotel_os_activated_at TIMESTAMPTZ,
    sync_parity_verified BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. War Room, Rollback & Recovery Decisions
CREATE TABLE IF NOT EXISTS recovery_decisions (
    id TEXT PRIMARY KEY,
    cutover_plan_id TEXT NOT NULL REFERENCES cutover_plans(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    decision_type TEXT NOT NULL, -- RETRY_PRE_ACTIVATION, PAUSE_CUTOVER, RECONCILE, FORWARD_FIX, MANUAL_FALLBACK, CONTROLLED_ROLLBACK
    trigger_anomaly TEXT NOT NULL,
    authorized_by TEXT NOT NULL,
    justification TEXT NOT NULL,
    live_transactions_quarantined_count INTEGER NOT NULL DEFAULT 0,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Product Feedback & Release Engine
CREATE TABLE IF NOT EXISTS customer_feature_requests (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    module_name TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, UNDER_REVIEW, PLANNED, IN_DEVELOPMENT, SHIPPED, REJECTED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for rapid multi-tenant lookup
CREATE INDEX IF NOT EXISTS idx_assm_proj ON hotel_implementation_assessments(project_id);
CREATE INDEX IF NOT EXISTS idx_mig_manifest_job ON migration_source_manifests(job_id);
CREATE INDEX IF NOT EXISTS idx_res_integ_job ON reservation_integrity_findings(job_id);
CREATE INDEX IF NOT EXISTS idx_inv_recon_date ON inventory_reconciliation_days(property_id, stay_date);
CREATE INDEX IF NOT EXISTS idx_dist_owner_prop ON distribution_ownership_transfers(property_id);
