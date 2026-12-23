-- ============================================================================
-- AI HOTEL OS — SAAS WHITE-LABEL & ONE-CLICK ONBOARDING ENGINE
-- Migration: 20261118900000_saas_whitelabel_onboarding.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS saas_resellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  custom_domain TEXT UNIQUE,
  brand_config JSONB NOT NULL DEFAULT '{
    "brandName": "AI Hotel OS Partner",
    "primaryColor": "#0F172A",
    "accentColor": "#059669",
    "logoUrl": "",
    "supportEmail": "support@partner.com"
  }'::jsonb,
  commission_pct NUMERIC(5, 2) NOT NULL DEFAULT 15.00,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'TERMINATED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saas_onboarding_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  setup_mode TEXT NOT NULL DEFAULT 'GUIDED_SELF_SERVICE' CHECK (setup_mode IN ('GUIDED_SELF_SERVICE', 'ASSISTED_ONBOARDING', 'ENTERPRISE_GROUP')),
  current_step INT NOT NULL DEFAULT 1,
  completed_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  step_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'READY_FOR_AUDIT', 'ACTIVATED', 'ABANDONED')),
  last_saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_legal_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  legal_name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'PRIVATE_LIMITED' CHECK (entity_type IN ('SOLE_PROPRIETORSHIP', 'PARTNERSHIP', 'LLP', 'PRIVATE_LIMITED', 'PUBLIC_LIMITED', 'TRUST_SOCIETY')),
  tax_id TEXT,
  tax_type TEXT NOT NULL DEFAULT 'GST' CHECK (tax_type IN ('GST', 'VAT', 'EIN', 'TAX_EXEMPT')),
  registered_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  authorized_signatory TEXT NOT NULL,
  signatory_designation TEXT NOT NULL DEFAULT 'Director',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_banking_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_entity_id UUID NOT NULL REFERENCES hotel_legal_entities(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  bank_name TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  masked_account_number TEXT NOT NULL,
  routing_code TEXT NOT NULL, -- IFSC code in India, Routing/Sort in others
  settlement_currency TEXT NOT NULL DEFAULT 'INR',
  verification_status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION' CHECK (verification_status IN ('PENDING_VERIFICATION', 'PENNY_DROP_VERIFIED', 'DOC_VERIFIED', 'REJECTED')),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_payment_gateways (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('RAZORPAY', 'CASHFREE', 'STRIPE', 'PAY_AT_PROPERTY')),
  merchant_id TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'SANDBOX' CHECK (mode IN ('SANDBOX', 'PRODUCTION')),
  status TEXT NOT NULL DEFAULT 'PENDING_KYC' CHECK (status IN ('PENDING_KYC', 'CONFIGURED', 'TEST_VERIFIED', 'ACTIVE', 'SUSPENDED')),
  webhook_secret_ref TEXT,
  is_flow_b_guest_settlement BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_custom_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  reseller_id UUID REFERENCES saas_resellers(id) ON DELETE SET NULL,
  domain TEXT UNIQUE NOT NULL,
  verification_txt_key TEXT NOT NULL,
  verification_txt_value TEXT NOT NULL,
  is_dns_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ssl_status TEXT NOT NULL DEFAULT 'PENDING_PROVISIONING' CHECK (ssl_status IN ('PENDING_PROVISIONING', 'PROVISIONED', 'EXPIRED', 'FAILED')),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_plugin_installations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  plugin_id TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIGURED' CHECK (status IN ('NOT_INSTALLED', 'INSTALLING', 'ACTION_REQUIRED', 'CONFIGURED', 'TESTING', 'READY', 'ACTIVE', 'DEGRADED', 'DISABLED', 'UNINSTALLING', 'REVOKED')),
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  secret_refs JSONB NOT NULL DEFAULT '{}'::jsonb,
  installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (property_id, plugin_id)
);

CREATE TABLE IF NOT EXISTS hotel_readiness_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  audit_type TEXT NOT NULL DEFAULT 'PRE_ACTIVATION',
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  score NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  evaluated_gates JSONB NOT NULL DEFAULT '{}'::jsonb,
  failing_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_saas_onboarding_org ON saas_onboarding_drafts(organization_id);
CREATE INDEX IF NOT EXISTS idx_hotel_legal_org ON hotel_legal_entities(organization_id);
CREATE INDEX IF NOT EXISTS idx_hotel_banking_legal ON hotel_banking_profiles(legal_entity_id);
CREATE INDEX IF NOT EXISTS idx_hotel_gateways_prop ON hotel_payment_gateways(property_id);
CREATE INDEX IF NOT EXISTS idx_hotel_domains_org ON hotel_custom_domains(organization_id);
CREATE INDEX IF NOT EXISTS idx_hotel_plugins_prop ON hotel_plugin_installations(property_id);
CREATE INDEX IF NOT EXISTS idx_hotel_readiness_prop ON hotel_readiness_audits(property_id);
