-- ============================================================================
-- Phase 18: Global Hospitality App Marketplace, Developer Ecosystem & Partner Network
-- Migration: 20261118430000_phase18_marketplace_developer_ecosystem.sql
-- ============================================================================

-- 1. Developer Organizations & Verified Publishers
CREATE TABLE IF NOT EXISTS public.marketplace_publishers (
    id TEXT PRIMARY KEY,
    legal_name TEXT NOT NULL,
    publisher_class TEXT NOT NULL CHECK (publisher_class IN (
        'INDEPENDENT_DEVELOPER', 'SOFTWARE_COMPANY', 'HOTEL_TECHNOLOGY_VENDOR',
        'APP_INTEGRATION_PROVIDER', 'IMPLEMENTATION_PARTNER', 'APP_DISTRIBUTOR_WHERE_APPROVED'
    )),
    status TEXT NOT NULL DEFAULT 'APPLICATION_RECEIVED' CHECK (status IN (
        'APPLICATION_RECEIVED', 'IDENTITY_REVIEW', 'DOCUMENTS_PENDING',
        'VERIFIED', 'DEVELOPER_ACCESS_ACTIVE', 'RESTRICTED', 'SUSPENDED', 'TERMINATED'
    )),
    contact_email TEXT NOT NULL,
    mfa_enforced BOOLEAN NOT NULL DEFAULT TRUE,
    agreements_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    agreements_version TEXT,
    agreements_accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.marketplace_publisher_members (
    id TEXT PRIMARY KEY,
    publisher_id TEXT NOT NULL REFERENCES public.marketplace_publishers(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('OWNER', 'TECH_ADMIN', 'FINANCE_ADMIN', 'DEVELOPER')),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'REVOKED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Applications & Versioned Manifests
CREATE TABLE IF NOT EXISTS public.marketplace_apps (
    id TEXT PRIMARY KEY,
    publisher_id TEXT NOT NULL REFERENCES public.marketplace_publishers(id) ON DELETE CASCADE,
    app_type TEXT NOT NULL CHECK (app_type IN (
        'EXTERNAL_SAAS_CONNECTOR', 'EMBEDDED_HOTEL_ADMIN_APP', 'REPORTING_EXTENSION',
        'GUEST_EXPERIENCE_EXTENSION', 'WORKFORCE_EXTENSION', 'POS_INTEGRATION',
        'FINANCE_INTEGRATION', 'SMART_PROPERTY_ADAPTER'
    )),
    display_name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'SUSPENDED', 'RETIRED')),
    latest_approved_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.marketplace_app_versions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES public.marketplace_apps(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
        'DRAFT', 'VALIDATING', 'CONTRACT_TESTING', 'SECURITY_REVIEW',
        'PRIVACY_REVIEW', 'APPROVED', 'PUBLISHED', 'DEPRECATED', 'SUSPENDED', 'RETIRED'
    )),
    manifest_json JSONB NOT NULL,
    submitted_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(app_id, version)
);

CREATE TABLE IF NOT EXISTS public.marketplace_app_submissions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES public.marketplace_apps(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN (
        'SUBMITTED', 'TECHNICAL_REVIEW', 'SECURITY_REVIEW', 'PRIVACY_REVIEW',
        'CHANGES_REQUESTED', 'APPROVED', 'REJECTED'
    )),
    reviewer_id TEXT,
    findings_json JSONB DEFAULT '[]'::jsonb,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. App Installations & 17-State Saga
