-- ============================================================================
-- AI Hotel OS — Smart Room QR & Digital Guest Concierge Schema (Neon PostgreSQL)
-- Idempotent migration: safe to re-run
-- ============================================================================

-- 1. Multi-Property Anchor (synced from hotel_settings on first read if absent)
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL DEFAULT 'default_org',
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  legal_name TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  currency TEXT NOT NULL DEFAULT 'INR',
  country_code TEXT NOT NULL DEFAULT 'IN',
  address TEXT DEFAULT '',
  city TEXT,
  state TEXT,
  postal_code TEXT,
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  phone TEXT,
  support_email TEXT,
  check_in_time TIME NOT NULL DEFAULT '14:00',
  check_out_time TIME NOT NULL DEFAULT '11:00',
  branding JSONB NOT NULL DEFAULT '{"primaryColor":"#102923","accentColor":"#c79b4b","welcomeTitle":"Welcome to your room"}'::jsonb,
  settings JSONB NOT NULL DEFAULT '{"qr_concierge_enabled":true,"allow_room_charge":true,"allow_pay_now":true,"default_language":"en"}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_properties_org ON public.properties(organization_id);

-- 2. Unique Room QR Codes & Scan Audit Logs
CREATE TABLE IF NOT EXISTS public.room_qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id UUID NOT NULL,
  room_number TEXT NOT NULL,
  public_code TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL UNIQUE,
  pin_hash TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ROTATED', 'REVOKED', 'DISABLED')),
  label TEXT,
  scan_count BIGINT NOT NULL DEFAULT 0,
  last_scanned_at TIMESTAMPTZ,
  rotated_from_id UUID,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_room_qr_one_active_per_room
  ON public.room_qr_codes(room_id) WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_room_qr_property ON public.room_qr_codes(property_id, status);

CREATE TABLE IF NOT EXISTS public.room_qr_scan_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id UUID NOT NULL,
  qr_code_id UUID NOT NULL REFERENCES public.room_qr_codes(id) ON DELETE CASCADE,
  reservation_id UUID,
  user_agent TEXT,
  ip_hash TEXT,
  auth_outcome TEXT NOT NULL CHECK (auth_outcome IN ('PREVIEW', 'VERIFIED', 'FAILED_VERIFY', 'EXPIRED_STAY', 'REVOKED')),
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_room_qr_scans_prop ON public.room_qr_scan_logs(property_id, scanned_at DESC);

