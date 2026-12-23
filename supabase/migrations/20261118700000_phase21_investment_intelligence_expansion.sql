-- ==============================================================================
-- PHASE 21: GLOBAL HOSPITALITY INVESTMENT INTELLIGENCE & EXPANSION CLOUD
-- Migration: 20261118700000_phase21_investment_intelligence_expansion.sql
-- ==============================================================================

-- 1. Investment Opportunities
CREATE TABLE IF NOT EXISTS investment_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_code VARCHAR(64) UNIQUE NOT NULL,
  asset_name VARCHAR(255) NOT NULL,
  opportunity_type VARCHAR(64) NOT NULL, -- HOTEL_ACQUISITION, NEW_DEVELOPMENT, RENOVATION, MANAGEMENT_CONTRACT
  location VARCHAR(255) NOT NULL,
  room_count INT NOT NULL,
  target_purchase_price NUMERIC(14, 2),
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  confidentiality_class VARCHAR(64) NOT NULL DEFAULT 'INTERNAL',
  verification_status VARCHAR(64) NOT NULL DEFAULT 'UNVERIFIED', -- UNVERIFIED, DOCUMENTED, INDEPENDENTLY_CONFIRMED
  source_reference VARCHAR(255) NOT NULL,
  data_owner_id VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SCREENED_OUT, CONVERTED_TO_DEAL, ARCHIVED
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Investment Deals
CREATE TABLE IF NOT EXISTS investment_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_code VARCHAR(64) UNIQUE NOT NULL,
  opportunity_id UUID REFERENCES investment_opportunities(id) ON DELETE SET NULL,
  property_name VARCHAR(255) NOT NULL,
  target_property_id VARCHAR(64),
  acquiring_entity_id VARCHAR(64) NOT NULL,
  sponsor_organization_id VARCHAR(64) NOT NULL,
  stage VARCHAR(64) NOT NULL DEFAULT 'DISCOVERED', -- 17-state lifecycle
  total_project_cost NUMERIC(14, 2) NOT NULL,
  proposed_equity NUMERIC(14, 2) NOT NULL,
  proposed_debt NUMERIC(14, 2) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  lead_sponsor_id VARCHAR(64) NOT NULL,
  is_nda_signed BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Investment Data Rooms
CREATE TABLE IF NOT EXISTS investment_data_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  room_name VARCHAR(255) NOT NULL,
  required_nda_id VARCHAR(64),
  access_tier VARCHAR(64) NOT NULL DEFAULT 'CONFIDENTIAL',
  is_download_restricted BOOLEAN NOT NULL DEFAULT TRUE,
  watermark_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Deal Documents
CREATE TABLE IF NOT EXISTS deal_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_room_id UUID NOT NULL REFERENCES investment_data_rooms(id) ON DELETE CASCADE,
  document_name VARCHAR(255) NOT NULL,
  category VARCHAR(64) NOT NULL, -- CORPORATE, FINANCIAL, TAX, LEGAL, PROPERTY, ENVIRONMENTAL, IT_CYBER
  file_type VARCHAR(64) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  content_sha256 VARCHAR(64) NOT NULL,
  version INT NOT NULL DEFAULT 1,
  uploaded_by VARCHAR(64) NOT NULL,
  is_malware_scanned BOOLEAN NOT NULL DEFAULT TRUE,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Due Diligence Checklist Items
CREATE TABLE IF NOT EXISTS due_diligence_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  workstream VARCHAR(64) NOT NULL, -- FINANCIAL_DD, LEGAL_DD, ENVIRONMENTAL_DD, etc.
  title VARCHAR(255) NOT NULL,
  severity VARCHAR(32) NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, BLOCKER
  status VARCHAR(64) NOT NULL DEFAULT 'OPEN', -- OPEN, ASSIGNED, UNDER_REVIEW, RESOLVED_VERIFIED, WAIVED
  assigned_reviewer_id VARCHAR(64),
  findings TEXT,
  resolution_evidence VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Investment Financial Models
