-- ============================================================================
-- Phase 5: Enterprise Multi-Property SaaS, Direct Commerce & Guest Ecosystem
-- Migration: 20261118180000_phase5_enterprise_saas.sql
-- ============================================================================

-- 1. Brands & Property Hierarchy
CREATE TABLE IF NOT EXISTS public.brands (
  id TEXT PRIMARY KEY DEFAULT 'brd_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  brand_colors JSONB DEFAULT '{"primary": "#1E3A8A", "secondary": "#D97706"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.property_brand_memberships (
  id TEXT PRIMARY KEY DEFAULT 'pbm_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL,
  brand_id TEXT NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(property_id, brand_id)
);

-- 2. SaaS Subscriptions & Lifecycle
CREATE TABLE IF NOT EXISTS public.saas_subscriptions (
  id TEXT PRIMARY KEY DEFAULT 'sub_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL UNIQUE,
  plan_name TEXT NOT NULL DEFAULT 'ENTERPRISE_CHAIN',
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ONBOARDING, TRIAL, ACTIVE, GRACE_PERIOD, RESTRICTED, SUSPENDED, CLOSED
  max_properties INT NOT NULL DEFAULT 50,
  max_rooms INT NOT NULL DEFAULT 5000,
  max_staff INT NOT NULL DEFAULT 500,
  billing_period TEXT NOT NULL DEFAULT 'ANNUAL',
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '365 days'),
  grace_period_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Custom Domains & Verification
CREATE TABLE IF NOT EXISTS public.custom_domains (
  id TEXT PRIMARY KEY DEFAULT 'dom_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  hostname TEXT NOT NULL UNIQUE,
  verification_token TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  ssl_status TEXT NOT NULL DEFAULT 'PENDING',
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. White-Label Hotel Website Configs
CREATE TABLE IF NOT EXISTS public.website_configs (
  id TEXT PRIMARY KEY DEFAULT 'web_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL UNIQUE,
  brand_id TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, REVIEW, PUBLISHED, ARCHIVED
  title TEXT NOT NULL,
  description TEXT,
  hero_images JSONB DEFAULT '[]'::jsonb,
  sections JSONB DEFAULT '[]'::jsonb,
  theme_tokens JSONB DEFAULT '{}'::jsonb,
  meta_tags JSONB DEFAULT '{}'::jsonb,
  published_at TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Short-Lived Booking Quotes
CREATE TABLE IF NOT EXISTS public.booking_quotes (
  id TEXT PRIMARY KEY DEFAULT 'qte_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL,
  quote_token TEXT NOT NULL UNIQUE,
  room_type_id TEXT NOT NULL,
  rate_plan_id TEXT NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  adults INT NOT NULL DEFAULT 2,
  children INT NOT NULL DEFAULT 0,
  base_amount_cents BIGINT NOT NULL,
  tax_amount_cents BIGINT NOT NULL,
  discount_amount_cents BIGINT NOT NULL DEFAULT 0,
  total_amount_cents BIGINT NOT NULL,
  promo_code TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  is_consumed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Central Guest CRM Profiles & DPDP Consent Receipts
CREATE TABLE IF NOT EXISTS public.guest_crm_profiles (
  id TEXT PRIMARY KEY DEFAULT 'crm_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  full_name TEXT NOT NULL,
  nationality TEXT,
  vip_status TEXT DEFAULT 'STANDARD',
  preferences JSONB DEFAULT '{"highFloor": true, "quietZone": false}'::jsonb,
  total_stays INT NOT NULL DEFAULT 0,
  total_spend_cents BIGINT NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(organization_id, email)
);

CREATE TABLE IF NOT EXISTS public.guest_consent_receipts (
  id TEXT PRIMARY KEY DEFAULT 'cns_' || lower(hex(randomblob(6))),
  guest_id TEXT NOT NULL REFERENCES public.guest_crm_profiles(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL,
  consent_type TEXT NOT NULL, -- MARKETING_EMAIL, MARKETING_SMS, SERVICE_COMMUNICATIONS
  purpose TEXT NOT NULL,
  is_granted BOOLEAN NOT NULL DEFAULT true,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  revoked_at TIMESTAMPTZ,
  receipt_token TEXT NOT NULL UNIQUE
);

-- 7. Loyalty Engine & Auditable Points Ledger
CREATE TABLE IF NOT EXISTS public.loyalty_programs (
  id TEXT PRIMARY KEY DEFAULT 'lp_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  points_to_currency_ratio NUMERIC(10, 4) NOT NULL DEFAULT 0.05, -- 1 point = ₹0.05
  earn_rate_per_currency_unit NUMERIC(10, 4) NOT NULL DEFAULT 0.10, -- 10 points per ₹100
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.loyalty_members (
  id TEXT PRIMARY KEY DEFAULT 'lpm_' || lower(hex(randomblob(6))),
  program_id TEXT NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE CASCADE,
  guest_id TEXT NOT NULL,
  member_number TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL DEFAULT 'SILVER', -- SILVER, GOLD, PLATINUM
  points_balance BIGINT NOT NULL DEFAULT 0,
  lifetime_points BIGINT NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.loyalty_ledger_entries (
  id TEXT PRIMARY KEY DEFAULT 'lpl_' || lower(hex(randomblob(6))),
  member_id TEXT NOT NULL REFERENCES public.loyalty_members(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL, -- EARN, REDEEM, EXPIRE, REVERSAL, ADJUSTMENT
  points_delta BIGINT NOT NULL,
  running_balance_after BIGINT NOT NULL,
  reference_id TEXT, -- e.g. reservation ID
  notes TEXT,
  staff_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Promotions & Coupon Engine
CREATE TABLE IF NOT EXISTS public.promotions_coupons (
  id TEXT PRIMARY KEY DEFAULT 'cpn_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  property_id TEXT, -- Nullable for organization-wide promotions
  code TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL, -- PERCENTAGE, FIXED_AMOUNT, FREE_SERVICE
  discount_value NUMERIC(10, 2) NOT NULL,
  min_nights INT NOT NULL DEFAULT 1,
  max_uses INT NOT NULL DEFAULT 500,
  current_uses INT NOT NULL DEFAULT 0,
  reserved_uses INT NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(organization_id, code)
);

-- 9. Corporate Accounts & Negotiated Contracts
CREATE TABLE IF NOT EXISTS public.corporate_accounts (
  id TEXT PRIMARY KEY DEFAULT 'corp_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  tax_identifier TEXT,
  credit_limit_cents BIGINT NOT NULL DEFAULT 50000000, -- ₹5,00,000 credit limit
  current_balance_cents BIGINT NOT NULL DEFAULT 0,
  payment_terms_days INT NOT NULL DEFAULT 30,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.corporate_contracts (
  id TEXT PRIMARY KEY DEFAULT 'ccon_' || lower(hex(randomblob(6))),
  corporate_account_id TEXT NOT NULL REFERENCES public.corporate_accounts(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL,
  contract_code TEXT NOT NULL UNIQUE,
  negotiated_discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 20.0,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Travel Agencies & B2B Portals
CREATE TABLE IF NOT EXISTS public.travel_agencies (
  id TEXT PRIMARY KEY DEFAULT 'agy_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  agency_name TEXT NOT NULL,
  iata_number TEXT,
  contact_email TEXT NOT NULL,
  commission_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.0,
  status TEXT NOT NULL DEFAULT 'APPROVED', -- PENDING, APPROVED, SUSPENDED
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Marketing Automation Campaigns
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id TEXT PRIMARY KEY DEFAULT 'cmp_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  property_id TEXT,
  title TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'EMAIL', -- EMAIL, SMS, IN_APP
  target_segment TEXT NOT NULL DEFAULT 'LOYALTY_MEMBERS',
  template_body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING_APPROVAL, APPROVED, DISPATCHED, CANCELLED
  total_audience_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  approved_by_staff_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Integration Marketplace & Signed Webhooks
CREATE TABLE IF NOT EXISTS public.integration_apps (
  id TEXT PRIMARY KEY DEFAULT 'app_' || lower(hex(randomblob(6))),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  app_category TEXT NOT NULL, -- ACCOUNTING, CRM, DOOR_LOCKS, POS_PERIPHERAL, OTA_ADAPTER
  client_id TEXT NOT NULL UNIQUE,
  client_secret_hash TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.integration_installations (
  id TEXT PRIMARY KEY DEFAULT 'inst_' || lower(hex(randomblob(6))),
  app_id TEXT NOT NULL REFERENCES public.integration_apps(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL,
  property_id TEXT,
  scopes JSONB DEFAULT '["read:reservations"]'::jsonb,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, REVOKED
  installed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  revoked_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.integration_webhooks (
  id TEXT PRIMARY KEY DEFAULT 'whk_' || lower(hex(randomblob(6))),
  installation_id TEXT NOT NULL REFERENCES public.integration_installations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  target_url TEXT NOT NULL,
  secret_key_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
