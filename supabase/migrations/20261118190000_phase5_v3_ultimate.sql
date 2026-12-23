-- ============================================================================
-- AI HOTEL OS — PHASE 5 ULTIMATE V3 MIGRATIONS
-- Global Hospitality Commerce, Multi-Property SaaS & AI Growth Infrastructure
-- ============================================================================

-- 1. Chain Itineraries & Multi-Property Bookings
CREATE TABLE IF NOT EXISTS chain_itineraries (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  itinerary_code TEXT UNIQUE NOT NULL,
  guest_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  total_properties INTEGER NOT NULL DEFAULT 1,
  total_amount_cents BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- 'IN_PROGRESS', 'CONFIRMED', 'PARTIALLY_CONFIRMED', 'CANCELLED', 'FAILED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS itinerary_reservations (
  id TEXT PRIMARY KEY,
  itinerary_id TEXT NOT NULL REFERENCES chain_itineraries(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL,
  reservation_id TEXT,
  confirmation_number TEXT,
  room_type_id TEXT NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  amount_cents BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'CONFIRMED', 'FAILED', 'CANCELLED'
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. A/B Testing & Funnel Intelligence
CREATE TABLE IF NOT EXISTS conversion_funnel_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  event_type TEXT NOT NULL, -- 'PROPERTY_VIEWED', 'DATES_SELECTED', 'AVAILABILITY_SEARCHED', 'ROOM_SELECTED', 'RATE_SELECTED', 'CHECKOUT_STARTED', 'CHECKOUT_VALIDATION_FAILED', 'BOOKING_CONFIRMED', 'CHECKOUT_ABANDONED'
  session_id TEXT NOT NULL,
  device_type TEXT NOT NULL DEFAULT 'DESKTOP', -- 'DESKTOP', 'MOBILE', 'TABLET'
  channel TEXT NOT NULL DEFAULT 'DIRECT_WEBSITE',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ab_experiments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  property_id TEXT,
  name TEXT NOT NULL,
  hypothesis TEXT NOT NULL,
  primary_metric TEXT NOT NULL,
  guardrail_metric TEXT,
  variants JSONB NOT NULL, -- [{ "id": "A", "name": "Control", "traffic_weight": 0.5 }, { "id": "B", "name": "Variant", "traffic_weight": 0.5 }]
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'RUNNING', 'COMPLETED', 'TERMINATED'
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ab_experiment_exposures (
  id TEXT PRIMARY KEY,
  experiment_id TEXT NOT NULL REFERENCES ab_experiments(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  has_converted BOOLEAN NOT NULL DEFAULT FALSE,
  conversion_value_cents BIGINT DEFAULT 0,
  exposed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Loyalty 2.0 Inter-Property Settlements & Program Liabilities
CREATE TABLE IF NOT EXISTS loyalty_interproperty_settlements (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  program_id TEXT NOT NULL,
  earning_property_id TEXT NOT NULL,
  redemption_property_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  points_redeemed INTEGER NOT NULL,
  settlement_amount_cents BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SETTLED', 'DISPUTED'
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Corporate Travel Credit Exposure Ledger
CREATE TABLE IF NOT EXISTS corporate_credit_exposures (
  id TEXT PRIMARY KEY,
  corporate_account_id TEXT NOT NULL,
  reservation_id TEXT NOT NULL,
  amount_cents BIGINT NOT NULL,
  exposure_type TEXT NOT NULL, -- 'COMMITTED_RESERVATION', 'BILLED_RECEIVABLE', 'SETTLED_PAYMENT', 'RELEASED_CANCELLATION'
  effective_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Outbound Webhook Delivery Queue & Dead Letter
CREATE TABLE IF NOT EXISTS webhook_delivery_attempts (
  id TEXT PRIMARY KEY,
  webhook_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  max_attempts INTEGER NOT NULL DEFAULT 4,
  response_code INTEGER,
  response_body TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SUCCESS', 'FAILED', 'DEAD_LETTER'
  next_retry_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance & tenant isolation
CREATE INDEX IF NOT EXISTS idx_chain_itineraries_org ON chain_itineraries(organization_id);
CREATE INDEX IF NOT EXISTS idx_itinerary_reservations_itin ON itinerary_reservations(itinerary_id);
CREATE INDEX IF NOT EXISTS idx_funnel_events_prop_event ON conversion_funnel_events(property_id, event_type);
CREATE INDEX IF NOT EXISTS idx_settlements_org ON loyalty_interproperty_settlements(organization_id);
CREATE INDEX IF NOT EXISTS idx_corp_exposure_acct ON corporate_credit_exposures(corporate_account_id);
CREATE INDEX IF NOT EXISTS idx_webhook_attempts_status ON webhook_delivery_attempts(status, next_retry_at);
