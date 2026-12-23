-- AI HOTEL OS — PHASE 8
-- Global Hospitality Marketplace, International Expansion & Enterprise Partner Platform
-- PostgreSQL / Supabase Schema Extensions

-- 1. Regional Infrastructure & Data Policy
CREATE TABLE IF NOT EXISTS deployment_regions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    cloud_provider TEXT NOT NULL DEFAULT 'AWS',
    datacenter_location TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_sovereign_eu BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS property_home_regions (
    property_id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    home_region_id TEXT NOT NULL REFERENCES deployment_regions(id),
    operating_timezone TEXT NOT NULL DEFAULT 'UTC',
    accounting_currency TEXT NOT NULL DEFAULT 'USD',
    data_residency_policy TEXT NOT NULL DEFAULT 'STRICT_HOME_REGION',
    write_fencing_epoch BIGINT NOT NULL DEFAULT 1,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Developer Organization & Identity
CREATE TABLE IF NOT EXISTS developer_organizations (
    id TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    website_url TEXT,
    verification_status TEXT NOT NULL DEFAULT 'REGISTERED', -- REGISTERED, VERIFICATION_PENDING, VERIFIED, RESTRICTED, SUSPENDED
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Marketplace Applications & Versions
CREATE TABLE IF NOT EXISTS marketplace_applications (
    id TEXT PRIMARY KEY,
    developer_org_id TEXT NOT NULL REFERENCES developer_organizations(id),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    short_description TEXT NOT NULL,
    category TEXT NOT NULL, -- ACCOUNTING, PAYMENTS, GUEST_MESSAGING, REVENUE, POS, DOOR_LOCKS, AI_AGENTS
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, SECURITY_REVIEW, CONTRACT_REVIEW, APPROVED, PUBLISHED, PAUSED, REVOKED
    pricing_model TEXT NOT NULL DEFAULT 'FREE', -- FREE, FLAT_MONTHLY, USAGE_BASED, ENTERPRISE
    published_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace_app_versions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    version_number TEXT NOT NULL,
    requested_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
    requested_events JSONB NOT NULL DEFAULT '[]'::jsonb,
    redirect_uris JSONB NOT NULL DEFAULT '[]'::jsonb,
    data_purpose TEXT NOT NULL,
    data_region_boundary TEXT NOT NULL DEFAULT 'GLOBAL',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(app_id, version_number)
);

-- 4. Tenant App Installations & Consent Grants
CREATE TABLE IF NOT EXISTS app_installations (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    version_id TEXT NOT NULL REFERENCES marketplace_app_versions(id),
    approved_properties JSONB NOT NULL DEFAULT '["ALL"]'::jsonb,
    approved_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, CONSENT_REQUIRED, SUSPENDED, REVOKED
    installed_by TEXT NOT NULL,
    installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    revocation_reason TEXT
);

-- 5. OAuth Clients & Token Registry
CREATE TABLE IF NOT EXISTS oauth_clients (
    client_id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    client_secret_hash TEXT NOT NULL,
    client_type TEXT NOT NULL DEFAULT 'CONFIDENTIAL', -- PUBLIC, CONFIDENTIAL
    redirect_uris JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS oauth_tokens (
    token_id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES oauth_clients(client_id),
    installation_id TEXT REFERENCES app_installations(id),
    organization_id TEXT NOT NULL,
    property_id TEXT,
    token_type TEXT NOT NULL DEFAULT 'BEARER',
    scopes JSONB NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    refresh_token_hash TEXT,
    refresh_token_family TEXT,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Durable Webhooks & Deliveries
CREATE TABLE IF NOT EXISTS webhook_subscriptions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    organization_id TEXT NOT NULL,
    property_id TEXT,
    target_url TEXT NOT NULL,
    secret_key_hash TEXT NOT NULL,
    subscribed_events JSONB NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_delivery_attempts (
    id TEXT PRIMARY KEY,
    subscription_id TEXT NOT NULL REFERENCES webhook_subscriptions(id),
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    attempt_number INT NOT NULL,
    http_status INT,
    latency_ms INT,
    status TEXT NOT NULL, -- DELIVERED, RETRYING, DEAD_LETTER
    error_message TEXT,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. International FX Rates & Financial Records
CREATE TABLE IF NOT EXISTS currency_exchange_rates (
    id TEXT PRIMARY KEY,
    source_currency TEXT NOT NULL,
    target_currency TEXT NOT NULL,
    exchange_rate NUMERIC(14, 6) NOT NULL,
    source_provider TEXT NOT NULL, -- ECB, OANDA, FIXED
    effective_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(source_currency, target_currency, effective_date)
);

-- 8. Hotel Hardware Adapters
CREATE TABLE IF NOT EXISTS hardware_devices (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    device_type TEXT NOT NULL, -- DOOR_LOCK_ENCODER, RECEIPT_PRINTER, PAYMENT_TERMINAL, CASH_DRAWER
    manufacturer TEXT NOT NULL,
    model_name TEXT NOT NULL,
    local_bridge_id TEXT,
    connection_status TEXT NOT NULL DEFAULT 'NOT_CONFIGURED',
    last_heartbeat_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. AI Agent Extensions Registry
CREATE TABLE IF NOT EXISTS ai_agent_extensions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    agent_name TEXT NOT NULL,
    llm_provider TEXT NOT NULL,
    allowed_tools JSONB NOT NULL DEFAULT '[]'::jsonb,
    requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
    data_processing_region TEXT NOT NULL DEFAULT 'EU',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Partner Certification Center
CREATE TABLE IF NOT EXISTS partner_certifications (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    certification_category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'APPLICATION_SUBMITTED', -- APPLICATION_SUBMITTED, SECURITY_REVIEW, CONTRACT_TESTING, APPROVED, REJECTED
    total_contract_tests INT NOT NULL DEFAULT 0,
    passed_contract_tests INT NOT NULL DEFAULT 0,
    certified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for tenant isolation and query performance
CREATE INDEX IF NOT EXISTS idx_property_home_regions_org ON property_home_regions(organization_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_apps_category ON marketplace_applications(category);
CREATE INDEX IF NOT EXISTS idx_marketplace_apps_status ON marketplace_applications(status);
CREATE INDEX IF NOT EXISTS idx_app_installations_org ON app_installations(organization_id);
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_client ON oauth_tokens(client_id);
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_org ON oauth_tokens(organization_id);
CREATE INDEX IF NOT EXISTS idx_webhook_subs_app ON webhook_subscriptions(app_id);
CREATE INDEX IF NOT EXISTS idx_currency_fx_lookup ON currency_exchange_rates(source_currency, target_currency, effective_date);
CREATE INDEX IF NOT EXISTS idx_hardware_devices_property ON hardware_devices(property_id);