CREATE TABLE IF NOT EXISTS public.qr_verify_rate_limits (
  id TEXT PRIMARY KEY, -- `${qr_code_id}:${ip_hash}`
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Stay-Bound Guest Access Sessions
CREATE TABLE IF NOT EXISTS public.guest_access_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  reservation_id UUID NOT NULL,
  guest_id UUID NOT NULL,
  room_id UUID NOT NULL,
  room_number TEXT NOT NULL,
  qr_code_id UUID NOT NULL REFERENCES public.room_qr_codes(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  verification_method TEXT NOT NULL CHECK (verification_method IN ('LAST_NAME', 'BOOKING_REF', 'ROOM_PIN', 'STAFF_ASSISTED')),
  preferred_language TEXT NOT NULL DEFAULT 'en',
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_guest_sessions_res ON public.guest_access_sessions(reservation_id, is_active);
CREATE INDEX IF NOT EXISTS idx_guest_sessions_room ON public.guest_access_sessions(room_id, is_active);

-- 4. Property Wi-Fi Profiles (Password Encrypted at Rest with AES-256-GCM)
CREATE TABLE IF NOT EXISTS public.property_wifi_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  ssid TEXT NOT NULL,
  security_type TEXT NOT NULL DEFAULT 'WPA' CHECK (security_type IN ('WPA', 'WPA2', 'WPA3', 'NOPASS', 'CAPTIVE_PORTAL')),
  encrypted_password TEXT,
  captive_portal_url TEXT,
  instructions TEXT,
  bandwidth_mbps INTEGER,
  floor_scope INTEGER[] NOT NULL DEFAULT '{}',
  room_type_scope UUID[] NOT NULL DEFAULT '{}',
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wifi_profiles_prop ON public.property_wifi_profiles(property_id, is_active);

-- 5. Hotel Facilities & Experiences
CREATE TABLE IF NOT EXISTS public.property_facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'AMENITY' CHECK (category IN ('POOL', 'SPA', 'GYM', 'DINING', 'SHUTTLE', 'CONCIERGE', 'BUSINESS', 'AMENITY')),
  description TEXT,
  location_text TEXT,
  open_time TEXT,
  close_time TEXT,
  booking_required BOOLEAN NOT NULL DEFAULT false,
  price_cents BIGINT NOT NULL DEFAULT 0,
  image_url TEXT,
  rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_facilities_prop ON public.property_facilities(property_id, is_active, sort_order);

-- 6. Nearby Attractions & Local Intelligence with Verified Distances
CREATE TABLE IF NOT EXISTS public.nearby_attractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('LANDMARK', 'DINING', 'SHOPPING', 'TRANSIT', 'BEACH_NATURE', 'HEALTHCARE', 'NIGHTLIFE', 'CULTURE')),
  description TEXT,
  address TEXT,
  latitude NUMERIC(9, 6) NOT NULL,
  longitude NUMERIC(9, 6) NOT NULL,
  distance_meters INTEGER NOT NULL DEFAULT 0,
  walk_minutes INTEGER,
  drive_minutes INTEGER,
  distance_source TEXT NOT NULL DEFAULT 'HAVERSINE' CHECK (distance_source IN ('GOOGLE_DISTANCE_MATRIX', 'OSRM', 'HAVERSINE', 'ADMIN_VERIFIED')),
  distance_verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  opening_hours TEXT,
  price_tier TEXT,
  rating NUMERIC(2, 1),
  google_place_id TEXT,
  directions_url TEXT,
  image_url TEXT,
  concierge_tip TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_nearby_prop ON public.nearby_attractions(property_id, is_active, distance_meters);

-- 7. Dynamic F&B Outlets, Categories, Menu Items, Orders & KDS Tickets
CREATE TABLE IF NOT EXISTS public.pos_outlets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  outlet_type TEXT NOT NULL DEFAULT 'ROOM_SERVICE' CHECK (outlet_type IN ('RESTAURANT', 'BAR', 'CAFE', 'ROOM_SERVICE', 'BANQUET')),
  description TEXT,
  open_time TIME,
  close_time TIME,
  room_service_enabled BOOLEAN NOT NULL DEFAULT true,
  service_charge_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  gst_pct NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
  hsn_sac TEXT NOT NULL DEFAULT '996331',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pos_outlets_prop ON public.pos_outlets(property_id, is_active);

CREATE TABLE IF NOT EXISTS public.pos_menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.pos_outlets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  available_from TIME,
  available_to TIME,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pos_cats_outlet ON public.pos_menu_categories(outlet_id, display_order);

CREATE TABLE IF NOT EXISTS public.pos_menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.pos_menu_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  base_price_cents BIGINT NOT NULL CHECK (base_price_cents >= 0),
  tax_rate_pct NUMERIC(5, 2),
  dietary_tags TEXT[] NOT NULL DEFAULT '{}',
  allergens TEXT[] NOT NULL DEFAULT '{}',
  spice_level TEXT,
  prep_time_minutes INTEGER NOT NULL DEFAULT 20,
  modifiers_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  kitchen_station TEXT NOT NULL DEFAULT 'ROOM_SERVICE_PACK' CHECK (kitchen_station IN ('HOT_LINE', 'PANTRY_COLD', 'BAKERY', 'BAR', 'ROOM_SERVICE_PACK')),
  hsn_code TEXT NOT NULL DEFAULT '996331',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pos_items_cat ON public.pos_menu_items(category_id, is_available, sort_order);

CREATE TABLE IF NOT EXISTS public.pos_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.pos_outlets(id),
  order_type TEXT NOT NULL DEFAULT 'ROOM_SERVICE' CHECK (order_type IN ('DINE_IN', 'TAKEAWAY', 'ROOM_SERVICE', 'COUNTER')),
  reservation_id UUID,
  guest_id UUID,
  room_id UUID,
  room_number TEXT,
  guest_name TEXT,
  order_status TEXT NOT NULL DEFAULT 'CREATED' CHECK (order_status IN ('CREATED', 'CONFIRMED', 'SENT_TO_KITCHEN', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'SERVED', 'DELIVERED', 'CLOSED', 'CANCELLED')),
  payment_mode TEXT NOT NULL DEFAULT 'ROOM_CHARGE' CHECK (payment_mode IN ('ROOM_CHARGE', 'PAY_NOW_UPI', 'PAY_NOW_CARD', 'COMPLIMENTARY')),
  payment_status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'ROOM_CHARGED', 'REFUNDED', 'VOID')),
  subtotal_cents BIGINT NOT NULL DEFAULT 0,
  tax_cents BIGINT NOT NULL DEFAULT 0,
  service_charge_cents BIGINT NOT NULL DEFAULT 0,
  total_cents BIGINT NOT NULL DEFAULT 0,
  idempotency_key TEXT UNIQUE,
  folio_charge_id TEXT,
  payment_order_id TEXT,
  delivery_instructions TEXT,
  estimated_delivery_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pos_orders_prop ON public.pos_orders(property_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pos_orders_res ON public.pos_orders(reservation_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.pos_order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.pos_orders(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.pos_menu_items(id),
  item_name TEXT NOT NULL,
  unit_price_cents BIGINT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  modifiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  line_total_cents BIGINT NOT NULL,
  kitchen_station TEXT NOT NULL DEFAULT 'ROOM_SERVICE_PACK',
  kot_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (kot_status IN ('PENDING', 'SENT', 'PREPARING', 'READY', 'SERVED', 'CANCELLED')),
  special_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kitchen_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.pos_orders(id) ON DELETE CASCADE,
  station TEXT NOT NULL,
  ticket_number TEXT NOT NULL,
  room_number TEXT,
  status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'ACCEPTED', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED')),
  prep_time_minutes_target INTEGER NOT NULL DEFAULT 20,
  preparation_started_at TIMESTAMPTZ,
  ready_at TIMESTAMPTZ,
  dispatched_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_kitchen_tickets_prop ON public.kitchen_tickets(property_id, status, created_at DESC);

-- 8. Custom Service Requests & Department Auto-Routing
CREATE TABLE IF NOT EXISTS public.guest_service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  reservation_id UUID NOT NULL,
  guest_id UUID NOT NULL,
  room_id UUID NOT NULL,
  room_number TEXT NOT NULL,
  guest_name TEXT,
  category TEXT NOT NULL DEFAULT 'OTHER' CHECK (category IN ('HOUSEKEEPING', 'MAINTENANCE', 'CONCIERGE', 'LUGGAGE', 'WAKE_UP', 'MINIBAR', 'WIFI_IT', 'CHECKOUT', 'OTHER')),
  department TEXT NOT NULL DEFAULT 'FRONT_DESK' CHECK (department IN ('FRONT_DESK', 'HOUSEKEEPING', 'MAINTENANCE', 'KITCHEN', 'CONCIERGE', 'BELL_DESK', 'IT_WIFI')),
  routing_source TEXT NOT NULL DEFAULT 'RULE' CHECK (routing_source IN ('RULE', 'AI', 'MANUAL')),
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED')),
  assigned_staff_id TEXT,
  assigned_staff_name TEXT,
  linked_housekeeping_task_id TEXT,
  linked_maintenance_ticket_id TEXT,
  sla_due_at TIMESTAMPTZ,
  resolution_notes TEXT,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  guest_feedback TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_service_reqs_prop ON public.guest_service_requests(property_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_reqs_res ON public.guest_service_requests(reservation_id, created_at DESC);

-- 9. Unified Guest <-> Staff Messaging & AI Concierge Takeover
CREATE TABLE IF NOT EXISTS public.guest_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  reservation_id UUID NOT NULL UNIQUE,
  guest_id UUID NOT NULL,
  room_id UUID,
  room_number TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'QR_PORTAL' CHECK (channel IN ('QR_PORTAL', 'IN_APP', 'WHATSAPP', 'SMS')),
  assigned_department TEXT NOT NULL DEFAULT 'FRONT_DESK',
  assigned_staff_id TEXT,
  ai_enabled BOOLEAN NOT NULL DEFAULT true,
  human_takeover BOOLEAN NOT NULL DEFAULT false,
  takeover_by TEXT,
  takeover_reason TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'PENDING_STAFF', 'AI_HANDLING', 'RESOLVED', 'CLOSED')),
  unread_staff_count INTEGER NOT NULL DEFAULT 0,
  unread_guest_count INTEGER NOT NULL DEFAULT 0,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_guest_convs_prop ON public.guest_conversations(property_id, last_message_at DESC);

CREATE TABLE IF NOT EXISTS public.guest_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.guest_conversations(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('GUEST', 'STAFF', 'AI_CONCIERGE', 'SYSTEM')),
  sender_id TEXT NOT NULL,
  sender_name TEXT,
  content TEXT NOT NULL,
  translated_content TEXT,
  source_language TEXT NOT NULL DEFAULT 'en',
  action_card JSONB,
  is_internal_note BOOLEAN NOT NULL DEFAULT false,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_guest_msgs_conv ON public.guest_messages(conversation_id, created_at ASC);

-- 10. Grounded Property Knowledge Base for AI Concierge
CREATE TABLE IF NOT EXISTS public.property_knowledge_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'FAQ' CHECK (category IN ('POLICY', 'WIFI', 'CHECKOUT', 'DINING', 'LOCAL', 'EMERGENCY', 'FAQ')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_prop_kb_prop ON public.property_knowledge_base(property_id, is_active);

-- 11. Express Digital Checkout & Guest Stay Reviews
CREATE TABLE IF NOT EXISTS public.guest_checkout_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  reservation_id UUID NOT NULL,
  guest_id UUID NOT NULL,
  room_id UUID NOT NULL,
  room_number TEXT NOT NULL,
  folio_balance_cents BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED', 'AWAITING_PAYMENT', 'READY_FOR_FRONT_DESK', 'COMPLETED', 'CANCELLED')),
  notes TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_checkout_reqs_prop ON public.guest_checkout_requests(property_id, status, requested_at DESC);

CREATE TABLE IF NOT EXISTS public.guest_stay_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  reservation_id UUID NOT NULL UNIQUE,
  guest_id UUID NOT NULL,
  room_id UUID,
  room_number TEXT,
  overall_rating INTEGER NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  cleanliness_rating INTEGER CHECK (cleanliness_rating BETWEEN 1 AND 5),
  dining_rating INTEGER CHECK (dining_rating BETWEEN 1 AND 5),
  wifi_rating INTEGER CHECK (wifi_rating BETWEEN 1 AND 5),
  comment TEXT,
  source TEXT NOT NULL DEFAULT 'QR_PORTAL',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_stay_reviews_prop ON public.guest_stay_reviews(property_id, created_at DESC);
