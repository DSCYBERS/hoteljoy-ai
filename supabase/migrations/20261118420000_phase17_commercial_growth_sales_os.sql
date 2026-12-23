-- ============================================================================
-- Phase 17: Global Hotel Commercial Growth, Enterprise Sales & Partner Network OS
-- Migration: 20261118420000_phase17_commercial_growth_sales_os.sql
-- ============================================================================

-- 1. Hotel Market Intelligence Registry
CREATE TABLE IF NOT EXISTS public.commercial_hotel_market_records (
    id TEXT PRIMARY KEY,
    property_name TEXT NOT NULL,
    official_website TEXT,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('BOUTIQUE', 'INDEPENDENT', 'RESORT', 'CHAIN_AFFILIATED', 'BUSINESS', 'LUXURY')),
    evidenced_room_count INTEGER,
    chain_or_brand_name TEXT,
    management_company_name TEXT,
    operating_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (operating_status IN ('ACTIVE', 'TEMPORARILY_CLOSED', 'UNDER_RENOVATION', 'UNVERIFIED')),
    current_software_stack TEXT[] DEFAULT '{}',
    public_contact_channel TEXT,
    evidence_source TEXT NOT NULL CHECK (evidence_source IN ('OFFICIAL_WEBSITE', 'PUBLIC_REGISTRY', 'HOSPITALITY_ASSOCIATION', 'INBOUND_FORM', 'PARTNER_REFERRAL', 'DIRECT_INTRODUCTION')),
    evidence_url TEXT,
    confidence_score NUMERIC(5, 4) NOT NULL DEFAULT 0.5000 CHECK (confidence_score >= 0.0 AND confidence_score <= 1.0),
    research_status TEXT NOT NULL DEFAULT 'UNRESEARCHED' CHECK (research_status IN ('UNRESEARCHED', 'RESEARCHED', 'VERIFIED', 'DISQUALIFIED')),
    verified_at TIMESTAMPTZ,
    verified_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Commercial Accounts & Ownership Identity Graph
