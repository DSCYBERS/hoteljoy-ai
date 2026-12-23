-- AI Hotel OS schema — part 3 of 7
-- Paste this file into the Supabase SQL Editor and Run. Run parts in order.
set statement_timeout = '900s';

GRANT ALL ON public.hotel_settings TO service_role;

ALTER TABLE public.hotel_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "any auth reads settings" ON public.hotel_settings FOR SELECT TO authenticated USING (true);

CREATE POLICY "owners write settings" ON public.hotel_settings FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'hotel_owner')) WITH CHECK (public.has_min_role(auth.uid(),'hotel_owner'));

CREATE TRIGGER trg_hotel_settings_updated BEFORE UPDATE ON public.hotel_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.hotel_settings (legal_name, address, state, state_code) VALUES ('My Hotel', '', 'Karnataka', '29');

-- ============ SERVICE CATALOG ============
CREATE TYPE public.service_category AS ENUM ('room','restaurant','laundry','spa','banquet','conference','minibar','other');

CREATE TABLE public.service_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category public.service_category NOT NULL DEFAULT 'other',
  sac_hsn text NOT NULL DEFAULT '996311',
  default_rate numeric(5,2) NOT NULL DEFAULT 18,
  default_price numeric(12,2) NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_catalog TO authenticated;

GRANT ALL ON public.service_catalog TO service_role;

ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth reads services" ON public.service_catalog FOR SELECT TO authenticated USING (true);

CREATE POLICY "managers write services" ON public.service_catalog FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'general_manager')) WITH CHECK (public.has_min_role(auth.uid(),'general_manager'));

CREATE TRIGGER trg_service_catalog_updated BEFORE UPDATE ON public.service_catalog
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.service_catalog (name, category, sac_hsn, default_rate) VALUES
 ('Room - Standard','room','996311',12),
 ('Room - Premium (>7500)','room','996311',18),
 ('Restaurant F&B','restaurant','996331',5),
 ('Laundry','laundry','999712',18),
 ('Spa','spa','999722',18),
 ('Banquet Hall','banquet','996334',18),
 ('Conference Hall','conference','996334',18),
 ('Mini Bar','minibar','996311',18);

-- ============ EXTEND INVOICES ============
ALTER TABLE public.invoices
  ADD COLUMN financial_year text,
  ADD COLUMN place_of_supply text,
  ADD COLUMN place_of_supply_code text,
  ADD COLUMN is_interstate boolean NOT NULL DEFAULT false,
  ADD COLUMN taxable_amount numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN cgst numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN sgst numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN igst numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN service_charge numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN qr_payload text,
  ADD COLUMN bill_to_type text NOT NULL DEFAULT 'guest',
  ADD COLUMN bill_to_name text,
  ADD COLUMN bill_to_gstin text,
  ADD COLUMN bill_to_address text,
  ADD COLUMN status text NOT NULL DEFAULT 'issued',
  ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD COLUMN notes text;

-- ============ INVOICE LINES ============
CREATE TABLE public.invoice_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  description text NOT NULL,
  hsn_sac text NOT NULL DEFAULT '996311',
  quantity numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  taxable numeric(12,2) NOT NULL DEFAULT 0,
  rate numeric(5,2) NOT NULL DEFAULT 0,
  cgst numeric(12,2) NOT NULL DEFAULT 0,
  sgst numeric(12,2) NOT NULL DEFAULT 0,
  igst numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_invoice_lines_invoice ON public.invoice_lines(invoice_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_lines TO authenticated;

GRANT ALL ON public.invoice_lines TO service_role;

ALTER TABLE public.invoice_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth reads lines" ON public.invoice_lines FOR SELECT TO authenticated USING (true);

CREATE POLICY "receptionist+ writes lines" ON public.invoice_lines FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist')) WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

-- ============ INVOICE VERSIONS ============
CREATE TABLE public.invoice_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  version integer NOT NULL,
  snapshot jsonb NOT NULL,
  action text NOT NULL DEFAULT 'create',
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.invoice_versions TO authenticated;

GRANT ALL ON public.invoice_versions TO service_role;

ALTER TABLE public.invoice_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth reads versions" ON public.invoice_versions FOR SELECT TO authenticated USING (true);

CREATE POLICY "receptionist+ inserts versions" ON public.invoice_versions FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

-- ============ INVOICE NUMBER SEQUENCE ============
CREATE TABLE public.invoice_sequences (
  financial_year text PRIMARY KEY,
  last_number integer NOT NULL DEFAULT 0
);

GRANT SELECT ON public.invoice_sequences TO authenticated;

GRANT ALL ON public.invoice_sequences TO service_role;

ALTER TABLE public.invoice_sequences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth reads seq" ON public.invoice_sequences FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.next_invoice_number(_fy text, _prefix text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  INSERT INTO public.invoice_sequences(financial_year, last_number) VALUES (_fy, 1)
  ON CONFLICT (financial_year) DO UPDATE SET last_number = public.invoice_sequences.last_number + 1
  RETURNING last_number INTO n;
  RETURN _prefix || '/' || _fy || '/' || lpad(n::text, 5, '0');
END; $$;

-- ==================== migrations/20260708043328_c30b1304-c9e9-451c-bc8a-3a7a24aa34af.sql ====================
-- Companies
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  gstin text,
  pan text,
  address text,
  billing_address text,
  city text,
  state text,
  state_code text,
  pincode text,
  contact_name text,
  email text,
  phone text,
  payment_terms_days integer NOT NULL DEFAULT 30,
  credit_limit numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.companies TO authenticated;

GRANT ALL ON public.companies TO service_role;

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff read companies" ON public.companies FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist'::public.app_role));

CREATE POLICY "accountant+ write companies" ON public.companies FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'accountant'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(),'accountant'::public.app_role));

