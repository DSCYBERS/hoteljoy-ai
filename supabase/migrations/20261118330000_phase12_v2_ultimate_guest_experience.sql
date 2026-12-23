-- ============================================================================
-- Phase 12 V2 Ultimate: Global Guest Super App, AI Concierge Network & Intelligent Experience
-- Migration: 20261118330000_phase12_v2_ultimate_guest_experience.sql
-- ============================================================================

-- 1. Guest Identity Trust Nodes & Identity Graph
CREATE TABLE IF NOT EXISTS guest_identity_trust_nodes (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  guest_portal_id TEXT,
  crm_profile_id TEXT,
  node_type TEXT NOT NULL, -- 'GUEST_PORTAL_ACCOUNT', 'CRM_GUEST_PROFILE', 'PRIMARY_BOOKER', 'ACCOMPANYING_GUEST', 'CORPORATE_TRAVELER', 'GROUP_ORGANIZER', 'AUTHORIZED_PAYER'
  trust_level TEXT NOT NULL DEFAULT 'UNVERIFIED', -- 'UNVERIFIED', 'CHALLENGE_PENDING', 'VERIFIED', 'SUSPENDED'
  identifier TEXT NOT NULL, -- email, phone, corporate_id, etc.
  display_name TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Delegated Access Grants & Multi-Guest Permissions
CREATE TABLE IF NOT EXISTS guest_delegated_access_grants (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL,
  granter_node_id TEXT NOT NULL REFERENCES guest_identity_trust_nodes(id) ON DELETE CASCADE,
  grantee_node_id TEXT NOT NULL REFERENCES guest_identity_trust_nodes(id) ON DELETE CASCADE,
  grantee_role TEXT NOT NULL DEFAULT 'ACCOMPANYING_GUEST', -- 'ACCOMPANYING_GUEST', 'FAMILY_MEMBER', 'CORPORATE_TRAVELER', 'GROUP_ORGANIZER', 'AUTHORIZED_PAYER'
  scopes JSONB NOT NULL DEFAULT '["REQUEST_KEY", "ORDER_SERVICES", "VIEW_RESERVATION"]'::jsonb,
  max_spend_allowance_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'REVOKED', 'EXPIRED'
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Guest Journey Projections & Event Stream
CREATE TABLE IF NOT EXISTS guest_journey_projections (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL UNIQUE,
  primary_guest_node_id TEXT NOT NULL REFERENCES guest_identity_trust_nodes(id) ON DELETE CASCADE,
  current_stage TEXT NOT NULL DEFAULT 'BOOKING_CONFIRMED', -- 'BOOKING_CONFIRMED', 'PRE_ARRIVAL', 'IDENTITY_PENDING', 'CHECK_IN_PENDING', 'IN_HOUSE', 'CHECKOUT_REQUESTED', 'CHECKED_OUT', 'POST_STAY'
  blockers JSONB NOT NULL DEFAULT '[]'::jsonb,
  timeline_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Predictive Arrival Readiness Assessments
CREATE TABLE IF NOT EXISTS arrival_readiness_assessments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL UNIQUE,
  room_id TEXT,
  status TEXT NOT NULL DEFAULT 'ON_TRACK', -- 'READY_FOR_CHECKIN', 'ON_TRACK', 'AT_RISK'
  guest_eta TIMESTAMPTZ,
  estimated_clean_time TIMESTAMPTZ,
  risk_factors JSONB NOT NULL DEFAULT '[]'::jsonb,
  alternative_clean_rooms JSONB NOT NULL DEFAULT '[]'::jsonb,
  mitigation_action_taken TEXT,
  assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Service Commerce Quotes (2-Step Flow)
CREATE TABLE IF NOT EXISTS service_commerce_quotes (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL,
  requested_by_node_id TEXT NOT NULL REFERENCES guest_identity_trust_nodes(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL, -- 'ROOM_SERVICE', 'SPA', 'TRANSPORT', 'AMENITY'
  items JSONB NOT NULL,
  subtotal_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  hold_expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'CONFIRMED', 'EXPIRED', 'CANCELLED'
  confirmed_at TIMESTAMPTZ,
  pos_order_id TEXT,
  folio_transaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Multi-Department Service Workflow Steps
CREATE TABLE IF NOT EXISTS service_workflow_steps (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  quote_id TEXT NOT NULL REFERENCES service_commerce_quotes(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL,
  department TEXT NOT NULL, -- 'CONCIERGE', 'HOUSEKEEPING', 'KITCHEN', 'FRONT_DESK', 'MAINTENANCE'
  action_description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED', 'CANCELLED'
  sla_minutes INTEGER NOT NULL DEFAULT 30,
  assigned_staff_id TEXT,
  completed_at TIMESTAMPTZ,
  blocker_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. AI Concierge Sessions & Confirmation Engine
CREATE TABLE IF NOT EXISTS concierge_agent_sessions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL,
  guest_node_id TEXT NOT NULL REFERENCES guest_identity_trust_nodes(id) ON DELETE CASCADE,
  active_assistant TEXT NOT NULL DEFAULT 'Supervisor', -- 'Supervisor', 'ArrivalAssistant', 'DiningAssistant', 'SupportRecovery', 'CheckoutAssistant'
  sentiment_score REAL NOT NULL DEFAULT 0.0,
  is_human_handoff BOOLEAN NOT NULL DEFAULT FALSE,
  handoff_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS concierge_action_confirmations (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES concierge_agent_sessions(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL, -- 'ORDER_SERVICE', 'EXTEND_CHECKOUT', 'REPORT_DEFECT', 'BOOK_AMENITY'
  summary TEXT NOT NULL,
  cost_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  action_payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'CONFIRMED', 'REJECTED', 'EXPIRED'
  expires_at TIMESTAMPTZ NOT NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Omnichannel Messages V2 & Delivery State Machine
CREATE TABLE IF NOT EXISTS omnichannel_messages_v2 (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT,
  guest_node_id TEXT REFERENCES guest_identity_trust_nodes(id) ON DELETE SET NULL,
  channel TEXT NOT NULL, -- 'WHATSAPP', 'SMS', 'IN_APP', 'EMAIL'
  direction TEXT NOT NULL, -- 'INBOUND', 'OUTBOUND'
  body TEXT NOT NULL,
  template_id TEXT,
  template_params JSONB,
  is_within_24h_window BOOLEAN NOT NULL DEFAULT TRUE,
  delivery_state TEXT NOT NULL DEFAULT 'QUEUED', -- 'DRAFT', 'QUEUED', 'PROVIDER_SUBMITTING', 'PROVIDER_ACCEPTED', 'SENT', 'DELIVERED', 'READ_WHERE_SUPPORTED', 'FAILED', 'CANCELLED'
  failure_reason TEXT,
  fallback_dispatched_id TEXT,
  is_internal_staff_note BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Guest Privacy Vault, Consent & Erasure Ledger
CREATE TABLE IF NOT EXISTS guest_privacy_vault_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  guest_node_id TEXT NOT NULL REFERENCES guest_identity_trust_nodes(id) ON DELETE CASCADE,
  consent_essential BOOLEAN NOT NULL DEFAULT TRUE,
  consent_marketing BOOLEAN NOT NULL DEFAULT FALSE,
  consent_analytics BOOLEAN NOT NULL DEFAULT FALSE,
  consent_third_party BOOLEAN NOT NULL DEFAULT FALSE,
  erasure_requested_at TIMESTAMPTZ,
  erasure_status TEXT, -- 'PENDING_REVIEW', 'BLOCKED_ACTIVE_STAY', 'EXECUTED', 'REJECTED'
  erasure_resolution_notes TEXT,
  last_consent_change_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_privacy_audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  guest_node_id TEXT NOT NULL,
  action TEXT NOT NULL, -- 'CONSENT_UPDATED', 'ERASURE_REQUESTED', 'ERASURE_EXECUTED', 'DATA_EXPORTED'
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  actor_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-throughput queries
CREATE INDEX IF NOT EXISTS idx_v2_identity_trust_lookup ON guest_identity_trust_nodes(tenant_id, identifier);
CREATE INDEX IF NOT EXISTS idx_v2_delegated_reservation ON guest_delegated_access_grants(tenant_id, reservation_id, status);
CREATE INDEX IF NOT EXISTS idx_v2_journey_res ON guest_journey_projections(tenant_id, reservation_id);
CREATE INDEX IF NOT EXISTS idx_v2_readiness_res ON arrival_readiness_assessments(tenant_id, reservation_id);
CREATE INDEX IF NOT EXISTS idx_v2_quotes_res ON service_commerce_quotes(tenant_id, reservation_id, status);
CREATE INDEX IF NOT EXISTS idx_v2_workflow_quote ON service_workflow_steps(tenant_id, quote_id, status);
CREATE INDEX IF NOT EXISTS idx_v2_messages_res ON omnichannel_messages_v2(tenant_id, reservation_id, delivery_state);
