-- ============================================================================
-- AI HOTEL OS — SAAS 2.0 ZERO-TOUCH PROVISIONING & ENTERPRISE CONTROL PLANE
-- Migration: 20261119000000_saas_2_zero_touch.sql
-- ============================================================================

-- 1. Tenant Provisioning Saga Runs & Steps
CREATE TABLE IF NOT EXISTS tenant_provisioning_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  signup_email TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  plan_tier TEXT NOT NULL DEFAULT 'GROWTH_HOTEL',
  selected_template TEXT NOT NULL DEFAULT 'BOUTIQUE_HOTEL',
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN (
    'REQUESTED', 'VALIDATING', 'IDENTITY_VERIFIED', 'BILLING_CHECKED',
    'ORGANIZATION_CREATING', 'OWNER_GRANT_PENDING', 'DEFAULTS_APPLYING',
    'SUBDOMAIN_PROVISIONING', 'SETUP_CASE_CREATING', 'VERIFYING',
    'READY', 'FAILED', 'RECOVERY_REQUIRED'
  )),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  owner_user_id UUID,
  allocated_subdomain TEXT UNIQUE,
  error_message TEXT,
  retry_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_provisioning_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES tenant_provisioning_runs(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED')),
  output JSONB NOT NULL DEFAULT '{}'::jsonb,
  error TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);

-- 2. Configuration Control & Versions
CREATE TABLE IF NOT EXISTS tenant_configuration_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  family TEXT NOT NULL CHECK (family IN (
    'ORGANIZATION', 'LEGAL_ENTITY', 'PROPERTY', 'ROOMS', 'RATES',
    'GUEST_POLICIES', 'STAFF', 'PAYMENTS', 'OTA', 'MESSAGING',
    'BRANDING', 'DOMAIN', 'PLUGINS', 'NOTIFICATIONS', 'ACCOUNTING',
    'DATA_RETENTION'
  )),
  version_number INT NOT NULL,
  config_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VALIDATED', 'APPROVED', 'ACTIVE', 'SUPERSEDED', 'REVOKED')),
  created_by UUID,
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, property_id, family, version_number)
);

-- 3. Setup Copilot Drafts & Approvals
CREATE TABLE IF NOT EXISTS setup_copilot_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  assistant_type TEXT NOT NULL,
  user_request TEXT NOT NULL,
  structured_draft JSONB NOT NULL DEFAULT '{}'::jsonb,
  diff_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
  risk_level TEXT NOT NULL DEFAULT 'LOW' CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'PROPOSED' CHECK (status IN ('PROPOSED', 'VALIDATED', 'APPROVED', 'REJECTED', 'EXECUTED')),
  requires_mfa BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS setup_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES setup_copilot_drafts(id) ON DELETE CASCADE,
  approver_id UUID NOT NULL,
  approver_role TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
  mfa_verified BOOLEAN NOT NULL DEFAULT FALSE,
  comments TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Usage Metering Engine
CREATE TABLE IF NOT EXISTS usage_meter_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meter_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  included_allowance NUMERIC(12, 2) NOT NULL DEFAULT 0,
  overage_rate NUMERIC(10, 4) NOT NULL DEFAULT 0.0000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  meter_code TEXT NOT NULL,
  quantity NUMERIC(12, 4) NOT NULL,
  source TEXT NOT NULL,
  billing_period TEXT NOT NULL,
  is_test_traffic BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Customer Migration Factory
CREATE TABLE IF NOT EXISTS migration_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  source_system TEXT NOT NULL, -- 'OPERA', 'CLOUDBEDS', 'HOTELOGIX', 'CSV_GENERIC'
  stage TEXT NOT NULL DEFAULT 'EXPORT_RECEIVED' CHECK (stage IN (
    'EXPORT_RECEIVED', 'SCANNING', 'PARSING', 'FIELD_MAPPING',
    'VALIDATION', 'DEDUPLICATION', 'DRY_RUN', 'HUMAN_REVIEW',
    'IMPORT', 'RECONCILIATION', 'FINAL_CONFIRMATION'
  )),
  extracted_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  dry_run_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  imported_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID,
  approved_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Customer Reliability, Health & Support
CREATE TABLE IF NOT EXISTS tenant_health_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  overall_status TEXT NOT NULL DEFAULT 'HEALTHY' CHECK (overall_status IN ('HEALTHY', 'DEGRADED', 'BLOCKED', 'UNKNOWN')),
  pms_readiness TEXT NOT NULL DEFAULT 'HEALTHY',
  ota_sync_health TEXT NOT NULL DEFAULT 'HEALTHY',
  gateway_status TEXT NOT NULL DEFAULT 'HEALTHY',
  messaging_status TEXT NOT NULL DEFAULT 'HEALTHY',
  incident_count INT NOT NULL DEFAULT 0,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  snapshot_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_support_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Billing', 'Account access', 'Rooms', 'Rates', 'Reservations',
    'OTA', 'Payments', 'Messaging', 'Plugins', 'Domain',
    'Data import', 'Security incident'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'GUIDED_FIX_PROPOSED', 'ESCALATED', 'RESOLVED', 'CLOSED')),
  diagnostic_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  resolution_notes TEXT,
  created_by UUID,
  assigned_to UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_support_access_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  support_engineer_id UUID NOT NULL,
  reason TEXT NOT NULL,
  permissions TEXT[] NOT NULL DEFAULT ARRAY['READ_ONLY'],
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED', 'EXPIRED')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Offboarding & Portability
CREATE TABLE IF NOT EXISTS tenant_offboarding_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  initiated_by UUID NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN (
    'REQUESTED', 'EXPORT_PREPARING', 'EXPORT_READY', 'INTEGRATIONS_REVOKED',
    'DOMAINS_DETACHED', 'DATA_ARCHIVED', 'COMPLETED'
  )),
  export_bundle_url TEXT,
  integrations_revoked_count INT NOT NULL DEFAULT 0,
  domains_detached_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Indexes for performance & isolation
CREATE INDEX IF NOT EXISTS idx_provisioning_run_idempotency ON tenant_provisioning_runs(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_config_org_family ON tenant_configuration_versions(organization_id, family);
CREATE INDEX IF NOT EXISTS idx_usage_events_org_period ON usage_events(organization_id, billing_period);
CREATE INDEX IF NOT EXISTS idx_support_cases_org ON tenant_support_cases(organization_id);
CREATE INDEX IF NOT EXISTS idx_support_grants_org_status ON tenant_support_access_grants(organization_id, status);
