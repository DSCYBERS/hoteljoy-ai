-- ============================================================================
-- PHASE 4: HOTEL OPERATIONS & GUEST EXPERIENCE OS SCHEMA EXTENSIONS
-- ============================================================================

-- 1. PHYSICAL ROOM STATE ENGINE & INSPECTIONS
CREATE TABLE IF NOT EXISTS public.room_state_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  property_id text NOT NULL DEFAULT 'default',
  occupancy_status text NOT NULL CHECK (occupancy_status IN ('VACANT', 'OCCUPIED')),
  housekeeping_status text NOT NULL CHECK (housekeeping_status IN ('DIRTY', 'IN_PROGRESS', 'CLEAN', 'INSPECTED')),
  serviceability_status text NOT NULL CHECK (serviceability_status IN ('IN_SERVICE', 'OUT_OF_ORDER', 'OUT_OF_SERVICE')),
  assignment_status text NOT NULL CHECK (assignment_status IN ('UNASSIGNED', 'ASSIGNED')),
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  reason text,
  changed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.room_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  inspector_id uuid NOT NULL REFERENCES auth.users(id),
  passed boolean NOT NULL DEFAULT false,
  score numeric(5,2) NOT NULL DEFAULT 100.00,
  notes text,
  checklist_results jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.room_outages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  ticket_id uuid,
  outage_type text NOT NULL CHECK (outage_type IN ('MAINTENANCE', 'RENOVATION', 'STRUCTURAL_DEFECT', 'EMERGENCY')),
  impacts_sellable_inventory boolean NOT NULL DEFAULT true,
  start_date date NOT NULL,
  end_date date NOT NULL,
  resolved_at timestamptz,
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. RESTAURANT POS & KITCHEN DISPLAY SYSTEM
CREATE TABLE IF NOT EXISTS public.pos_outlets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  outlet_type text NOT NULL CHECK (outlet_type IN ('RESTAURANT', 'BAR', 'CAFE', 'ROOM_SERVICE_CENTRAL', 'POOL_BAR')),
  is_active boolean NOT NULL DEFAULT true,
  tax_rate numeric(5,2) NOT NULL DEFAULT 5.00,
  service_charge_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pos_tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id uuid NOT NULL REFERENCES public.pos_outlets(id) ON DELETE CASCADE,
  table_number text NOT NULL,
  capacity int NOT NULL DEFAULT 4,
  status text NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING')),
  current_order_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pos_menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id uuid NOT NULL REFERENCES public.pos_outlets(id) ON DELETE CASCADE,
  name text NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pos_menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.pos_menu_categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  base_price_cents bigint NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  kitchen_station text NOT NULL DEFAULT 'HOT_LINE' CHECK (kitchen_station IN ('HOT_LINE', 'PANTRY_COLD', 'BAKERY', 'BAR', 'ROOM_SERVICE_PACK')),
  hsn_code text DEFAULT '996331',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pos_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  outlet_id uuid NOT NULL REFERENCES public.pos_outlets(id),
  table_id uuid REFERENCES public.pos_tables(id),
  order_type text NOT NULL CHECK (order_type IN ('DINE_IN', 'TAKEAWAY', 'ROOM_SERVICE', 'COUNTER')),
  reservation_id uuid REFERENCES public.reservations(id),
  room_number text,
  order_status text NOT NULL DEFAULT 'CREATED' CHECK (order_status IN ('CREATED', 'CONFIRMED', 'SENT_TO_KITCHEN', 'PREPARING', 'READY', 'SERVED', 'CLOSED', 'CANCELLED')),
  payment_status text NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'ROOM_CHARGED', 'REFUNDED', 'VOID')),
  subtotal_cents bigint NOT NULL DEFAULT 0,
  tax_cents bigint NOT NULL DEFAULT 0,
  service_charge_cents bigint NOT NULL DEFAULT 0,
  total_cents bigint NOT NULL DEFAULT 0,
  idempotency_key text UNIQUE,
  notes text,
  server_id uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pos_order_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.pos_orders(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.pos_menu_items(id),
  item_name text NOT NULL,
  unit_price_cents bigint NOT NULL,
  quantity int NOT NULL DEFAULT 1,
  modifiers jsonb NOT NULL DEFAULT '[]'::jsonb,
  line_total_cents bigint NOT NULL,
  kot_status text NOT NULL DEFAULT 'PENDING' CHECK (kot_status IN ('PENDING', 'SENT', 'PREPARING', 'READY', 'SERVED', 'CANCELLED')),
  special_instructions text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kitchen_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.pos_orders(id) ON DELETE CASCADE,
  station text NOT NULL,
  ticket_number text NOT NULL,
  status text NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'ACCEPTED', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED')),
  preparation_started_at timestamptz,
  ready_at timestamptz,
  dispatched_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. GUEST EXPERIENCE & SESSIONS
CREATE TABLE IF NOT EXISTS public.guest_access_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  guest_id uuid NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  room_number text NOT NULL,
  expires_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.guest_service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  property_id text NOT NULL DEFAULT 'default',
  room_number text NOT NULL,
  category text NOT NULL CHECK (category IN ('HOUSEKEEPING', 'MAINTENANCE', 'CONCIERGE', 'LUGGAGE', 'WAKE_UP', 'MINIBAR', 'OTHER')),
  title text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED')),
  assigned_to uuid REFERENCES auth.users(id),
  resolved_at timestamptz,
  resolution_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.guest_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  sender_type text NOT NULL CHECK (sender_type IN ('GUEST', 'STAFF', 'SYSTEM')),
  sender_id text NOT NULL,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. STAFF ROSTER & ATTENDANCE
CREATE TABLE IF NOT EXISTS public.staff_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  name text NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  department text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_roster (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  staff_id uuid NOT NULL REFERENCES auth.users(id),
  shift_id uuid NOT NULL REFERENCES public.staff_shifts(id),
  roster_date date NOT NULL,
  status text NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'ATTENDED', 'ABSENT', 'ON_LEAVE', 'SWAPPED')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. STORES, IMMUTABLE STOCK LEDGER & PURCHASING
CREATE TABLE IF NOT EXISTS public.store_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  name text NOT NULL,
  location_type text NOT NULL CHECK (location_type IN ('CENTRAL_WAREHOUSE', 'KITCHEN_PANTRY', 'HOUSEKEEPING_STORE', 'MAINTENANCE_BAY', 'BAR_STORE')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  sku text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('FOOD_BEVERAGE', 'HOUSEKEEPING_LINEN', 'GUEST_AMENITIES', 'CLEANING_CHEMICALS', 'MAINTENANCE_PARTS', 'STATIONERY')),
  unit_of_measure text NOT NULL,
  current_stock numeric(12,4) NOT NULL DEFAULT 0.0000,
  reorder_level numeric(12,4) NOT NULL DEFAULT 10.0000,
  unit_cost_cents bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.store_locations(id),
  movement_type text NOT NULL CHECK (movement_type IN ('RECEIPT', 'ISSUE', 'TRANSFER', 'ADJUSTMENT', 'WASTE')),
  quantity numeric(12,4) NOT NULL,
  unit_cost_cents bigint NOT NULL,
  balance_after numeric(12,4) NOT NULL,
  reference_document text,
  idempotency_key text UNIQUE,
  performed_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  name text NOT NULL,
  contact_person text,
  email text,
  phone text,
  gstin text,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL DEFAULT 'default',
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id),
  po_number text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CLOSED')),
  total_amount_cents bigint NOT NULL DEFAULT 0,
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.purchase_order_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id uuid NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.stock_items(id),
  ordered_quantity numeric(12,4) NOT NULL,
  received_quantity numeric(12,4) NOT NULL DEFAULT 0.0000,
  unit_cost_cents bigint NOT NULL,
  line_total_cents bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.room_state_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_outages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_access_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_all_staff_phase4_read" ON public.pos_outlets FOR SELECT TO authenticated USING (true);
CREATE POLICY "allow_all_staff_phase4_orders" ON public.pos_orders FOR ALL TO authenticated USING (true);
CREATE POLICY "allow_all_staff_phase4_kitchen" ON public.kitchen_tickets FOR ALL TO authenticated USING (true);
CREATE POLICY "allow_all_staff_phase4_stock" ON public.stock_items FOR ALL TO authenticated USING (true);
CREATE POLICY "allow_all_staff_phase4_movements" ON public.stock_movements FOR ALL TO authenticated USING (true);