CREATE TABLE IF NOT EXISTS public.marketplace_app_installations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_scope TEXT[] NOT NULL DEFAULT '{}',
    app_id TEXT NOT NULL REFERENCES public.marketplace_apps(id) ON DELETE CASCADE,
    installed_version TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN (
        'REQUESTED', 'ELIGIBILITY_REVIEW', 'PERMISSIONS_REVIEW',
        'CUSTOMER_APPROVAL_REQUIRED', 'APPROVED', 'INSTALLING',
        'OAUTH_AUTHORIZATION_REQUIRED', 'CONFIGURATION_REQUIRED',
        'CONNECTION_TESTING', 'ACTIVE', 'DEGRADED', 'SUSPENDED',
        'REMOVAL_REQUESTED', 'REVOKING', 'REMOVED',
        'RECONCILIATION_REQUIRED', 'FAILED'
    )),
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Scoped OAuth Grants
CREATE TABLE IF NOT EXISTS public.marketplace_oauth_grants (
    id TEXT PRIMARY KEY,
    installation_id TEXT NOT NULL REFERENCES public.marketplace_app_installations(id) ON DELETE CASCADE,
    tenant_id TEXT NOT NULL,
    property_scope TEXT[] NOT NULL DEFAULT '{}',
    approved_scopes TEXT[] NOT NULL DEFAULT '{}',
    access_token_hash TEXT NOT NULL,
    refresh_token_hash TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Extension UI Registrations
CREATE TABLE IF NOT EXISTS public.marketplace_extension_points (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES public.marketplace_apps(id) ON DELETE CASCADE,
    target_surface TEXT NOT NULL CHECK (target_surface IN ('HOTEL_DASHBOARD_CARD', 'REPORTS_PANEL', 'GUEST_SERVICE_DRAWER')),
    iframe_url TEXT NOT NULL,
    allowed_origins TEXT[] NOT NULL DEFAULT '{}',
    sandbox_policy TEXT NOT NULL DEFAULT 'allow-scripts allow-forms allow-same-origin',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Webhooks & Subscriptions
CREATE TABLE IF NOT EXISTS public.marketplace_webhook_subscriptions (
    id TEXT PRIMARY KEY,
    installation_id TEXT NOT NULL REFERENCES public.marketplace_app_installations(id) ON DELETE CASCADE,
    event_types TEXT[] NOT NULL DEFAULT '{}',
    endpoint_url TEXT NOT NULL,
    secret_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'FAILED', 'REVOKED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Marketplace Commerce & Revenue Share Subledger
CREATE TABLE IF NOT EXISTS public.marketplace_app_subscriptions (
    id TEXT PRIMARY KEY,
    installation_id TEXT NOT NULL REFERENCES public.marketplace_app_installations(id) ON DELETE CASCADE,
    plan_type TEXT NOT NULL CHECK (plan_type IN ('FREE', 'FREE_WITH_LIMITS', 'MONTHLY_SUBSCRIPTION', 'PER_ROOM_SUBSCRIPTION', 'USAGE_BASED')),
    billing_frequency TEXT NOT NULL DEFAULT 'MONTHLY' CHECK (billing_frequency IN ('MONTHLY', 'ANNUAL')),
    amount_minor BIGINT NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAST_DUE', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.marketplace_developer_settlements (
    id TEXT PRIMARY KEY,
    publisher_id TEXT NOT NULL REFERENCES public.marketplace_publishers(id) ON DELETE CASCADE,
    app_id TEXT NOT NULL REFERENCES public.marketplace_apps(id) ON DELETE CASCADE,
    gross_charge_minor BIGINT NOT NULL,
    platform_commission_minor BIGINT NOT NULL,
    developer_payable_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'ACCRUED_PENDING_COLLECTION' CHECK (status IN (
        'ACCRUED_PENDING_COLLECTION', 'ELIGIBLE_FOR_SETTLEMENT',
        'DISBURSEMENT_QUEUED', 'PAID_VERIFIED', 'CHARGEBACK_ADJUSTED'
    )),
    payout_approved_by TEXT,
    payout_approved_at TIMESTAMPTZ,
    payout_reference TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. App Reviews & Verified Ratings
CREATE TABLE IF NOT EXISTS public.marketplace_app_reviews (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES public.marketplace_apps(id) ON DELETE CASCADE,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    reviewer_user_id TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    verified_install BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('PUBLISHED', 'UNDER_REVIEW', 'MODERATED_FLAGGED', 'REMOVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Emergency Suspensions
CREATE TABLE IF NOT EXISTS public.marketplace_app_suspensions (
    id TEXT PRIMARY KEY,
    target_type TEXT NOT NULL CHECK (target_type IN ('VERSION', 'APP', 'PUBLISHER', 'TENANT_GRANT')),
    target_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    suspended_by TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Audit Ledger
CREATE TABLE IF NOT EXISTS public.marketplace_audit_events (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_marketplace_apps_pub ON public.marketplace_apps(publisher_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_app_versions_app ON public.marketplace_app_versions(app_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_installations_tenant ON public.marketplace_app_installations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_oauth_grants_install ON public.marketplace_oauth_grants(installation_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_settlements_pub ON public.marketplace_developer_settlements(publisher_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_suspensions_target ON public.marketplace_app_suspensions(target_type, target_id);
