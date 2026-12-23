-- AI Hotel OS schema — part 2 of 7
-- Paste this file into the Supabase SQL Editor and Run. Run parts in order.
set statement_timeout = '900s';

-- 5. First-user rule: first signup = super_admin, then closed
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE first_user BOOLEAN;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)),
    NEW.email
  ) ON CONFLICT (id) DO NOTHING;

  SELECT NOT EXISTS(SELECT 1 FROM public.user_roles WHERE role='super_admin'::public.app_role) INTO first_user;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN first_user THEN 'super_admin'::public.app_role ELSE 'housekeeping'::public.app_role END)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.audit_logs (actor_id, actor_email, action, entity_type, entity_id, metadata)
  VALUES (NEW.id, NEW.email, 'user.signup', 'user', NEW.id::text,
    jsonb_build_object('first_user', first_user));

  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Public helper: is public signup still open?
CREATE OR REPLACE FUNCTION public.signup_is_open()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT EXISTS(SELECT 1 FROM public.user_roles WHERE role='super_admin'::public.app_role)
$$;

GRANT EXECUTE ON FUNCTION public.signup_is_open() TO anon, authenticated;

-- 7. Recreate policies with the new role names
CREATE POLICY audit_read_manager ON public.audit_logs
  FOR SELECT USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY dept_manage ON public.departments
  FOR ALL USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY guests_manage ON public.guests
  FOR ALL USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY profiles_update_manager ON public.profiles
  FOR UPDATE USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY profiles_select_self_or_staff ON public.profiles
  FOR SELECT USING ((id = auth.uid()) OR public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY res_manage ON public.reservations
  FOR ALL USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY rp_manage_super_admin ON public.role_permissions
  FOR ALL USING (public.has_role(auth.uid(), 'super_admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'::public.app_role));

CREATE POLICY rt_manage ON public.room_types
  FOR ALL USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY room_manage ON public.rooms
  FOR ALL USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY user_roles_select_self ON public.user_roles
  FOR SELECT USING ((user_id = auth.uid()) OR public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY user_roles_manage_manager ON public.user_roles
  FOR ALL USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

-- ==================== migrations/20260702024420_9a299e7d-67ba-4990-97fa-f012eb6bd51d.sql ====================
CREATE OR REPLACE FUNCTION public.role_rank(_role public.app_role)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _role
    WHEN 'super_admin'      THEN 100
    WHEN 'hotel_owner'      THEN 80
    WHEN 'general_manager'  THEN 60
    WHEN 'receptionist'     THEN 40
    WHEN 'accountant'       THEN 40
    WHEN 'housekeeping'     THEN 20
    WHEN 'restaurant_staff' THEN 20
    WHEN 'maintenance'      THEN 20
  END
$$;

CREATE OR REPLACE FUNCTION public.signup_is_open()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT EXISTS(SELECT 1 FROM public.user_roles WHERE role='super_admin'::public.app_role)
$$;

-- ==================== migrations/20260705030354_cad56f05-dfee-4855-9a3f-13983d7dc6d3.sql ====================
-- =========== EXTEND EXISTING TABLES ===========
ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS price numeric(10,2),
  ADD COLUMN IF NOT EXISTS amenities text[] DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS images text[] DEFAULT '{}'::text[];

ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS id_document_url text,
  ADD COLUMN IF NOT EXISTS loyalty_tier text NOT NULL DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_vip boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_blacklisted boolean NOT NULL DEFAULT false;

-- =========== HELPER: min-role check convenience ===========
-- Already exists: public.has_min_role(_user_id, _min app_role)

-- =========== PAYMENTS ===========
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('cash','card','upi','bank_transfer','other')),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  tax numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending','completed','refunded','failed')),
  reference text,
  card_last4 text,
  received_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;

GRANT ALL ON public.payments TO service_role;

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "payments read staff+" ON public.payments FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "payments write receptionist+" ON public.payments FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "payments update manager+" ON public.payments FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "payments delete owner+" ON public.payments FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payments_reservation ON public.payments(reservation_id);

CREATE TRIGGER t_payments_updated BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== INVOICES ===========
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  invoice_number text UNIQUE NOT NULL,
  gst_number text,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  tax numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'INR',
  pdf_url text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated;

GRANT ALL ON public.invoices TO service_role;

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invoices read staff+" ON public.invoices FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "invoices write receptionist+" ON public.invoices FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "invoices update manager+" ON public.invoices FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "invoices delete owner+" ON public.invoices FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));

CREATE TRIGGER t_invoices_updated BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== HOUSEKEEPING TASKS ===========
CREATE TABLE IF NOT EXISTS public.housekeeping_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
  assignee_id uuid REFERENCES auth.users(id),
  task_type text NOT NULL DEFAULT 'cleaning' CHECK (task_type IN ('cleaning','turndown','deep_clean','inspection','other')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','skipped')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  notes text,
  scheduled_for date,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.housekeeping_tasks TO authenticated;

GRANT ALL ON public.housekeeping_tasks TO service_role;

ALTER TABLE public.housekeeping_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hk read all staff" ON public.housekeeping_tasks FOR SELECT TO authenticated USING (true);

CREATE POLICY "hk insert receptionist+" ON public.housekeeping_tasks FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

CREATE POLICY "hk update self or receptionist+" ON public.housekeeping_tasks FOR UPDATE TO authenticated
  USING (assignee_id = auth.uid() OR public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "hk delete manager+" ON public.housekeeping_tasks FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_hk_status ON public.housekeeping_tasks(status);

CREATE INDEX IF NOT EXISTS idx_hk_room ON public.housekeeping_tasks(room_id);

CREATE TRIGGER t_hk_updated BEFORE UPDATE ON public.housekeeping_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== LAUNDRY ===========
CREATE TABLE IF NOT EXISTS public.laundry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  description text NOT NULL,
  quantity int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','washing','ready','delivered','lost')),
  charge numeric(10,2) DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.laundry_items TO authenticated;

GRANT ALL ON public.laundry_items TO service_role;

ALTER TABLE public.laundry_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "laundry read all" ON public.laundry_items FOR SELECT TO authenticated USING (true);

CREATE POLICY "laundry write hk+" ON public.laundry_items FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

CREATE POLICY "laundry update hk+" ON public.laundry_items FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

CREATE POLICY "laundry delete manager+" ON public.laundry_items FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER t_laundry_updated BEFORE UPDATE ON public.laundry_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== LOST & FOUND ===========
CREATE TABLE IF NOT EXISTS public.lost_and_found (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  description text NOT NULL,
  found_by uuid REFERENCES auth.users(id),
  found_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'stored' CHECK (status IN ('stored','claimed','disposed')),
  claimed_by text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lost_and_found TO authenticated;

GRANT ALL ON public.lost_and_found TO service_role;

ALTER TABLE public.lost_and_found ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lf read all" ON public.lost_and_found FOR SELECT TO authenticated USING (true);

CREATE POLICY "lf write hk+" ON public.lost_and_found FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

CREATE POLICY "lf update hk+" ON public.lost_and_found FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

CREATE POLICY "lf delete manager+" ON public.lost_and_found FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER t_lf_updated BEFORE UPDATE ON public.lost_and_found FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== MAINTENANCE TICKETS ===========
CREATE TABLE IF NOT EXISTS public.maintenance_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  assignee_id uuid REFERENCES auth.users(id),
  reported_by uuid REFERENCES auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.maintenance_tickets TO authenticated;

GRANT ALL ON public.maintenance_tickets TO service_role;

ALTER TABLE public.maintenance_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "mt read all" ON public.maintenance_tickets FOR SELECT TO authenticated USING (true);

CREATE POLICY "mt write staff+" ON public.maintenance_tickets FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'maintenance'::public.app_role));

CREATE POLICY "mt update assignee or manager+" ON public.maintenance_tickets FOR UPDATE TO authenticated
  USING (assignee_id = auth.uid() OR public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "mt delete manager+" ON public.maintenance_tickets FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_mt_status ON public.maintenance_tickets(status);

CREATE TRIGGER t_mt_updated BEFORE UPDATE ON public.maintenance_tickets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== RESTAURANT ORDERS ===========
CREATE TABLE IF NOT EXISTS public.restaurant_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  tax numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed','preparing','served','paid','cancelled')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.restaurant_orders TO authenticated;

GRANT ALL ON public.restaurant_orders TO service_role;

ALTER TABLE public.restaurant_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ro read all" ON public.restaurant_orders FOR SELECT TO authenticated USING (true);

CREATE POLICY "ro write restaurant+" ON public.restaurant_orders FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'restaurant_staff'::public.app_role));

CREATE POLICY "ro update restaurant+" ON public.restaurant_orders FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'restaurant_staff'::public.app_role));

