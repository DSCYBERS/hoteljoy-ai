-- AI Hotel OS schema — part 1 of 7
-- Paste this file into the Supabase SQL Editor and Run. Run parts in order.
set statement_timeout = '900s';

-- ==================== migrations/20260701161053_812bf33a-daf4-4cf0-af4d-9753276691c9.sql ====================
-- ============= ENUMS =============
CREATE TYPE public.app_role AS ENUM ('owner','manager','receptionist','staff');

CREATE TYPE public.staff_status AS ENUM ('active','inactive','suspended');

CREATE TYPE public.room_status AS ENUM ('available','occupied','cleaning','maintenance','out_of_service');

CREATE TYPE public.reservation_status AS ENUM ('pending','confirmed','checked_in','checked_out','cancelled','no_show');

-- ============= PROFILES =============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  employee_code TEXT UNIQUE,
  department TEXT,
  hire_date DATE,
  status public.staff_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;

GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============= USER ROLES =============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;

GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_user_roles_user ON public.user_roles(user_id);

-- ============= SECURITY DEFINER HELPERS =============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;

CREATE OR REPLACE FUNCTION public.role_rank(_role public.app_role)
RETURNS INT LANGUAGE SQL IMMUTABLE AS $$
  SELECT CASE _role
    WHEN 'owner' THEN 4 WHEN 'manager' THEN 3
    WHEN 'receptionist' THEN 2 WHEN 'staff' THEN 1 END
$$;

CREATE OR REPLACE FUNCTION public.max_role(_user_id UUID)
RETURNS public.app_role LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.user_roles WHERE user_id=_user_id
  ORDER BY public.role_rank(role) DESC LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.has_min_role(_user_id UUID, _min public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_roles
    WHERE user_id=_user_id AND public.role_rank(role) >= public.role_rank(_min)
  )
$$;

-- ============= PROFILES RLS =============
CREATE POLICY "profiles_select_self_or_staff" ON public.profiles FOR SELECT TO authenticated
USING (id = auth.uid() OR public.has_min_role(auth.uid(), 'receptionist'));

CREATE POLICY "profiles_update_self" ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_manager" ON public.profiles FOR UPDATE TO authenticated
USING (public.has_min_role(auth.uid(), 'manager')) WITH CHECK (public.has_min_role(auth.uid(), 'manager'));

-- ============= USER_ROLES RLS =============
CREATE POLICY "user_roles_select_self" ON public.user_roles FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_min_role(auth.uid(), 'manager'));

CREATE POLICY "user_roles_manage_manager" ON public.user_roles FOR ALL TO authenticated
USING (public.has_min_role(auth.uid(), 'manager')) WITH CHECK (public.has_min_role(auth.uid(), 'manager'));

-- ============= DEPARTMENTS =============
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;

GRANT ALL ON public.departments TO service_role;

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dept_read" ON public.departments FOR SELECT TO authenticated USING (true);

CREATE POLICY "dept_manage" ON public.departments FOR ALL TO authenticated
USING (public.has_min_role(auth.uid(),'manager')) WITH CHECK (public.has_min_role(auth.uid(),'manager'));

-- ============= PERMISSIONS =============
CREATE TABLE public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.permissions TO authenticated;

GRANT ALL ON public.permissions TO service_role;

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "perm_read" ON public.permissions FOR SELECT TO authenticated USING (true);

CREATE TABLE public.role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  UNIQUE(role, permission_id)
);

GRANT SELECT ON public.role_permissions TO authenticated;

GRANT ALL ON public.role_permissions TO service_role;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rp_read" ON public.role_permissions FOR SELECT TO authenticated USING (true);

CREATE POLICY "rp_manage_owner" ON public.role_permissions FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'owner')) WITH CHECK (public.has_role(auth.uid(),'owner'));

-- ============= AUDIT LOGS =============
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id),
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

