-- AI HOTEL OS — PHASE 8 V4
-- Global Hospitality Integration Cloud & Enterprise Partner Platform
-- Advanced PostgreSQL / Supabase Schema Extensions

-- 1. Developer RBAC & Team Memberships
CREATE TABLE IF NOT EXISTS developer_memberships (
    id TEXT PRIMARY KEY,
    developer_org_id TEXT NOT NULL REFERENCES developer_organizations(id),
    user_id TEXT NOT NULL,
    user_email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'ENGINEER', -- OWNER, ADMIN, ENGINEER, SECURITY_CONTACT, BILLING_MANAGER, VIEWER
    mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    joined_at TIMESTAMPTZ,
    UNIQUE(developer_org_id, user_id)
);

-- 2. Scoped App Installation Properties & Permission Grants
CREATE TABLE IF NOT EXISTS app_installation_properties (
    id TEXT PRIMARY KEY,
    installation_id TEXT NOT NULL REFERENCES app_installations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(installation_id, property_id)
);

CREATE TABLE IF NOT EXISTS app_permission_grants (
    id TEXT PRIMARY KEY,
    installation_id TEXT NOT NULL REFERENCES app_installations(id) ON DELETE CASCADE,
    scope TEXT NOT NULL,
    granted_by TEXT NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(installation_id, scope)
);

-- 3. CloudEvents 1.0 Delivery Records
CREATE TABLE IF NOT EXISTS cloudevent_deliveries (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    spec_version TEXT NOT NULL DEFAULT '1.0',
    source_uri TEXT NOT NULL,
    event_type TEXT NOT NULL,
    subscription_id TEXT NOT NULL REFERENCES webhook_subscriptions(id),
    signature_hash TEXT NOT NULL,
    attempt_count INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DELIVERED', -- PENDING, QUEUED, SENDING, DELIVERED, RETRY_SCHEDULED, DEAD_LETTERED
    payload JSONB NOT NULL,
    last_error TEXT,
    dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Hardware Gateway Commands & Physical Safety Records
CREATE TABLE IF NOT EXISTS hardware_commands (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL REFERENCES hardware_devices(id),
    property_id TEXT NOT NULL,
    command_type TEXT NOT NULL, -- ENCODE_KEYCARD, POP_CASH_DRAWER, PRINT_RECEIPT, CUT_PAPER
    stay_id TEXT,
    room_number TEXT,
    guest_name TEXT,
    valid_from TIMESTAMPTZ,
    valid_to TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'PENDING', -- PENDING, SENT, ACKNOWLEDGED, REJECTED, TIMED_OUT
    response_payload JSONB,
    issued_by TEXT NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ
);

-- 5. Multi-Ledger Financial Isolation
CREATE TABLE IF NOT EXISTS partner_settlement_ledgers (
    id TEXT PRIMARY KEY,
    ledger_type TEXT NOT NULL, -- HOTEL_GUEST_REVENUE, HOTEL_BOOKING_REVENUE, PLATFORM_SAAS_REVENUE, MARKETPLACE_APP_REVENUE, PARTNER_SETTLEMENT
    organization_id TEXT NOT NULL,
    developer_org_id TEXT,
    amount_cents BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    fx_rate NUMERIC(14, 6) NOT NULL DEFAULT 1.0,
    fx_source TEXT NOT NULL DEFAULT 'PARITY',
    reference_id TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. AI Agent Execution Budgets & Audit Controls
CREATE TABLE IF NOT EXISTS ai_tool_execution_budgets (
    agent_id TEXT PRIMARY KEY REFERENCES ai_agent_extensions(id),
    max_steps_per_turn INT NOT NULL DEFAULT 5,
    timeout_seconds INT NOT NULL DEFAULT 15,
    daily_invocation_cap INT NOT NULL DEFAULT 500,
    human_approval_required_for_finance BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance and isolation
CREATE INDEX IF NOT EXISTS idx_dev_memberships_user ON developer_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_app_inst_props ON app_installation_properties(property_id);
CREATE INDEX IF NOT EXISTS idx_cloudevents_sub ON cloudevent_deliveries(subscription_id);
CREATE INDEX IF NOT EXISTS idx_hardware_commands_dev ON hardware_commands(device_id);
CREATE INDEX IF NOT EXISTS idx_settlement_ledgers_type ON partner_settlement_ledgers(ledger_type);
