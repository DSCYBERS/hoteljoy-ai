-- ============================================================================
-- Phase 12: Global Guest Experience Cloud, Contactless Check-In & AI Concierge
-- Migration
-- ============================================================================

-- 1. Guest Portal Identity & Authentication
CREATE TABLE IF NOT EXISTS guest_portal_identities (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  passkey_credential_id TEXT,
  full_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'SUSPENDED', 'REVOKED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Secure Invitation & Claiming
CREATE TABLE IF NOT EXISTS guest_reservation_invitations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'REDEEMED', 'EXPIRED', 'REVOKED'
  redeemed_by_guest_id TEXT REFERENCES guest_portal_identities(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_stay_access_grants (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL,
  guest_id TEXT NOT NULL REFERENCES guest_portal_identities(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'PRIMARY_BOOKER', -- 'PRIMARY_BOOKER', 'ACCOMPANYING_GUEST'
  permissions JSONB NOT NULL DEFAULT '["VIEW_STAY", "SUBMIT_PREARRIVAL", "REQUEST_SERVICE"]'::jsonb,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'REVOKED', 'EXPIRED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Digital Pre-Arrival & Identity Evidence
CREATE TABLE IF NOT EXISTS guest_prearrival_submissions (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  estimated_arrival_time TEXT,
  vehicle_registration TEXT,
  dietary_preferences TEXT,
  special_requests TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_identity_evidence_records (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL, -- 'PASSPORT', 'NATIONAL_ID', 'DRIVERS_LICENSE'
  document_number_hash TEXT NOT NULL,
  encrypted_blob_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- 'PENDING_REVIEW', 'APPROVED', 'REJECTED'
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  retention_expiry_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Check-in Eligibility Snapshots
CREATE TABLE IF NOT EXISTS guest_checkin_eligibility_snapshots (
  id TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL,
  status TEXT NOT NULL, -- 'NOT_ELIGIBLE', 'AWAITING_GUEST_INFORMATION', 'AWAITING_ID_VERIFICATION', 'AWAITING_PAYMENT', 'AWAITING_ROOM', 'AWAITING_STAFF_APPROVAL', 'ELIGIBLE', 'CHECKED_IN', 'BLOCKED'
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  snapshot_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Digital Room Keys
CREATE TABLE IF NOT EXISTS guest_digital_key_credentials (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  lock_vendor TEXT NOT NULL, -- 'ASSA_ABLOY', 'SALTO', 'DORMAKABA', 'UNSUPPORTED'
  key_state TEXT NOT NULL DEFAULT 'ISSUED', -- 'UNAVAILABLE', 'PROVISIONING', 'ISSUED', 'ACTIVE', 'EXPIRED', 'REVOKED', 'FAILED'
  valid_from TIMESTAMPTZ NOT NULL,
  valid_to TIMESTAMPTZ NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- 6. Unified Service Catalog & Orders
CREATE TABLE IF NOT EXISTS guest_service_catalog_items (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL,
  category TEXT NOT NULL, -- 'ROOM_SERVICE', 'HOUSEKEEPING', 'SPA', 'TRANSPORT', 'AMENITIES'
  name TEXT NOT NULL,
  description TEXT,
  price_cents BIGINT NOT NULL DEFAULT 0,
  tax_rate_bps INTEGER NOT NULL DEFAULT 1000, -- 10.00%
  fulfillment_dept TEXT NOT NULL, -- 'KITCHEN', 'HOUSEKEEPING', 'MAINTENANCE', 'CONCIERGE'
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_service_requests (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL', -- 'LOW', 'NORMAL', 'HIGH', 'URGENT'
  status TEXT NOT NULL DEFAULT 'SUBMITTED', -- 'SUBMITTED', 'ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'FULFILLED', 'CANCELLED', 'REJECTED'
  assigned_staff TEXT,
  sla_deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 7. Omnichannel Messaging Hub
CREATE TABLE IF NOT EXISTS guest_conversations (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'IN_APP', -- 'IN_APP', 'WHATSAPP', 'SMS'
  status TEXT NOT NULL DEFAULT 'OPEN', -- 'OPEN', 'PENDING_STAFF', 'RESOLVED', 'CLOSED'
  assigned_department TEXT NOT NULL DEFAULT 'FRONT_DESK',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES guest_conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL, -- 'GUEST', 'STAFF', 'AI_CONCIERGE', 'SYSTEM'
  sender_id TEXT NOT NULL,
  content TEXT NOT NULL,
  is_internal_note BOOLEAN NOT NULL DEFAULT FALSE, -- Internal staff notes segregated
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Express Checkout & Folio
CREATE TABLE IF NOT EXISTS guest_checkout_requests (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'REQUESTED', -- 'REQUESTED', 'VALIDATING', 'AWAITING_PAYMENT', 'READY_FOR_CHECKOUT', 'CHECKED_OUT', 'BLOCKED'
  folio_balance_cents BIGINT NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 9. Guest Preferences & Consent
CREATE TABLE IF NOT EXISTS guest_preferences_consent (
  id TEXT PRIMARY KEY,
  guest_id TEXT NOT NULL REFERENCES guest_portal_identities(id) ON DELETE CASCADE,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  preferred_communication_channel TEXT NOT NULL DEFAULT 'IN_APP',
  room_comfort_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_operational BOOLEAN NOT NULL DEFAULT TRUE,
  consent_marketing BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Feedback & Experience Recovery
CREATE TABLE IF NOT EXISTS guest_feedback_reviews (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  rating_score INTEGER NOT NULL CHECK (rating_score BETWEEN 1 AND 5),
  feedback_text TEXT,
  category TEXT NOT NULL DEFAULT 'OVERALL_STAY',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_experience_recovery_cases (
  id TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL,
  issue_category TEXT NOT NULL, -- 'ROOM_UNREADY', 'SERVICE_DELAY', 'MAINTENANCE_FAILURE', 'NOISE', 'BILLING_DISPUTE'
  status TEXT NOT NULL DEFAULT 'DETECTED', -- 'DETECTED', 'ASSIGNED', 'INVESTIGATING', 'RESPONSE_PROPOSED', 'APPROVED', 'RESOLVED'
  proposed_compensation_cents BIGINT NOT NULL DEFAULT 0,
  approved_by_manager TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