GRANT ALL ON public.audit_logs TO service_role;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "audit_read_manager" ON public.audit_logs FOR SELECT TO authenticated
USING (public.has_min_role(auth.uid(),'manager'));

CREATE POLICY "audit_insert_any_auth" ON public.audit_logs FOR INSERT TO authenticated
WITH CHECK (actor_id = auth.uid());

CREATE INDEX idx_audit_created ON public.audit_logs(created_at DESC);

CREATE INDEX idx_audit_actor ON public.audit_logs(actor_id);

-- ============= ROOMS =============
CREATE TABLE public.room_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  base_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  capacity INT NOT NULL DEFAULT 2,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.room_types TO authenticated;

GRANT ALL ON public.room_types TO service_role;

ALTER TABLE public.room_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rt_read" ON public.room_types FOR SELECT TO authenticated USING (true);

CREATE POLICY "rt_manage" ON public.room_types FOR ALL TO authenticated
USING (public.has_min_role(auth.uid(),'manager')) WITH CHECK (public.has_min_role(auth.uid(),'manager'));

CREATE TABLE public.rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number TEXT UNIQUE NOT NULL,
  room_type_id UUID REFERENCES public.room_types(id),
  floor INT,
  status public.room_status NOT NULL DEFAULT 'available',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.rooms TO authenticated;

GRANT ALL ON public.rooms TO service_role;

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "room_read" ON public.rooms FOR SELECT TO authenticated USING (true);

CREATE POLICY "room_manage" ON public.rooms FOR ALL TO authenticated
USING (public.has_min_role(auth.uid(),'receptionist')) WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

-- ============= GUESTS =============
CREATE TABLE public.guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  id_document TEXT,
  nationality TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.guests TO authenticated;

GRANT ALL ON public.guests TO service_role;

ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "guests_read" ON public.guests FOR SELECT TO authenticated USING (true);

CREATE POLICY "guests_manage" ON public.guests FOR ALL TO authenticated
USING (public.has_min_role(auth.uid(),'receptionist')) WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

-- ============= RESERVATIONS =============
CREATE TABLE public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE RESTRICT,
  room_id UUID REFERENCES public.rooms(id),
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  status public.reservation_status NOT NULL DEFAULT 'pending',
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (check_out > check_in)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reservations TO authenticated;

GRANT ALL ON public.reservations TO service_role;

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "res_read" ON public.reservations FOR SELECT TO authenticated USING (true);

CREATE POLICY "res_manage" ON public.reservations FOR ALL TO authenticated
USING (public.has_min_role(auth.uid(),'receptionist')) WITH CHECK (public.has_min_role(auth.uid(),'receptionist'));

CREATE INDEX idx_res_dates ON public.reservations(check_in, check_out);

-- ============= UPDATED_AT TRIGGER =============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER t_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER t_rooms_updated BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER t_guests_updated BEFORE UPDATE ON public.guests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER t_res_updated BEFORE UPDATE ON public.reservations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============= NEW USER TRIGGER =============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE first_user BOOLEAN;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1)),
    NEW.email
  ) ON CONFLICT (id) DO NOTHING;

  SELECT NOT EXISTS(SELECT 1 FROM public.user_roles) INTO first_user;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN first_user THEN 'owner'::public.app_role ELSE 'staff'::public.app_role END)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.audit_logs (actor_id, actor_email, action, entity_type, entity_id, metadata)
  VALUES (NEW.id, NEW.email, 'user.signup', 'user', NEW.id::text,
    jsonb_build_object('first_user', first_user));

  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============= ROLE CHANGE AUDIT =============
CREATE OR REPLACE FUNCTION public.audit_role_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    VALUES (auth.uid(), 'role.grant', 'user_role', NEW.user_id::text,
      jsonb_build_object('role', NEW.role));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    VALUES (auth.uid(), 'role.revoke', 'user_role', OLD.user_id::text,
      jsonb_build_object('role', OLD.role));
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;

