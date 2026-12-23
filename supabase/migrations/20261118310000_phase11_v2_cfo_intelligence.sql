-- ============================================================================
-- Phase 11 V2: Institutional-Grade Hotel Finance, Autonomous CFO Intelligence
-- & Global Profit Control Migration
-- ============================================================================

-- 1. Versioned Accounting Policy Registry
CREATE TABLE IF NOT EXISTS accounting_policy_definitions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  category TEXT NOT NULL, -- 'REVENUE_RECOGNITION', 'CAPITALIZATION', 'CREDIT_LOSS', 'TREASURY'
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  current_version_id TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'DRAFT', 'ACTIVE', 'SUPERSEDED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounting_policy_versions (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES accounting_policy_definitions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  valid_from TIMESTAMPTZ NOT NULL,
  valid_to TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Continuous Subledger Reconciliation & Discrepancy Cases
CREATE TABLE IF NOT EXISTS reconciliation_snapshots (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  control_domain TEXT NOT NULL, -- 'GUEST_LEDGER_AR', 'GUEST_DEPOSITS', 'POS_CLEARING', 'OTA_RECEIVABLES', 'ACCOUNTS_PAYABLE', 'CITY_LEDGER', 'BANK_CLEARING', 'TAX_CLEARING'
  gl_account_code TEXT NOT NULL,
  gl_balance_cents BIGINT NOT NULL,
  subledger_balance_cents BIGINT NOT NULL,
  variance_cents BIGINT NOT NULL,
  tolerance_cents BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL, -- 'BALANCED', 'DISCREPANCY'
  snapshot_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reconciliation_cases (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  snapshot_id TEXT REFERENCES reconciliation_snapshots(id) ON DELETE SET NULL,
  control_domain TEXT NOT NULL,
  discrepancy_cents BIGINT NOT NULL,
  root_cause_category TEXT, -- 'TIMING_DELAY', 'UNPOSTED_CHARGE', 'ORPHAN_SUBLEDGER', 'POSTING_ERROR'
  status TEXT NOT NULL DEFAULT 'DETECTED', -- 'DETECTED', 'INVESTIGATING', 'PROPOSED_RESOLUTION', 'RESOLVED', 'VERIFIED'
  assigned_controller_id TEXT,
  resolution_journal_id TEXT,
  notes JSONB DEFAULT '[]'::jsonb,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 3. 13-Week Cash Flow Forecasts
CREATE TABLE IF NOT EXISTS cash_flow_forecasts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  forecast_date DATE NOT NULL,
  starting_cash_cents BIGINT NOT NULL,
  minimum_cash_point_cents BIGINT NOT NULL,
  minimum_cash_week INTEGER NOT NULL,
  minimum_reserve_cents BIGINT NOT NULL,
  liquidity_headroom_cents BIGINT NOT NULL,
  deficit_alert BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cash_flow_forecast_weeks (
  id TEXT PRIMARY KEY,
  forecast_id TEXT NOT NULL REFERENCES cash_flow_forecasts(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL, -- 1 to 13
  start_date DATE NOT NULL,
  confirmed_inflows_cents BIGINT NOT NULL DEFAULT 0,
  scheduled_inflows_cents BIGINT NOT NULL DEFAULT 0,
  estimated_inflows_cents BIGINT NOT NULL DEFAULT 0,
  confirmed_outflows_cents BIGINT NOT NULL DEFAULT 0,
  scheduled_outflows_cents BIGINT NOT NULL DEFAULT 0,
  estimated_outflows_cents BIGINT NOT NULL DEFAULT 0,
  net_cash_flow_cents BIGINT NOT NULL DEFAULT 0,
  closing_cash_cents BIGINT NOT NULL DEFAULT 0
);

-- 4. Revenue Leakage & Exception Findings
CREATE TABLE IF NOT EXISTS revenue_leakage_findings (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  leakage_type TEXT NOT NULL, -- 'UNPOSTED_ROOM_NIGHT', 'UNAPPLIED_DEPOSIT', 'ORPHAN_POS_CHARGE', 'OTA_OVER_COMMISSION', 'DUPLICATE_REFUND'
  severity TEXT NOT NULL DEFAULT 'MEDIUM', -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  estimated_loss_cents BIGINT NOT NULL,
  entity_reference_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'OPEN', -- 'OPEN', 'UNDER_REVIEW', 'RECOVERED', 'DISMISSED'
  remedy_action_proposed TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 5. Contract Commitments & Spend
CREATE TABLE IF NOT EXISTS contract_commitments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  contract_title TEXT NOT NULL,
  contract_reference TEXT NOT NULL,
  total_commitment_cents BIGINT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  category TEXT NOT NULL, -- 'MAINTENANCE_HVAC', 'ELEVATORS', 'GUEST_TECH', 'LAUNDRY', 'ENERGY'
  is_balance_sheet_liability BOOLEAN NOT NULL DEFAULT FALSE, -- Invariant: Commitments are not liabilities until invoiced/delivered
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'DRAFT', 'ACTIVE', 'COMPLETED', 'TERMINATED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Capital Investment Projects & Appraisals
CREATE TABLE IF NOT EXISTS capital_projects (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  project_name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'ROOM_RENOVATION', 'ENERGY_RETROFIT', 'PUBLIC_SPACES', 'TECH_INFRASTRUCTURE'
  initial_outlay_cents BIGINT NOT NULL,
  discount_rate_bps INTEGER NOT NULL DEFAULT 800, -- 8.00%
  expected_useful_life_years INTEGER NOT NULL DEFAULT 5,
  approval_tier INTEGER NOT NULL DEFAULT 1, -- 1: GM/Engineer, 2: Reg VP/Controller, 3: Owner Board
  approval_status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS capital_project_evaluations (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES capital_projects(id) ON DELETE CASCADE,
  npv_cents BIGINT NOT NULL,
  irr_bps INTEGER NOT NULL,
  payback_months INTEGER NOT NULL,
  annual_cash_flows_cents JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Debt Register & Covenant Monitoring
CREATE TABLE IF NOT EXISTS debt_agreements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  lender_name TEXT NOT NULL,
  principal_balance_cents BIGINT NOT NULL,
  annual_interest_rate_bps INTEGER NOT NULL, -- e.g. 625 = 6.25%
  annual_debt_service_cents BIGINT NOT NULL,
  maturity_date DATE NOT NULL,
  dscr_covenant_threshold_scaled INTEGER NOT NULL DEFAULT 125, -- 1.25x
  ltv_covenant_threshold_scaled INTEGER NOT NULL DEFAULT 7000, -- 70.00%
  debt_yield_covenant_threshold_scaled INTEGER NOT NULL DEFAULT 950, -- 9.50%
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS debt_covenant_evaluations (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES debt_agreements(id) ON DELETE CASCADE,
  evaluation_date DATE NOT NULL,
  actual_noi_cents BIGINT NOT NULL,
  calculated_dscr_scaled INTEGER NOT NULL,
  calculated_ltv_scaled INTEGER NOT NULL,
  calculated_debt_yield_scaled INTEGER NOT NULL,
  covenant_status TEXT NOT NULL, -- 'HEALTHY', 'WARNING', 'BREACH'
  warning_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Audit Evidence Vault Records
CREATE TABLE IF NOT EXISTS audit_evidence_vault_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  artifact_type TEXT NOT NULL, -- 'RECONCILIATION_SHEET', 'CLOSE_CERTIFICATE', 'OWNER_PACKAGE', 'POLICY_VERSION'
  period TEXT NOT NULL,
  content_sha256 TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Governed AI CFO Scenarios & Invariant Log
CREATE TABLE IF NOT EXISTS cfo_scenario_simulations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  scenario_name TEXT NOT NULL,
  simulation_watermark TEXT NOT NULL DEFAULT 'FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER',
  assumptions JSONB NOT NULL DEFAULT '{}'::jsonb,
  projected_revenue_cents BIGINT NOT NULL,
  projected_gop_cents BIGINT NOT NULL,
  projected_cash_ending_cents BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