CREATE TABLE IF NOT EXISTS investment_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  model_name VARCHAR(255) NOT NULL,
  version_tag VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  model_type VARCHAR(64) NOT NULL, -- HOTEL_ACQUISITION, NEW_DEVELOPMENT, RENOVATION
  holding_period_years INT NOT NULL DEFAULT 5,
  discount_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.00,
  exit_cap_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 7.50,
  cost_of_capital_pct NUMERIC(5, 2) NOT NULL DEFAULT 8.00,
  status VARCHAR(64) NOT NULL DEFAULT 'DRAFT', -- DRAFT, REVIEWED, FROZEN_FOR_COMMITTEE, APPROVED
  frozen_digest VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Investment Assumptions
CREATE TABLE IF NOT EXISTS investment_assumptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE CASCADE,
  category VARCHAR(64) NOT NULL, -- MARKET, OPERATING, FINANCING, CAPEX, EXIT
  name VARCHAR(128) NOT NULL,
  value_numeric NUMERIC(14, 4) NOT NULL,
  unit VARCHAR(32) NOT NULL, -- PCT, USD, ROOMS, YEARS
  source_reference VARCHAR(255) NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Investment Cash Flows
CREATE TABLE IF NOT EXISTS investment_cash_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE CASCADE,
  period_year INT NOT NULL,
  period_date DATE NOT NULL,
  gross_revenue NUMERIC(14, 2) NOT NULL,
  gop NUMERIC(14, 2) NOT NULL,
  noi NUMERIC(14, 2) NOT NULL,
  capex_reserve NUMERIC(14, 2) NOT NULL,
  debt_service NUMERIC(14, 2) NOT NULL,
  cash_flow_to_equity NUMERIC(14, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Investment Scenarios & Sensitivities
CREATE TABLE IF NOT EXISTS investment_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE CASCADE,
  scenario_name VARCHAR(128) NOT NULL, -- BASE_CASE, DOWNSIDE, UPSIDE, RATE_SHOCK
  levered_irr NUMERIC(6, 2),
  unlevered_irr NUMERIC(6, 2),
  npv NUMERIC(14, 2) NOT NULL,
  equity_multiple NUMERIC(5, 2) NOT NULL,
  min_dscr NUMERIC(5, 2) NOT NULL,
  avg_dscr NUMERIC(5, 2) NOT NULL,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Investment Committee Memos & Approvals
CREATE TABLE IF NOT EXISTS investment_committee_memos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  memo_digest VARCHAR(64) NOT NULL, -- SHA-256
  required_signatures JSONB NOT NULL DEFAULT '[]'::jsonb,
  signatures JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(64) NOT NULL DEFAULT 'MEMO_DRAFT', -- MEMO_DRAFT, COMMITTEE_READY, APPROVED, REJECTED, MODEL_DRIFTED
  approval_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Capital Allocation Plans
CREATE TABLE IF NOT EXISTS capital_allocation_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name VARCHAR(255) NOT NULL,
  total_available_capital NUMERIC(14, 2) NOT NULL,
  allocated_capital NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  unallocated_reserve NUMERIC(14, 2) NOT NULL,
  selected_deal_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  portfolio_expected_irr NUMERIC(5, 2) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'OPTIMIZED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Asset Performance Observations
CREATE TABLE IF NOT EXISTS asset_performance_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  observation_date DATE NOT NULL,
  underwritten_occupancy NUMERIC(5, 2) NOT NULL,
  actual_occupancy NUMERIC(5, 2) NOT NULL,
  underwritten_adr NUMERIC(10, 2) NOT NULL,
  actual_adr NUMERIC(10, 2) NOT NULL,
  underwritten_noi NUMERIC(14, 2) NOT NULL,
  actual_noi NUMERIC(14, 2) NOT NULL,
  dscr_actual NUMERIC(5, 2) NOT NULL,
  variance_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-performance investment queries
CREATE INDEX IF NOT EXISTS idx_inv_opp_status ON investment_opportunities(status, verification_status);
CREATE INDEX IF NOT EXISTS idx_inv_deals_stage ON investment_deals(stage, status);
CREATE INDEX IF NOT EXISTS idx_inv_docs_room ON deal_documents(data_room_id, category);
CREATE INDEX IF NOT EXISTS idx_inv_dd_deal ON due_diligence_items(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_inv_models_deal ON investment_models(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_inv_scen_model ON investment_scenarios(model_id);
CREATE INDEX IF NOT EXISTS idx_inv_memo_deal ON investment_committee_memos(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_inv_perf_deal ON asset_performance_observations(deal_id, observation_date);