CREATE TRIGGER t_audit_role_change
AFTER INSERT OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.audit_role_change();

-- ============= SEED DATA =============
INSERT INTO public.departments (name, description) VALUES
  ('Front Office','Reception and guest services'),
  ('Housekeeping','Room cleaning and maintenance'),
  ('Food & Beverage','Restaurant and bar'),
  ('Management','Owners and managers');

INSERT INTO public.permissions (key, label, description) VALUES
  ('staff.view','View staff','See staff directory'),
  ('staff.invite','Invite staff','Create new staff accounts'),
  ('staff.edit','Edit staff','Modify staff profiles'),
  ('staff.deactivate','Deactivate staff','Disable staff accounts'),
  ('roles.assign','Assign roles','Grant or revoke roles'),
  ('roles.configure','Configure permissions','Change role-permission matrix'),
  ('audit.view','View audit logs','See system audit trail'),
  ('rooms.view','View rooms','See room list and status'),
  ('rooms.edit','Edit rooms','Modify room configuration'),
  ('guests.view','View guests','See guest directory'),
  ('guests.edit','Edit guests','Modify guest records'),
  ('reservations.view','View reservations','See bookings'),
  ('reservations.create','Create reservations','Make new bookings'),
  ('reservations.cancel','Cancel reservations','Cancel bookings'),
  ('settings.manage','Manage settings','Change hotel settings');

-- default role-permission matrix
INSERT INTO public.role_permissions (role, permission_id)
SELECT 'owner'::public.app_role, id FROM public.permissions;

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'manager'::public.app_role, id FROM public.permissions
WHERE key NOT IN ('roles.configure');

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'receptionist'::public.app_role, id FROM public.permissions
WHERE key IN ('staff.view','rooms.view','rooms.edit','guests.view','guests.edit',
              'reservations.view','reservations.create','reservations.cancel');

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'staff'::public.app_role, id FROM public.permissions
WHERE key IN ('rooms.view','guests.view','reservations.view');

INSERT INTO public.room_types (name, base_price, capacity, description) VALUES
  ('Standard', 89.00, 2, 'Cozy standard room with queen bed'),
  ('Deluxe', 149.00, 2, 'Spacious deluxe with king bed and city view'),
  ('Suite', 249.00, 4, 'Two-room suite with living area');

INSERT INTO public.rooms (number, room_type_id, floor, status)
SELECT n::text, (SELECT id FROM public.room_types WHERE name='Standard'), (n/100)::int, 'available'::public.room_status
FROM generate_series(101, 106) n;

INSERT INTO public.rooms (number, room_type_id, floor, status)
SELECT n::text, (SELECT id FROM public.room_types WHERE name='Deluxe'), (n/100)::int, 'available'::public.room_status
FROM generate_series(201, 204) n;

INSERT INTO public.rooms (number, room_type_id, floor, status)
SELECT n::text, (SELECT id FROM public.room_types WHERE name='Suite'), (n/100)::int, 'available'::public.room_status
FROM generate_series(301, 302) n;

INSERT INTO public.guests (full_name, email, phone, nationality) VALUES
  ('Anna Schmidt','anna@example.com','+49 30 111222','German'),
  ('Marco Rossi','marco@example.com','+39 06 555111','Italian'),
  ('Sarah Johnson','sarah@example.com','+1 415 222333','American'),
  ('Yuki Tanaka','yuki@example.com','+81 3 4444555','Japanese'),
  ('Fatima Al-Sayed','fatima@example.com','+971 4 666777','Emirati');

-- ==================== migrations/20260702024122_16196ab2-7211-408c-af21-58051220a77b.sql ====================
-- 1. Drop policies referencing app_role literals so we can swap the type
DROP POLICY IF EXISTS audit_read_manager ON public.audit_logs;

DROP POLICY IF EXISTS dept_manage ON public.departments;