CREATE TABLE IF NOT EXISTS public.commercial_accounts (
    id TEXT PRIMARY KEY,
    legal_name TEXT NOT NULL,
    trade_name TEXT,
    account_type TEXT NOT NULL CHECK (account_type IN ('HOTEL_PROPERTY', 'HOTEL_BRAND', 'HOTEL_CHAIN', 'MANAGEMENT_COMPANY', 'PROPERTY_OWNER', 'LEGAL_CUSTOMER', 'PROCUREMENT_ENTITY', 'SAAS_CUSTOMER_ORGANIZATION')),
    corporate_tax_id TEXT,
    primary_domain TEXT,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED', 'SELF_REPORTED', 'VERIFIED', 'CONFLICTED')),
    assigned_owner_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_account_relationships (
    id TEXT PRIMARY KEY,
    source_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    target_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL CHECK (relationship_type IN ('OWNS', 'MANAGES', 'FRANCHISES', 'PROCURES_FOR', 'LEGAL_REPRESENTATIVE_OF')),
    valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    valid_to TIMESTAMPTZ,
    verification_status TEXT NOT NULL DEFAULT 'VERIFIED' CHECK (verification_status IN ('VERIFIED', 'SELF_REPORTED', 'DISPUTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Commercial Contacts, Governance & Buying Committees
CREATE TABLE IF NOT EXISTS public.commercial_contacts (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    work_email TEXT,
    work_phone TEXT,
    professional_role TEXT NOT NULL CHECK (professional_role IN ('HOTEL_GENERAL_MANAGER', 'HOTEL_OWNER', 'OPERATIONS_DIRECTOR', 'REVENUE_MANAGER', 'IT_MANAGER', 'CFO', 'PROCUREMENT_MANAGER', 'AUTHORIZED_SIGNATORY', 'IMPLEMENTATION_CONTACT')),
    identity_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (identity_status IN ('VERIFIED', 'SELF_REPORTED', 'UNVERIFIED')),
    is_signatory_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    jurisdiction TEXT NOT NULL DEFAULT 'US',
    subscriber_type TEXT NOT NULL DEFAULT 'CORPORATE' CHECK (subscriber_type IN ('CORPORATE', 'INDIVIDUAL_SOLE_TRADER', 'UNKNOWN')),
    marketing_consent_basis TEXT NOT NULL DEFAULT 'NONE' CHECK (marketing_consent_basis IN ('EXPLICIT_OPT_IN', 'LEGITIMATE_INTEREST_CORPORATE', 'EXISTING_CUSTOMER', 'NONE')),
    consent_timestamp TIMESTAMPTZ,
    opt_out_recorded BOOLEAN NOT NULL DEFAULT FALSE,
    retention_expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Global Marketing Suppression Registry
CREATE TABLE IF NOT EXISTS public.commercial_suppression_records (
    hashed_identifier TEXT PRIMARY KEY, -- SHA-256 of lowercase email/phone
    channel TEXT NOT NULL CHECK (channel IN ('EMAIL', 'SMS', 'PHONE', 'ALL')),
    reason TEXT NOT NULL CHECK (reason IN ('UNSUBSCRIBED', 'DND_ACTIVE', 'MARKETING_OBJECTION', 'BOUNCE_HARD', 'LEGAL_DELETION')),
    suppressed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Leads & Opportunities Pipeline
CREATE TABLE IF NOT EXISTS public.commercial_leads (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    contact_id TEXT REFERENCES public.commercial_contacts(id) ON DELETE SET NULL,
    lead_source TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'UNRESEARCHED' CHECK (status IN ('UNRESEARCHED', 'RESEARCHED', 'VERIFIED', 'QUALIFICATION_REQUIRED', 'QUALIFIED', 'NOT_A_FIT', 'NURTURE', 'DO_NOT_CONTACT')),
    icp_score NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    primary_pain_point TEXT,
    required_integrations TEXT[] DEFAULT '{}',
    purchase_horizon_months INTEGER,
    budget_range TEXT,
    qualification_notes TEXT,
    qualified_at TIMESTAMPTZ,
    qualified_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_opportunities (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    opportunity_name TEXT NOT NULL,
    stage TEXT NOT NULL DEFAULT 'NEW' CHECK (stage IN (
        'NEW', 'QUALIFYING', 'QUALIFIED', 'DISCOVERY_SCHEDULED', 'DISCOVERY_COMPLETED',
        'DEMO_SCHEDULED', 'DEMO_COMPLETED', 'SOLUTION_REVIEW', 'PROPOSAL_DRAFT',
        'PROPOSAL_SENT', 'NEGOTIATION', 'LEGAL_REVIEW', 'CONTRACT_PENDING',
        'CLOSED_WON', 'CLOSED_LOST', 'ON_HOLD'
    )),
    fulfillment_status TEXT NOT NULL DEFAULT 'HANDOFF_PENDING' CHECK (fulfillment_status IN ('HANDOFF_PENDING', 'ONBOARDING_STARTED', 'PILOT_ACTIVE', 'PRODUCTION_ACTIVE', 'NOT_APPLICABLE')),
    owner_id TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    contract_term_months INTEGER NOT NULL DEFAULT 12,
    version INTEGER NOT NULL DEFAULT 1,
    close_date_target TIMESTAMPTZ,
    actual_close_date TIMESTAMPTZ,
    loss_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_opportunity_contacts (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    contact_id TEXT NOT NULL REFERENCES public.commercial_contacts(id) ON DELETE CASCADE,
    buying_role TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(opportunity_id, contact_id)
);

-- 6. Sales Activities & Tasks
CREATE TABLE IF NOT EXISTS public.commercial_activities (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    contact_id TEXT REFERENCES public.commercial_contacts(id) ON DELETE SET NULL,
    channel TEXT NOT NULL CHECK (channel IN ('INBOUND_EMAIL', 'OUTBOUND_EMAIL', 'SALES_CALL', 'DISCOVERY_MEETING', 'DEMO_SESSION', 'PROPOSAL_REVIEW', 'CONTRACT_DISCUSSION')),
    purpose TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    eligibility_result TEXT NOT NULL,
    provider_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    provider_event_id TEXT,
    notes TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Product Capability Truth & Demos
CREATE TABLE IF NOT EXISTS public.commercial_capability_truth (
    capability_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    truth_status TEXT NOT NULL CHECK (truth_status IN ('PLANNED', 'DEVELOPMENT', 'INTERNAL_TESTED', 'PILOT_AVAILABLE', 'PRODUCTION_VERIFIED', 'PROVIDER_APPROVAL_REQUIRED', 'EXTERNALLY_BLOCKED', 'RETIRED')),
    phase15_gate_token TEXT,
    supported_regions TEXT[] DEFAULT '{}',
    provider_dependencies TEXT[] DEFAULT '{}',
    known_limitations TEXT[] DEFAULT '{}',
    last_audited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_demo_sessions (
    session_id TEXT PRIMARY KEY,
    template_type TEXT NOT NULL CHECK (template_type IN ('BOUTIQUE_30', 'INDEPENDENT_80', 'RESORT_200', 'MULTI_PROPERTY_GROUP')),
    prospect_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    assigned_sales_rep_id TEXT NOT NULL,
    sandbox_database_schema TEXT NOT NULL UNIQUE,
    is_simulated_ota_active BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'PROVISIONED' CHECK (status IN ('PROVISIONED', 'ACTIVE', 'EXPIRED', 'TOMBSTONED')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. CPQ Quotes, Line Items & Deal Desk
CREATE TABLE IF NOT EXISTS public.commercial_quotes (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    currency TEXT NOT NULL DEFAULT 'USD',
    billing_frequency TEXT NOT NULL DEFAULT 'ANNUAL_UPFRONT' CHECK (billing_frequency IN ('MONTHLY', 'ANNUAL_UPFRONT', 'MULTI_YEAR_UPFRONT')),
    contract_term_months INTEGER NOT NULL DEFAULT 12,
    subtotal_recurring_minor BIGINT NOT NULL DEFAULT 0,
    subtotal_one_time_minor BIGINT NOT NULL DEFAULT 0,
    total_discount_minor BIGINT NOT NULL DEFAULT 0,
    blended_discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    total_first_year_minor BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VALIDATING', 'FINANCE_REVIEW', 'COMMERCIAL_APPROVAL', 'ACTIVE', 'SUPERSEDED', 'EXPIRED')),
    valid_until TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_quote_line_items (
    id TEXT PRIMARY KEY,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('RECURRING_PLATFORM', 'PER_ROOM_SUBSCRIPTION', 'ONE_TIME_IMPLEMENTATION', 'PROFESSIONAL_SERVICES')),
    unit_price_minor BIGINT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    effective_price_minor BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_deal_desk_reviews (
    review_id TEXT PRIMARY KEY,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    requested_by TEXT NOT NULL,
    justification TEXT NOT NULL,
    finance_approved BOOLEAN NOT NULL DEFAULT FALSE,
    finance_reviewer TEXT,
    legal_approved BOOLEAN NOT NULL DEFAULT FALSE,
    legal_reviewer TEXT,
    engineering_approved BOOLEAN NOT NULL DEFAULT FALSE,
    engineering_reviewer TEXT,
    overall_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (overall_status IN ('PENDING', 'APPROVED', 'REJECTED', 'CONDITIONAL')),
    conditions TEXT[] DEFAULT '{}',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Proposals, Contracts & E-Signatures
CREATE TABLE IF NOT EXISTS public.commercial_proposals (
    id TEXT PRIMARY KEY,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEWED', 'PUBLISHED', 'SUPERSEDED')),
    published_url TEXT,
    capability_truth_digest TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_contracts (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
        'DRAFT', 'SALES_REVIEW', 'FINANCE_REVIEW', 'LEGAL_REVIEW', 'CUSTOMER_REVIEW',
        'REDLINE_NEGOTIATION', 'APPROVED_FOR_SIGNATURE', 'SENT_FOR_SIGNATURE',
        'PARTIALLY_SIGNED', 'FULLY_EXECUTED', 'DECLINED', 'EXPIRED', 'SUPERSEDED'
    )),
    legal_customer_entity TEXT NOT NULL,
    authorized_signer_email TEXT NOT NULL,
    provider_agreement_id TEXT,
    executed_document_sha256 TEXT,
    executed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Customer Activation Bridge (Phase 16 Handoff)
CREATE TABLE IF NOT EXISTS public.commercial_customer_handoffs (
    handoff_id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    idempotency_key TEXT NOT NULL UNIQUE,
    customer_legal_entity TEXT NOT NULL,
    contract_id TEXT NOT NULL REFERENCES public.commercial_contracts(id) ON DELETE CASCADE,
    approved_quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    subscription_tier TEXT NOT NULL CHECK (subscription_tier IN ('STANDARD', 'PREMIUM', 'ENTERPRISE')),
    purchased_modules TEXT[] NOT NULL DEFAULT '{}',
    property_count INTEGER NOT NULL DEFAULT 1,
    target_region TEXT NOT NULL,
    phase16_saga_id TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING_VALIDATION' CHECK (status IN ('PENDING_VALIDATION', 'SUBMITTED_TO_PHASE16', 'PROVISIONING_IN_PROGRESS', 'ONBOARDING_ACCEPTED', 'REJECTED')),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Commercial Partner Network & Commissions
CREATE TABLE IF NOT EXISTS public.commercial_partners (
    id TEXT PRIMARY KEY,
    legal_name TEXT NOT NULL,
    partner_type TEXT NOT NULL CHECK (partner_type IN ('REFERRAL_PARTNER', 'IMPLEMENTATION_PARTNER', 'AUTHORIZED_RESELLER', 'CONSULTING_PARTNER', 'TECHNOLOGY_PARTNER')),
    tier TEXT NOT NULL DEFAULT 'BRONZE' CHECK (tier IN ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM')),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED', 'REVOKED')),
    authorized_territories TEXT[] DEFAULT '{}',
    commission_schedule_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_partner_referrals (
    id TEXT PRIMARY KEY,
    partner_id TEXT NOT NULL REFERENCES public.commercial_partners(id) ON DELETE CASCADE,
    prospect_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    introduction_evidence_url TEXT,
    attribution_status TEXT NOT NULL DEFAULT 'ATTRIBUTION_REVIEW' CHECK (attribution_status IN ('ATTRIBUTION_REVIEW', 'APPROVED', 'DISPUTED', 'REJECTED')),
    protection_expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_commissions (
    id TEXT PRIMARY KEY,
    partner_id TEXT NOT NULL REFERENCES public.commercial_partners(id) ON DELETE CASCADE,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    qualifying_cash_collected_minor BIGINT NOT NULL DEFAULT 0,
    commission_rate_pct NUMERIC(5, 2) NOT NULL,
    commission_amount_minor BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'POTENTIAL' CHECK (status IN (
        'POTENTIAL', 'ATTRIBUTION_REVIEW', 'ELIGIBLE_PENDING_COLLECTION',
        'APPROVAL_REQUIRED', 'APPROVED_PAYABLE', 'PAYMENT_REQUESTED',
        'PAID_VERIFIED', 'DISPUTED', 'CANCELLED'
    )),
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Revenue Operations & Snapshots
CREATE TABLE IF NOT EXISTS public.commercial_revenue_snapshots (
    snapshot_id TEXT PRIMARY KEY,
    snapshot_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    pipeline_value_minor BIGINT NOT NULL DEFAULT 0,
    weighted_pipeline_minor BIGINT NOT NULL DEFAULT 0,
    contracted_mrr_minor BIGINT NOT NULL DEFAULT 0,
    contracted_arr_minor BIGINT NOT NULL DEFAULT 0,
    billed_revenue_minor BIGINT NOT NULL DEFAULT 0,
    cash_collected_minor BIGINT NOT NULL DEFAULT 0,
    active_opportunities_count INTEGER NOT NULL DEFAULT 0,
    closed_won_count INTEGER NOT NULL DEFAULT 0
);

-- 13. Commercial Audit Ledger
CREATE TABLE IF NOT EXISTS public.commercial_audit_events (
    event_id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for speed and scale
CREATE INDEX IF NOT EXISTS idx_commercial_hotel_market_country ON public.commercial_hotel_market_records(country);
CREATE INDEX IF NOT EXISTS idx_commercial_accounts_domain ON public.commercial_accounts(primary_domain);
CREATE INDEX IF NOT EXISTS idx_commercial_leads_account ON public.commercial_leads(account_id);
CREATE INDEX IF NOT EXISTS idx_commercial_opportunities_stage ON public.commercial_opportunities(stage);
CREATE INDEX IF NOT EXISTS idx_commercial_quotes_opp ON public.commercial_quotes(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_commercial_contracts_status ON public.commercial_contracts(status);
CREATE INDEX IF NOT EXISTS idx_commercial_commissions_partner ON public.commercial_commissions(partner_id);