CREATE POLICY "ro delete manager+" ON public.restaurant_orders FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_ro_created ON public.restaurant_orders(created_at DESC);

CREATE TRIGGER t_ro_updated BEFORE UPDATE ON public.restaurant_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== COMPLAINTS ===========
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  subject text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','investigating','resolved','closed')),
  ai_category text,
  ai_sentiment text,
  ai_summary text,
  resolution text,
  resolved_at timestamptz,
  reported_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.complaints TO authenticated;

GRANT ALL ON public.complaints TO service_role;

ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "cx read staff+" ON public.complaints FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "cx write staff+" ON public.complaints FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "cx update manager+" ON public.complaints FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "cx delete owner+" ON public.complaints FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));

CREATE TRIGGER t_cx_updated BEFORE UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== AI CONVERSATIONS & MESSAGES ===========
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;

GRANT ALL ON public.ai_conversations TO service_role;

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "aic own" ON public.ai_conversations FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TRIGGER t_aic_updated BEFORE UPDATE ON public.ai_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system','tool')),
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_messages TO authenticated;

GRANT ALL ON public.ai_messages TO service_role;

ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "aim own" ON public.ai_messages FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_aim_conv ON public.ai_messages(conversation_id, created_at);

-- =========== AI INSIGHTS (daily cache) ===========
CREATE TABLE IF NOT EXISTS public.ai_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  for_date date NOT NULL,
  category text NOT NULL CHECK (category IN ('revenue','occupancy','staff','operations','guest','general')),
  title text NOT NULL,
  body text NOT NULL,
  severity text NOT NULL DEFAULT 'info' CHECK (severity IN ('info','positive','warning','critical')),
  data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_insights TO authenticated;

GRANT ALL ON public.ai_insights TO service_role;

ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_insights read staff+" ON public.ai_insights FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

CREATE POLICY "ai_insights write manager+" ON public.ai_insights FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE POLICY "ai_insights delete manager+" ON public.ai_insights FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_ai_insights_date ON public.ai_insights(for_date DESC);

-- ==================== migrations/20260707054806_6fc31ae1-65d0-4281-b8ab-3ce4463be0c6.sql ====================
-- ============ HOTEL SETTINGS ============
CREATE TABLE public.hotel_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name text NOT NULL DEFAULT '',
  gstin text,
  pan text,
  address text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT '',
  state_code text NOT NULL DEFAULT '',
  city text,
  pincode text,
  phone text,
  email text,
  sac_code text NOT NULL DEFAULT '996311',
  invoice_prefix text NOT NULL DEFAULT 'INV',
  terms text,
  upi_id text,
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.hotel_settings TO authenticated;