DROP POLICY IF EXISTS guests_manage ON public.guests;

DROP POLICY IF EXISTS profiles_update_manager ON public.profiles;

DROP POLICY IF EXISTS profiles_select_self_or_staff ON public.profiles;

DROP POLICY IF EXISTS res_manage ON public.reservations;

DROP POLICY IF EXISTS rp_manage_owner ON public.role_permissions;

DROP POLICY IF EXISTS rt_manage ON public.room_types;

DROP POLICY IF EXISTS room_manage ON public.rooms;

DROP POLICY IF EXISTS user_roles_select_self ON public.user_roles;

DROP POLICY IF EXISTS user_roles_manage_manager ON public.user_roles;

-- 2. Drop functions that reference app_role
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role) CASCADE;

DROP FUNCTION IF EXISTS public.has_min_role(uuid, public.app_role) CASCADE;

DROP FUNCTION IF EXISTS public.max_role(uuid) CASCADE;

DROP FUNCTION IF EXISTS public.role_rank(public.app_role) CASCADE;

DROP FUNCTION IF EXISTS public.audit_role_change() CASCADE;

-- 3. Create the new enum and swap columns
CREATE TYPE public.app_role_new AS ENUM (
  'super_admin', 'hotel_owner', 'owner', 'general_manager', 'manager', 'receptionist',
  'housekeeping', 'restaurant_staff', 'accountant', 'maintenance'
);

ALTER TABLE public.user_roles
  ALTER COLUMN role TYPE public.app_role_new USING (
    CASE role::text
      WHEN 'owner' THEN 'hotel_owner'
      WHEN 'manager' THEN 'general_manager'
      WHEN 'staff' THEN 'housekeeping'
      WHEN 'receptionist' THEN 'receptionist'
      ELSE 'housekeeping'
    END
  )::public.app_role_new;

ALTER TABLE public.role_permissions
  ALTER COLUMN role TYPE public.app_role_new USING (
    CASE role::text
      WHEN 'owner' THEN 'hotel_owner'
      WHEN 'manager' THEN 'general_manager'
      WHEN 'staff' THEN 'housekeeping'
      WHEN 'receptionist' THEN 'receptionist'
      ELSE 'housekeeping'
    END
  )::public.app_role_new;

DROP TYPE public.app_role;

ALTER TYPE public.app_role_new RENAME TO app_role;

-- 4. Recreate helper functions with new ranks
CREATE OR REPLACE FUNCTION public.role_rank(_role public.app_role)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _role
    WHEN 'super_admin'      THEN 100
    WHEN 'hotel_owner'      THEN 80
    WHEN 'owner'            THEN 80
    WHEN 'general_manager'  THEN 60
    WHEN 'manager'          THEN 60
    WHEN 'receptionist'     THEN 40
    WHEN 'accountant'       THEN 40
    WHEN 'housekeeping'     THEN 20
    WHEN 'restaurant_staff' THEN 20
    WHEN 'maintenance'      THEN 20
  END
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
$$;

CREATE OR REPLACE FUNCTION public.has_min_role(_user_id uuid, _min public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.user_roles
    WHERE user_id=_user_id AND public.role_rank(role) >= public.role_rank(_min)
  )
$$;

CREATE OR REPLACE FUNCTION public.max_role(_user_id uuid)
RETURNS public.app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.user_roles WHERE user_id=_user_id
  ORDER BY public.role_rank(role) DESC LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.audit_role_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    VALUES (auth.uid(), 'role.grant', 'user_role', NEW.user_id::text,
      jsonb_build_object('role', NEW.role));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    VALUES (auth.uid(), 'role.revoke', 'user_role', OLD.user_id::text,
      jsonb_build_object('role', OLD.role));
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;

DROP TRIGGER IF EXISTS trg_audit_role_change ON public.user_roles;

CREATE TRIGGER trg_audit_role_change
AFTER INSERT OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.audit_role_change();