CREATE TRIGGER trg_companies_updated BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Company contacts
CREATE TABLE public.company_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  employee_id text,
  full_name text NOT NULL,
  email text,
  phone text,
  department text,
  cost_center text,
  designation text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_contacts TO authenticated;

GRANT ALL ON public.company_contacts TO service_role;

ALTER TABLE public.company_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff read contacts" ON public.company_contacts FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist'::public.app_role));

CREATE POLICY "accountant+ write contacts" ON public.company_contacts FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'accountant'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(),'accountant'::public.app_role));

CREATE INDEX company_contacts_company_id_idx ON public.company_contacts(company_id);

CREATE TRIGGER trg_company_contacts_updated BEFORE UPDATE ON public.company_contacts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Corporate statements
CREATE TABLE public.corporate_statements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  invoice_count integer NOT NULL DEFAULT 0,
  taxable_amount numeric(14,2) NOT NULL DEFAULT 0,
  tax_amount numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL DEFAULT 0,
  outstanding numeric(14,2) NOT NULL DEFAULT 0,
  pdf_url text,
  status text NOT NULL DEFAULT 'draft',
  generated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, period_start, period_end)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.corporate_statements TO authenticated;

GRANT ALL ON public.corporate_statements TO service_role;

ALTER TABLE public.corporate_statements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff read statements" ON public.corporate_statements FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(),'receptionist'::public.app_role));

CREATE POLICY "accountant+ write statements" ON public.corporate_statements FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(),'accountant'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(),'accountant'::public.app_role));

CREATE TRIGGER trg_statements_updated BEFORE UPDATE ON public.corporate_statements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Extend reservations
ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS booking_type text NOT NULL DEFAULT 'individual',
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS employee_id text,
  ADD COLUMN IF NOT EXISTS employee_name text,
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS cost_center text,
  ADD COLUMN IF NOT EXISTS po_number text,
  ADD COLUMN IF NOT EXISTS billing_instructions text;

CREATE INDEX IF NOT EXISTS reservations_company_id_idx ON public.reservations(company_id);

-- Extend invoices
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS statement_id uuid REFERENCES public.corporate_statements(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS due_date date;

CREATE INDEX IF NOT EXISTS invoices_company_id_idx ON public.invoices(company_id);

CREATE INDEX IF NOT EXISTS invoices_statement_id_idx ON public.invoices(statement_id);

-- Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  entity_type text,
  entity_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;

GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read own notifications" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "update own notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "manager+ insert notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(),'general_manager'::public.app_role) OR user_id = auth.uid());

CREATE INDEX notifications_user_idx ON public.notifications(user_id, read_at, created_at DESC);

-- ==================== migrations/20260709021109_4698aa46-43cf-45a5-aee8-fb65980569b5.sql ====================
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS po_number text,
  ADD COLUMN IF NOT EXISTS cost_center text,
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS employee_id text,
  ADD COLUMN IF NOT EXISTS employee_name text;

CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE EXTENSION IF NOT EXISTS pg_net;

-- ==================== migrations/20260803163827_fc397eec-fb1a-475c-818e-c8aabfcd36a5.sql ====================
-- 1. Restrict overly broad SELECT policies to staff roles
DROP POLICY IF EXISTS "guests_read" ON public.guests;

CREATE POLICY "guests_read_staff" ON public.guests FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "res_read" ON public.reservations;

CREATE POLICY "res_read_staff" ON public.reservations FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "auth reads lines" ON public.invoice_lines;

CREATE POLICY "invoice_lines_read_staff" ON public.invoice_lines FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "auth reads versions" ON public.invoice_versions;

CREATE POLICY "invoice_versions_read_staff" ON public.invoice_versions FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "auth reads seq" ON public.invoice_sequences;

CREATE POLICY "invoice_sequences_read_staff" ON public.invoice_sequences FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'accountant'::public.app_role));

DROP POLICY IF EXISTS "hk read all staff" ON public.housekeeping_tasks;

CREATE POLICY "hk_read_staff" ON public.housekeeping_tasks FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "laundry read all" ON public.laundry_items;

CREATE POLICY "laundry_read_staff" ON public.laundry_items FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "lf read all" ON public.lost_and_found;

CREATE POLICY "lf_read_staff" ON public.lost_and_found FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "mt read all" ON public.maintenance_tickets;

CREATE POLICY "mt_read_staff" ON public.maintenance_tickets FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "ro read all" ON public.restaurant_orders;

CREATE POLICY "ro_read_staff" ON public.restaurant_orders FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

DROP POLICY IF EXISTS "room_read" ON public.rooms;

CREATE POLICY "room_read_staff" ON public.rooms FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));

-- 2. Fix mutable search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $function$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $function$;

-- 3. Guard invoice numbering (SECURITY DEFINER, callable by signed-in users)
CREATE OR REPLACE FUNCTION public.next_invoice_number(_fy text, _prefix text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE n integer;
BEGIN
  IF NOT public.has_min_role(auth.uid(), 'receptionist'::public.app_role) THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;
  INSERT INTO public.invoice_sequences(financial_year, last_number) VALUES (_fy, 1)
  ON CONFLICT (financial_year) DO UPDATE SET last_number = public.invoice_sequences.last_number + 1
  RETURNING last_number INTO n;
  RETURN _prefix || '/' || _fy || '/' || lpad(n::text, 5, '0');
END; $function$;

-- 4. Revoke EXECUTE on SECURITY DEFINER functions that must not be publicly callable
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.audit_role_change() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.signup_is_open() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.signup_is_open() TO service_role;

REVOKE ALL ON FUNCTION public.next_invoice_number(text, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.next_invoice_number(text, text) TO authenticated, service_role;

-- Role helpers are required by RLS policies for signed-in users only
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.has_min_role(uuid, public.app_role) FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.max_role(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.has_min_role(uuid, public.app_role) TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.max_role(uuid) TO authenticated, service_role;

-- ==================== migrations/20260805034222_302a97c5-440a-4dc2-af8f-986b46a21d94.sql ====================
-- ============ ENUMS ============
CREATE TYPE public.ota_category AS ENUM ('ota','regional_ota','travel_agency','wholesaler','gds','metasearch','direct','sandbox','manual');

CREATE TYPE public.ota_auth_method AS ENUM ('none','api_key','basic','oauth2','xml_credentials','manual');

CREATE TYPE public.ota_connection_status AS ENUM ('draft','pending_approval','connected','paused','error','disconnected');

CREATE TYPE public.ota_health AS ENUM ('unknown','healthy','degraded','down');

CREATE TYPE public.ota_job_kind AS ENUM ('pull_reservations','push_inventory','push_rates','validate_credentials','refresh_token','test_sync');

CREATE TYPE public.ota_job_status AS ENUM ('queued','running','succeeded','failed','dead');

CREATE TYPE public.ota_rule_kind AS ENUM ('base','seasonal','weekend','holiday','event','corporate','promotional','last_minute');

-- ============ PROVIDERS ============
CREATE TABLE public.ota_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category public.ota_category NOT NULL DEFAULT 'ota',
  logo_text text,
  website text,
  description text,
  integration_guide text,
  auth_method public.ota_auth_method NOT NULL DEFAULT 'api_key',
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb,
  rate_limit_per_min integer NOT NULL DEFAULT 60,
  requires_certification boolean NOT NULL DEFAULT true,
  self_service boolean NOT NULL DEFAULT false,
  default_commission_pct numeric(5,2) NOT NULL DEFAULT 15,
  is_live boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.ota_providers TO authenticated;

GRANT ALL ON public.ota_providers TO service_role;
