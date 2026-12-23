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
ALTER TABLE public.ota_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "providers readable by staff" ON public.ota_providers FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'housekeeping'::public.app_role));
CREATE TRIGGER t_ota_providers_updated BEFORE UPDATE ON public.ota_providers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ CONNECTIONS ============
CREATE TABLE public.ota_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.ota_providers(id) ON DELETE RESTRICT,
  label text NOT NULL,
  status public.ota_connection_status NOT NULL DEFAULT 'draft',
  health public.ota_health NOT NULL DEFAULT 'unknown',
  credentials_ciphertext text,
  credential_hint text,
  credentials_expire_at timestamptz,
  external_property_id text,
  external_property_name text,
  commission_pct numeric(5,2) NOT NULL DEFAULT 15,
  sync_settings jsonb NOT NULL DEFAULT '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"interval_minutes":15,"auto_confirm":true}'::jsonb,
  tax_settings jsonb NOT NULL DEFAULT '{"gst_pct":12,"prices_include_tax":false}'::jsonb,
  wizard_step text NOT NULL DEFAULT 'provider',
  last_sync_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  last_error_at timestamptz,
  consecutive_failures integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ota_connections_provider ON public.ota_connections(provider_id);
CREATE INDEX idx_ota_connections_status ON public.ota_connections(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ota_connections TO authenticated;
GRANT ALL ON public.ota_connections TO service_role;
ALTER TABLE public.ota_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "connections read manager+" ON public.ota_connections FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "connections write owner+" ON public.ota_connections FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER t_ota_connections_updated BEFORE UPDATE ON public.ota_connections FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ ROOM MAPPINGS ============
CREATE TABLE public.ota_room_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  external_room_code text NOT NULL,
  external_room_name text,
  allocation integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_room_code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ota_room_mappings TO authenticated;
GRANT ALL ON public.ota_room_mappings TO service_role;
ALTER TABLE public.ota_room_mappings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "room maps read manager+" ON public.ota_room_mappings FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "room maps write owner+" ON public.ota_room_mappings FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER t_ota_room_mappings_updated BEFORE UPDATE ON public.ota_room_mappings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ RATE PLAN MAPPINGS ============
CREATE TABLE public.ota_rate_plan_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_mapping_id uuid REFERENCES public.ota_room_mappings(id) ON DELETE CASCADE,
  internal_plan_code text NOT NULL DEFAULT 'BAR',
  internal_plan_name text NOT NULL DEFAULT 'Best Available Rate',
  external_rate_plan_code text NOT NULL,
  external_rate_plan_name text,
  markup_pct numeric(6,2) NOT NULL DEFAULT 0,
  gst_pct numeric(5,2) NOT NULL DEFAULT 12,
  prices_include_tax boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_rate_plan_code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ota_rate_plan_mappings TO authenticated;
GRANT ALL ON public.ota_rate_plan_mappings TO service_role;
ALTER TABLE public.ota_rate_plan_mappings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rate maps read manager+" ON public.ota_rate_plan_mappings FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "rate maps write owner+" ON public.ota_rate_plan_mappings FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER t_ota_rate_plan_mappings_updated BEFORE UPDATE ON public.ota_rate_plan_mappings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ SYNC JOBS ============
CREATE TABLE public.ota_sync_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  kind public.ota_job_kind NOT NULL,
  status public.ota_job_status NOT NULL DEFAULT 'queued',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  result jsonb,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  run_after timestamptz NOT NULL DEFAULT now(),
  started_at timestamptz,
  finished_at timestamptz,
  error text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ota_jobs_queue ON public.ota_sync_jobs(status, run_after);
CREATE INDEX idx_ota_jobs_conn ON public.ota_sync_jobs(connection_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.ota_sync_jobs TO authenticated;
GRANT ALL ON public.ota_sync_jobs TO service_role;
ALTER TABLE public.ota_sync_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "jobs read manager+" ON public.ota_sync_jobs FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "jobs insert owner+" ON public.ota_sync_jobs FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE POLICY "jobs update owner+" ON public.ota_sync_jobs FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER t_ota_sync_jobs_updated BEFORE UPDATE ON public.ota_sync_jobs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ SYNC EVENTS (append-only) ============
CREATE TABLE public.ota_sync_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  job_id uuid REFERENCES public.ota_sync_jobs(id) ON DELETE SET NULL,
  direction text NOT NULL DEFAULT 'inbound',
  kind text NOT NULL,
  level text NOT NULL DEFAULT 'info',
  message text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  actor_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_ota_events_conn ON public.ota_sync_events(connection_id, created_at DESC);
GRANT SELECT, INSERT ON public.ota_sync_events TO authenticated;
GRANT ALL ON public.ota_sync_events TO service_role;
ALTER TABLE public.ota_sync_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "events read manager+" ON public.ota_sync_events FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "events insert staff" ON public.ota_sync_events FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

-- ============ OTA RESERVATION LEDGER ============
CREATE TABLE public.ota_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  external_booking_id text NOT NULL,
  external_status text NOT NULL DEFAULT 'new',
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  guest_name text NOT NULL,
  guest_email text,
  guest_phone text,
  check_in date NOT NULL,
  check_out date NOT NULL,
  rooms_count integer NOT NULL DEFAULT 1,
  adults integer NOT NULL DEFAULT 1,
  children integer NOT NULL DEFAULT 0,
  external_room_code text,
  gross_amount numeric(12,2) NOT NULL DEFAULT 0,
  commission_amount numeric(12,2) NOT NULL DEFAULT 0,
  net_amount numeric(12,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'INR',
  cancelled_at timestamptz,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_booking_id)
);
CREATE INDEX idx_ota_res_conn ON public.ota_reservations(connection_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.ota_reservations TO authenticated;
GRANT ALL ON public.ota_reservations TO service_role;
ALTER TABLE public.ota_reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ota res read staff" ON public.ota_reservations FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY "ota res insert staff" ON public.ota_reservations FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY "ota res update staff" ON public.ota_reservations FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE TRIGGER t_ota_reservations_updated BEFORE UPDATE ON public.ota_reservations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ RATE RULES ============
CREATE TABLE public.ota_rate_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind public.ota_rule_kind NOT NULL DEFAULT 'seasonal',
  room_type_id uuid REFERENCES public.room_types(id) ON DELETE CASCADE,
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  start_date date,
  end_date date,
  days_of_week integer[] NOT NULL DEFAULT '{}',
  adjustment_type text NOT NULL DEFAULT 'percent',
  adjustment_value numeric(10,2) NOT NULL DEFAULT 0,
  fixed_price numeric(12,2),
  min_stay integer,
  max_stay integer,
  min_advance_days integer,
  max_advance_days integer,
  stop_sell boolean NOT NULL DEFAULT false,
  priority integer NOT NULL DEFAULT 100,
  active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ota_rate_rules TO authenticated;
GRANT ALL ON public.ota_rate_rules TO service_role;
ALTER TABLE public.ota_rate_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rules read manager+" ON public.ota_rate_rules FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "rules write owner+" ON public.ota_rate_rules FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER t_ota_rate_rules_updated BEFORE UPDATE ON public.ota_rate_rules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ INVENTORY OVERRIDES ============
CREATE TABLE public.ota_inventory_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL REFERENCES public.room_types(id) ON DELETE CASCADE,
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  for_date date NOT NULL,
  available integer,
  blocked integer NOT NULL DEFAULT 0,
  stop_sell boolean NOT NULL DEFAULT false,
  closed_to_arrival boolean NOT NULL DEFAULT false,
  note text,
  published_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_type_id, connection_id, for_date)
);
CREATE INDEX idx_ota_inv_date ON public.ota_inventory_overrides(for_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ota_inventory_overrides TO authenticated;
GRANT ALL ON public.ota_inventory_overrides TO service_role;
ALTER TABLE public.ota_inventory_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inv read staff" ON public.ota_inventory_overrides FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY "inv write owner+" ON public.ota_inventory_overrides FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER t_ota_inv_updated BEFORE UPDATE ON public.ota_inventory_overrides FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ NOTIFICATION PREFERENCES ============
CREATE TABLE public.ota_notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  prefs jsonb NOT NULL DEFAULT '{"new_booking":true,"modification":true,"cancellation":true,"sync_failed":true,"api_outage":true,"credential_expiry":true,"pricing_conflict":true,"inventory_conflict":true,"overbooking_risk":true}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ota_notification_preferences TO authenticated;
GRANT ALL ON public.ota_notification_preferences TO service_role;
ALTER TABLE public.ota_notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own prefs" ON public.ota_notification_preferences FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER t_ota_prefs_updated BEFORE UPDATE ON public.ota_notification_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ SEED PROVIDER CATALOGUE ============
INSERT INTO public.ota_providers (slug,name,category,logo_text,website,description,integration_guide,auth_method,capabilities,rate_limit_per_min,requires_certification,self_service,default_commission_pct,sort_order) VALUES
('booking-com','Booking.com','ota','BC','https://connect.booking.com','World''s largest accommodation OTA. Two-way connectivity for rates, availability and reservations.','Requires a Booking.com Connectivity Partner agreement. Steps: 1) Apply to the Connectivity Partner Programme. 2) Complete XML certification for the Rates & Availability and Reservations APIs. 3) Booking.com issues machine-account credentials plus your Hotel ID. 4) Enter them here and map rooms/rate plans.','xml_credentials','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true,"content":true}'::jsonb,40,true,false,15,10),
('makemytrip','MakeMyTrip','ota','MMT','https://extranet.makemytrip.com','India''s largest online travel company. Connect via the MMT Connectivity (Ingommt) partner API.','Requires an Ingommt/MMT connectivity partnership. Steps: 1) Register your property on the MMT extranet. 2) Request channel-manager connectivity from your MMT account manager. 3) MMT issues API credentials and a Hotel Code. 4) Enter them here and map rooms/rate plans.','api_key','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true}'::jsonb,60,true,false,18,20),
('goibibo','Goibibo','ota','GO','https://extranet.go-mmt.com','Goibibo shares the Go-MMT connectivity stack with MakeMyTrip.','Managed through the same Go-MMT connectivity credentials as MakeMyTrip. Request Goibibo property mapping from your Go-MMT account manager, then enter credentials and the Goibibo Hotel Code.','api_key','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,60,true,false,18,30),
('airbnb','Airbnb','ota','AB','https://www.airbnb.com/partner','Airbnb''s API is available to approved software partners for listings, calendars and reservations.','Requires acceptance into the Airbnb Software Partner programme. Steps: 1) Apply as a software partner. 2) Complete the API review. 3) Each host authorises your app with OAuth. 4) Select the listing and map it to a room type.','oauth2','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"content":true}'::jsonb,50,true,false,15,40),
('agoda','Agoda','ota','AG','https://ycs.agoda.com','Agoda YCS connectivity for rates, availability and bookings across Asia-Pacific.','Requires Agoda Connectivity Partner approval. Steps: 1) Enrol your property in Agoda YCS. 2) Ask Agoda to enable channel-manager connectivity. 3) Complete Agoda certification. 4) Enter the issued credentials and Agoda Hotel ID.','xml_credentials','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,40,true,false,17,50),
('expedia','Expedia Group','ota','EX','https://developers.expediagroup.com','Expedia Partner Central connectivity via the Expedia QuickConnect / Rapid APIs.','Requires an Expedia Group connectivity agreement. Steps: 1) List the property on Expedia Partner Central. 2) Apply for QuickConnect certification. 3) Pass Expedia''s test cases. 4) Enter the issued credentials and EQC Hotel ID.','xml_credentials','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true}'::jsonb,40,true,false,16,60),
('hotels-com','Hotels.com','ota','HC','https://www.hotels.com','Part of Expedia Group — distributed through the same Expedia connectivity.','Hotels.com inventory is distributed via the Expedia Group connection. Connect Expedia Group first; Hotels.com then inherits rates and availability automatically.','xml_credentials','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true}'::jsonb,40,true,false,16,70),
('trip-com','Trip.com','ota','TC','https://ebooking.trip.com','Trip.com Group (Ctrip) connectivity for Asian and global demand.','Requires Trip.com Group connectivity onboarding. Steps: 1) Register on Trip.com eBooking. 2) Request channel-manager integration. 3) Complete Trip.com certification. 4) Enter credentials and the Trip.com Hotel ID.','api_key','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true,"modifications":true}'::jsonb,50,true,false,15,80),
('sandbox','AI Hotel OS Sandbox Channel','sandbox','SBX',NULL,'A fully functional simulated OTA. Generates realistic bookings, modifications, cancellations and API failures so you can test mappings, sync, alerts and analytics end to end.','No approval needed. Click Connect, name the channel, map at least one room type and activate. The sandbox will start producing bookings on each sync cycle.','none','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true,"content":true}'::jsonb,600,false,true,12,1),
('manual-import','Manual / CSV-JSON Import','manual','CSV',NULL,'For partners without an API. Paste or upload their reservation export and AI Hotel OS ingests it into the PMS, CRM and billing.','No approval needed. Connect, name the channel, map rooms, then use Import bookings on the connection to paste a JSON or CSV reservation export.','manual','{"pull_reservations":true,"push_inventory":false,"push_rates":false,"cancellations":true,"modifications":true}'::jsonb,600,false,true,10,2),
('regional-ota','Regional OTA (generic)','regional_ota','ROT',NULL,'Template for smaller regional OTAs that expose a REST or XML API.','Generic connector: supply the partner''s base URL and API key in the wizard. Verify their documented endpoints and rate limits before activating push sync.','api_key','{"pull_reservations":true,"push_inventory":true,"push_rates":true,"cancellations":true}'::jsonb,60,false,true,12,90),
('travel-agency','Travel Agency / TMC','travel_agency','TA',NULL,'Corporate travel agencies and TMCs booking on negotiated corporate rates.','Connect and map to corporate rate plans. Bookings received are tagged as corporate and can be attached to a company account for consolidated billing.','manual','{"pull_reservations":true,"push_rates":true,"cancellations":true}'::jsonb,120,false,true,8,100),
('wholesaler','Wholesaler / Bedbank','wholesaler','WS',NULL,'Bedbanks and wholesalers distributing static contracted rates.','Requires a signed contract and allotment agreement. Provide their API credentials, map contracted room types and set allocation per channel.','api_key','{"pull_reservations":true,"push_inventory":true,"push_rates":true}'::jsonb,60,true,false,20,110),
('gds','Global Distribution System','gds','GDS',NULL,'Amadeus, Sabre and Travelport distribution for travel-agent demand.','Requires a GDS representation agreement and chain code. Steps: 1) Sign with a GDS representation company. 2) Receive your chain/property codes. 3) Complete GDS certification. 4) Enter credentials here.','xml_credentials','{"push_inventory":true,"push_rates":true,"pull_reservations":true}'::jsonb,30,true,false,10,120);

-- ==================== migrations/20260808021813_ac731863-6cd5-45da-9e5f-e130b449b830.sql ====================
-- 1. property-level override rows must upsert (NULL connection_id was treated as distinct)
ALTER TABLE public.ota_inventory_overrides
  DROP CONSTRAINT IF EXISTS ota_inventory_overrides_room_type_id_connection_id_for_date_key;
DROP INDEX IF EXISTS public.ota_inventory_overrides_room_type_id_connection_id_for_date_key;
CREATE UNIQUE INDEX ota_inventory_overrides_room_type_id_connection_id_for_date_key
  ON public.ota_inventory_overrides (room_type_id, connection_id, for_date) NULLS NOT DISTINCT;

-- 2. new job kind
ALTER TYPE public.ota_job_kind ADD VALUE IF NOT EXISTS 'check_rate_parity';

-- 3. conflicts
CREATE TABLE IF NOT EXISTS public.ota_booking_conflicts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid REFERENCES public.ota_connections(id) ON DELETE SET NULL,
  ota_reservation_id uuid REFERENCES public.ota_reservations(id) ON DELETE SET NULL,
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  external_booking_id text,
  guest_name text,
  check_in date,
  check_out date,
  kind text NOT NULL DEFAULT 'overbooking',
  status text NOT NULL DEFAULT 'open',
  conflict_dates date[] NOT NULL DEFAULT '{}',
  offered_room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  auto_action text,
  resolution text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.ota_booking_conflicts TO authenticated;
GRANT ALL ON public.ota_booking_conflicts TO service_role;
ALTER TABLE public.ota_booking_conflicts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "conflicts_read_manager" ON public.ota_booking_conflicts
  FOR SELECT TO authenticated USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "conflicts_write_manager" ON public.ota_booking_conflicts
  FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_ota_conflicts_status ON public.ota_booking_conflicts (status, created_at DESC);
CREATE TRIGGER t_ota_conflicts_updated BEFORE UPDATE ON public.ota_booking_conflicts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. rate parity
CREATE TABLE IF NOT EXISTS public.ota_rate_parity_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id uuid NOT NULL REFERENCES public.ota_connections(id) ON DELETE CASCADE,
  room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  external_room_code text,
  for_date date NOT NULL,
  published_price numeric NOT NULL DEFAULT 0,
  channel_price numeric,
  delta numeric NOT NULL DEFAULT 0,
  delta_pct numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ok',
  note text,
  checked_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ota_rate_parity_checks TO authenticated;
GRANT ALL ON public.ota_rate_parity_checks TO service_role;
ALTER TABLE public.ota_rate_parity_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "parity_read_manager" ON public.ota_rate_parity_checks
  FOR SELECT TO authenticated USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_ota_parity_conn ON public.ota_rate_parity_checks (connection_id, checked_at DESC);
CREATE INDEX idx_ota_parity_status ON public.ota_rate_parity_checks (status, for_date);

-- 5. atomic availability hold / release
CREATE OR REPLACE FUNCTION public.ota_hold_inventory(
  _room_type_id uuid, _check_in date, _check_out date, _rooms integer DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date; base integer; cap integer; bad date[] := '{}';
BEGIN
  IF _room_type_id IS NULL OR _check_in IS NULL OR _check_out IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'skipped', true);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_room_type_id::text));
  SELECT count(*) INTO base FROM public.rooms
    WHERE room_type_id = _room_type_id AND status <> 'out_of_service';
  d := _check_in;
  WHILE d < _check_out LOOP
    SELECT COALESCE(available, base) - COALESCE(blocked, 0) INTO cap
      FROM public.ota_inventory_overrides
      WHERE room_type_id = _room_type_id AND connection_id IS NULL AND for_date = d;
    IF cap IS NULL THEN cap := base; END IF;
    IF cap < _rooms THEN bad := bad || d; END IF;
    d := d + 1;
  END LOOP;
  IF array_length(bad, 1) > 0 THEN
    RETURN jsonb_build_object('ok', false, 'base', base, 'conflict_dates', to_jsonb(bad));
  END IF;
  d := _check_in;
  WHILE d < _check_out LOOP
    INSERT INTO public.ota_inventory_overrides (room_type_id, connection_id, for_date, blocked, note)
    VALUES (_room_type_id, NULL, d, _rooms, 'auto: channel booking hold')
    ON CONFLICT (room_type_id, connection_id, for_date)
    DO UPDATE SET blocked = public.ota_inventory_overrides.blocked + _rooms, published_at = NULL;
    d := d + 1;
  END LOOP;
  RETURN jsonb_build_object('ok', true, 'base', base);
END $$;

CREATE OR REPLACE FUNCTION public.ota_release_inventory(
  _room_type_id uuid, _check_in date, _check_out date, _rooms integer DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date;
BEGIN
  IF _room_type_id IS NULL OR _check_in IS NULL OR _check_out IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'skipped', true);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(_room_type_id::text));
  d := _check_in;
  WHILE d < _check_out LOOP
    UPDATE public.ota_inventory_overrides
      SET blocked = GREATEST(0, blocked - _rooms), published_at = NULL
      WHERE room_type_id = _room_type_id AND connection_id IS NULL AND for_date = d;
    d := d + 1;
  END LOOP;
  RETURN jsonb_build_object('ok', true);
END $$;

REVOKE EXECUTE ON FUNCTION public.ota_hold_inventory(uuid, date, date, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.ota_release_inventory(uuid, date, date, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ota_hold_inventory(uuid, date, date, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ota_release_inventory(uuid, date, date, integer) TO authenticated, service_role;

-- 6. demo plugin provider (proves plugin-only onboarding)
INSERT INTO public.ota_providers (slug, name, category, logo_text, website, description, integration_guide,
  auth_method, capabilities, rate_limit_per_min, requires_certification, self_service,
  default_commission_pct, is_live, sort_order)
VALUES ('demo-partner', 'Demo Partner (plugin test)', 'sandbox', 'DP', null,
  'A mock channel added purely through the connector plugin folder — used to verify that new partners need no core code changes.',
  'No credentials required. Connect it, map a room type, and run a test sync.',
  'none', '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true,"content":false}'::jsonb,
  120, false, true, 12, true, 95)
ON CONFLICT (slug) DO NOTHING;

-- ==================== migrations/20260808021857_1dd71637-c93e-451c-b0b5-e64e722d81f0.sql ====================
REVOKE EXECUTE ON FUNCTION public.ota_hold_inventory(uuid, date, date, integer) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.ota_release_inventory(uuid, date, date, integer) FROM authenticated;

-- ==================== migrations/20260809133247_ee6cffe1-6d03-426a-83f0-0505909774f4.sql ====================
-- 1) next_invoice_number: allow trusted server (service_role) calls, revoke direct client access
CREATE OR REPLACE FUNCTION public.next_invoice_number(_fy text, _prefix text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE n integer;
BEGIN
  -- When invoked with an end-user session, require billing privileges.
  -- Trusted server-side calls (service_role, no auth.uid()) are pre-authorized in application code.
  IF auth.uid() IS NOT NULL AND NOT public.has_min_role(auth.uid(), 'receptionist'::public.app_role) THEN
    RAISE EXCEPTION 'insufficient privileges';
  END IF;
  INSERT INTO public.invoice_sequences(financial_year, last_number) VALUES (_fy, 1)
  ON CONFLICT (financial_year) DO UPDATE SET last_number = public.invoice_sequences.last_number + 1
  RETURNING last_number INTO n;
  RETURN _prefix || '/' || _fy || '/' || lpad(n::text, 5, '0');
END; $function$;

REVOKE ALL ON FUNCTION public.next_invoice_number(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_invoice_number(text, text) TO service_role;

-- 2) Functions not needed by any client or RLS policy: server-side only
REVOKE ALL ON FUNCTION public.max_role(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.max_role(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.signup_is_open() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.signup_is_open() TO service_role;

-- 3) role_rank: hierarchy helper must not be reachable by anonymous callers
REVOKE ALL ON FUNCTION public.role_rank(public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.role_rank(public.app_role) TO authenticated, service_role;

COMMENT ON FUNCTION public.role_rank(public.app_role) IS
  'Immutable role hierarchy ranking (super_admin 100 > hotel_owner 80 > general_manager 60 > receptionist/accountant 40 > housekeeping/restaurant_staff/maintenance 20). Fixed search_path, no table reads, cannot be influenced by user data.';

-- 4) invoice_sequences: writes only via next_invoice_number (service_role). Deny client writes explicitly.
DROP POLICY IF EXISTS invoice_sequences_no_client_writes ON public.invoice_sequences;
CREATE POLICY invoice_sequences_no_client_writes
  ON public.invoice_sequences AS RESTRICTIVE FOR ALL
  TO anon, authenticated
  USING (false) WITH CHECK (false);
REVOKE INSERT, UPDATE, DELETE ON public.invoice_sequences FROM anon, authenticated;

-- 5) AI conversations/messages: restrictive owner guard so no future permissive policy can widen access
DROP POLICY IF EXISTS aic_owner_only ON public.ai_conversations;
CREATE POLICY aic_owner_only
  ON public.ai_conversations AS RESTRICTIVE FOR ALL
  TO anon, authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS aim_owner_only ON public.ai_messages;
CREATE POLICY aim_owner_only
  ON public.ai_messages AS RESTRICTIVE FOR ALL
  TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = ai_messages.conversation_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = ai_messages.conversation_id AND c.user_id = auth.uid()));

-- ==================== migrations/20260809134026_dbd979d9-fa90-458d-942e-b5f22d56b438.sql ====================
ALTER TABLE public.guests
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS company_contact_id uuid REFERENCES public.company_contacts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS guests_full_name_lower_idx ON public.guests (lower(full_name));
CREATE INDEX IF NOT EXISTS guests_email_lower_idx ON public.guests (lower(email));
CREATE INDEX IF NOT EXISTS guests_phone_idx ON public.guests (phone);
CREATE INDEX IF NOT EXISTS guests_company_id_idx ON public.guests (company_id);
CREATE INDEX IF NOT EXISTS guests_company_contact_id_idx ON public.guests (company_contact_id);

-- Block bookings for blacklisted guests
CREATE OR REPLACE FUNCTION public.block_blacklisted_guest()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE blocked boolean;
BEGIN
  SELECT is_blacklisted INTO blocked FROM public.guests WHERE id = NEW.guest_id;
  IF COALESCE(blocked, false) AND NEW.status NOT IN ('cancelled', 'no_show') THEN
    RAISE EXCEPTION 'This guest is blacklisted and cannot be booked. Remove the blacklist flag first.';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_block_blacklisted_guest ON public.reservations;
CREATE TRIGGER trg_block_blacklisted_guest
  BEFORE INSERT OR UPDATE OF guest_id, status ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.block_blacklisted_guest();

-- Guest ID document storage: receptionist and above only
DROP POLICY IF EXISTS "guest_docs_read" ON storage.objects;
CREATE POLICY "guest_docs_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "guest_docs_insert" ON storage.objects;
CREATE POLICY "guest_docs_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "guest_docs_update" ON storage.objects;
CREATE POLICY "guest_docs_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

DROP POLICY IF EXISTS "guest_docs_delete" ON storage.objects;
CREATE POLICY "guest_docs_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'guest-documents' AND public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

-- ==================== migrations/20260810011241_0a42c9c3-995d-43d3-bcb2-8b5c4d14b385.sql ====================
-- 1. Reservation source / direct booking fields
ALTER TABLE public.reservations
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'front_desk',
  ADD COLUMN IF NOT EXISTS room_type_id uuid REFERENCES public.room_types(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS adults integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS children integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS booking_reference text;

CREATE UNIQUE INDEX IF NOT EXISTS reservations_booking_reference_key
  ON public.reservations(booking_reference) WHERE booking_reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS reservations_source_idx ON public.reservations(source);
CREATE INDEX IF NOT EXISTS reservations_dates_idx ON public.reservations(check_in, check_out);

-- 2. Revenue management settings per room type
CREATE TABLE IF NOT EXISTS public.revenue_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL UNIQUE REFERENCES public.room_types(id) ON DELETE CASCADE,
  min_price numeric NOT NULL DEFAULT 0,
  max_price numeric NOT NULL DEFAULT 0,
  target_occupancy numeric NOT NULL DEFAULT 75,
  aggressiveness numeric NOT NULL DEFAULT 1,
  auto_publish boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_settings TO authenticated;
GRANT ALL ON public.revenue_settings TO service_role;
ALTER TABLE public.revenue_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "revenue_settings_read" ON public.revenue_settings FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "revenue_settings_write" ON public.revenue_settings FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'hotel_owner'::public.app_role));
CREATE TRIGGER trg_revenue_settings_updated BEFORE UPDATE ON public.revenue_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Pricing recommendations
CREATE TABLE IF NOT EXISTS public.revenue_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type_id uuid NOT NULL REFERENCES public.room_types(id) ON DELETE CASCADE,
  for_date date NOT NULL,
  current_price numeric NOT NULL,
  recommended_price numeric NOT NULL,
  occupancy_pct numeric NOT NULL DEFAULT 0,
  pace_delta integer NOT NULL DEFAULT 0,
  reason text NOT NULL,
  source text NOT NULL DEFAULT 'engine',
  status text NOT NULL DEFAULT 'pending',
  applied_by uuid,
  applied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_type_id, for_date, status)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.revenue_recommendations TO authenticated;
GRANT ALL ON public.revenue_recommendations TO service_role;
ALTER TABLE public.revenue_recommendations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "revenue_recs_read" ON public.revenue_recommendations FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY "revenue_recs_write" ON public.revenue_recommendations FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER trg_revenue_recs_updated BEFORE UPDATE ON public.revenue_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Shared nightly price engine (mirrors the app-side rate rule engine)
CREATE OR REPLACE FUNCTION public.effective_nightly_price(_room_type_id uuid, _for_date date)
RETURNS numeric
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  price numeric;
  r record;
  adv integer := GREATEST(0, _for_date - CURRENT_DATE);
BEGIN
  SELECT base_price INTO price FROM public.room_types WHERE id = _room_type_id;
  IF price IS NULL THEN RETURN NULL; END IF;
  FOR r IN
    SELECT * FROM public.ota_rate_rules
    WHERE active
      AND connection_id IS NULL
      AND (room_type_id IS NULL OR room_type_id = _room_type_id)
      AND (start_date IS NULL OR _for_date >= start_date)
      AND (end_date IS NULL OR _for_date <= end_date)
      AND (coalesce(array_length(days_of_week, 1), 0) = 0
           OR EXTRACT(DOW FROM _for_date)::int = ANY(days_of_week))
      AND (min_advance_days IS NULL OR adv >= min_advance_days)
      AND (max_advance_days IS NULL OR adv <= max_advance_days)
    ORDER BY priority ASC
  LOOP
    IF r.fixed_price IS NOT NULL THEN price := r.fixed_price;
    ELSIF r.adjustment_type = 'percent' THEN price := price * (1 + r.adjustment_value / 100.0);
    ELSE price := price + r.adjustment_value;
    END IF;
  END LOOP;
  RETURN GREATEST(0, round(price));
END; $$;
REVOKE ALL ON FUNCTION public.effective_nightly_price(uuid, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.effective_nightly_price(uuid, date) TO authenticated, service_role;

-- 5. Public availability search (no table exposed to anon)
CREATE OR REPLACE FUNCTION public.public_availability(_check_in date, _check_out date, _guests integer DEFAULT 1)
RETURNS TABLE (
  room_type_id uuid, name text, description text, capacity integer,
  base_price numeric, nightly_price numeric, nights integer, total numeric, available integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE nights_i integer;
BEGIN
  IF _check_in IS NULL OR _check_out IS NULL OR _check_out <= _check_in THEN
    RAISE EXCEPTION 'Check-out must be after check-in';
  END IF;
  IF _check_in < CURRENT_DATE - 1 THEN RAISE EXCEPTION 'Check-in cannot be in the past'; END IF;
  IF _check_out - _check_in > 30 THEN RAISE EXCEPTION 'Maximum stay is 30 nights'; END IF;
  IF _check_in > CURRENT_DATE + 400 THEN RAISE EXCEPTION 'Bookings open up to 400 days ahead'; END IF;
  nights_i := _check_out - _check_in;

  RETURN QUERY
  WITH days AS (
    SELECT generate_series(_check_in, _check_out - 1, interval '1 day')::date AS d
  ),
  stock AS (
    SELECT rt.id, count(r.id)::int AS total_rooms
    FROM public.room_types rt
    LEFT JOIN public.rooms r ON r.room_type_id = rt.id AND r.status <> 'out_of_service'
    GROUP BY rt.id
  ),
  used AS (
    SELECT s.id AS rt_id, d.d,
      (SELECT count(*) FROM public.reservations res
        LEFT JOIN public.rooms rm ON rm.id = res.room_id
        WHERE coalesce(rm.room_type_id, res.room_type_id) = s.id
          AND res.status IN ('pending','confirmed','checked_in')
          AND res.check_in <= d.d AND res.check_out > d.d)::int AS booked,
      coalesce((SELECT max(o.blocked) FROM public.ota_inventory_overrides o
        WHERE o.room_type_id = s.id AND o.connection_id IS NULL AND o.for_date = d.d), 0)::int AS blocked,
      coalesce((SELECT bool_or(o.stop_sell) FROM public.ota_inventory_overrides o
        WHERE o.room_type_id = s.id AND o.connection_id IS NULL AND o.for_date = d.d), false) AS stop_sell
    FROM stock s CROSS JOIN days d
  ),
  per_type AS (
    SELECT u.rt_id,
      min(GREATEST(0, s.total_rooms - u.booked - u.blocked))::int AS avail,
      bool_or(u.stop_sell) AS stopped
    FROM used u JOIN stock s ON s.id = u.rt_id
    GROUP BY u.rt_id
  ),
  priced AS (
    SELECT d.rt_id, sum(public.effective_nightly_price(d.rt_id, d.d)) AS total_price,
           round(avg(public.effective_nightly_price(d.rt_id, d.d))) AS avg_price
    FROM (SELECT s.id AS rt_id, days.d FROM stock s CROSS JOIN days) d
    GROUP BY d.rt_id
  )
  SELECT rt.id, rt.name, rt.description, rt.capacity, rt.base_price,
         p.avg_price, nights_i, p.total_price,
         CASE WHEN pt.stopped THEN 0 ELSE pt.avail END
  FROM public.room_types rt
  JOIN per_type pt ON pt.rt_id = rt.id
  JOIN priced p ON p.rt_id = rt.id
  WHERE rt.capacity >= GREATEST(1, coalesce(_guests, 1))
  ORDER BY p.avg_price;
END; $$;
REVOKE ALL ON FUNCTION public.public_availability(date, date, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_availability(date, date, integer) TO anon, authenticated, service_role;

-- 6. Public direct booking creation
CREATE OR REPLACE FUNCTION public.create_direct_booking(
  _full_name text, _email text, _phone text, _room_type_id uuid,
  _check_in date, _check_out date, _adults integer DEFAULT 1,
  _children integer DEFAULT 0, _notes text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  avail record; g_id uuid; ref text; res_id uuid; nights integer;
BEGIN
  IF coalesce(btrim(_full_name), '') = '' THEN RAISE EXCEPTION 'Name is required'; END IF;
  IF coalesce(btrim(_email), '') = '' OR _email NOT LIKE '%@%.%' THEN RAISE EXCEPTION 'A valid email is required'; END IF;
  IF length(_full_name) > 120 OR length(_email) > 255 OR length(coalesce(_phone,'')) > 40
     OR length(coalesce(_notes,'')) > 500 THEN RAISE EXCEPTION 'Input too long'; END IF;
  IF coalesce(_adults,1) < 1 OR coalesce(_adults,1) > 10 OR coalesce(_children,0) < 0 OR coalesce(_children,0) > 10 THEN
    RAISE EXCEPTION 'Invalid guest count';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(_room_type_id::text));

  SELECT * INTO avail FROM public.public_availability(_check_in, _check_out, _adults + _children)
   WHERE room_type_id = _room_type_id;
  IF avail IS NULL OR avail.available < 1 THEN
    RAISE EXCEPTION 'Those dates just sold out for this room type. Please pick different dates.';
  END IF;
  nights := _check_out - _check_in;

  SELECT id INTO g_id FROM public.guests WHERE lower(email) = lower(btrim(_email)) LIMIT 1;
  IF g_id IS NULL THEN
    INSERT INTO public.guests (full_name, email, phone)
    VALUES (btrim(_full_name), lower(btrim(_email)), nullif(btrim(coalesce(_phone,'')), ''))
    RETURNING id INTO g_id;
  END IF;

  ref := 'WEB-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));

  INSERT INTO public.reservations (
    guest_id, room_type_id, check_in, check_out, status, total, notes,
    source, adults, children, booking_reference, booking_type
  ) VALUES (
    g_id, _room_type_id, _check_in, _check_out, 'confirmed', avail.total,
    nullif(btrim(coalesce(_notes,'')), ''), 'direct_web',
    coalesce(_adults,1), coalesce(_children,0), ref, 'individual'
  ) RETURNING id INTO res_id;

  PERFORM public.ota_hold_inventory(_room_type_id, _check_in, _check_out, 1);

  INSERT INTO public.audit_logs (action, entity_type, entity_id, metadata)
  VALUES ('booking.direct_web', 'reservation', res_id::text,
    jsonb_build_object('reference', ref, 'nights', nights, 'total', avail.total));

  RETURN jsonb_build_object(
    'ok', true, 'reference', ref, 'reservation_id', res_id,
    'nights', nights, 'total', avail.total, 'nightly', avail.nightly_price
  );
END; $$;
REVOKE ALL ON FUNCTION public.create_direct_booking(text, text, text, uuid, date, date, integer, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_direct_booking(text, text, text, uuid, date, date, integer, integer, text) TO anon, authenticated, service_role;

-- ==================== migrations/20260903050313_8e0d138b-1384-466a-9347-1ed6c32fdbba.sql ====================
-- ============ MARKET INTELLIGENCE (city events / demand signals) ============

CREATE TABLE public.market_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('concert','sports','conference','exhibition','festival','wedding_season','religious','political','public_holiday','other')),
  city text NOT NULL DEFAULT '',
  venue text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  expected_attendance integer CHECK (expected_attendance IS NULL OR expected_attendance >= 0),
  impact_score integer NOT NULL DEFAULT 50 CHECK (impact_score BETWEEN 0 AND 100),
  demand_level text NOT NULL DEFAULT 'moderate' CHECK (demand_level IN ('low','moderate','high','extreme')),
  suggested_multiplier numeric(4,2) NOT NULL DEFAULT 1.00 CHECK (suggested_multiplier BETWEEN 0.50 AND 3.00),
  summary text,
  source_name text,
  source_url text,
  is_manual boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'detected' CHECK (status IN ('detected','confirmed','dismissed','applied')),
  applied_at timestamptz,
  applied_by uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX market_events_dedupe_idx
  ON public.market_events (lower(title), start_date, lower(city));
CREATE INDEX market_events_start_date_idx ON public.market_events (start_date);
CREATE INDEX market_events_status_idx ON public.market_events (status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.market_events TO authenticated;
GRANT ALL ON public.market_events TO service_role;
ALTER TABLE public.market_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY market_events_read ON public.market_events FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY market_events_write ON public.market_events FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY market_events_update ON public.market_events FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY market_events_delete ON public.market_events FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER market_events_set_updated_at
  BEFORE UPDATE ON public.market_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------- scan history ----------------
CREATE TABLE public.market_event_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city text NOT NULL DEFAULT '',
  model text,
  events_found integer NOT NULL DEFAULT 0,
  events_new integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'success' CHECK (status IN ('success','failed','partial')),
  error text,
  ran_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX market_event_scans_created_idx ON public.market_event_scans (created_at DESC);

GRANT SELECT, INSERT ON public.market_event_scans TO authenticated;
GRANT ALL ON public.market_event_scans TO service_role;
ALTER TABLE public.market_event_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY market_scans_read ON public.market_event_scans FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY market_scans_insert ON public.market_event_scans FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

-- ---------------- settings (single row) ----------------
CREATE TABLE public.market_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton boolean NOT NULL DEFAULT true UNIQUE,
  city text NOT NULL DEFAULT '',
  state text,
  country text NOT NULL DEFAULT 'India',
  notify_min_impact integer NOT NULL DEFAULT 60 CHECK (notify_min_impact BETWEEN 0 AND 100),
  auto_scan_enabled boolean NOT NULL DEFAULT true,
  last_scan_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.market_settings TO authenticated;
GRANT ALL ON public.market_settings TO service_role;
ALTER TABLE public.market_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY market_settings_read ON public.market_settings FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY market_settings_insert ON public.market_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE POLICY market_settings_update ON public.market_settings FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE TRIGGER market_settings_set_updated_at
  BEFORE UPDATE ON public.market_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.market_settings (singleton, city, state, country)
SELECT true, COALESCE(NULLIF(h.city, ''), ''), h.state, 'India'
FROM public.hotel_settings h
LIMIT 1
ON CONFLICT (singleton) DO NOTHING;

INSERT INTO public.market_settings (singleton) VALUES (true)
ON CONFLICT (singleton) DO NOTHING;

-- ==================== migrations/20260904014651_c2e9a3ab-1bd1-4699-9401-25926796a1b8.sql ====================
CREATE TABLE public.folio_charges (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  guest_id uuid REFERENCES public.guests(id) ON DELETE SET NULL,
  service_id uuid REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'room',
  description text NOT NULL,
  hsn_sac text NOT NULL DEFAULT '996311',
  quantity numeric NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  rate numeric NOT NULL DEFAULT 12,
  amount numeric NOT NULL DEFAULT 0,
  charge_date date NOT NULL DEFAULT CURRENT_DATE,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  posted_by uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.folio_charges TO authenticated;
GRANT ALL ON public.folio_charges TO service_role;

ALTER TABLE public.folio_charges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "folio read staff+" ON public.folio_charges FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY "folio write staff+" ON public.folio_charges FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY "folio update staff+" ON public.folio_charges FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY "folio delete manager+" ON public.folio_charges FOR DELETE TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));

CREATE INDEX idx_folio_charges_reservation ON public.folio_charges(reservation_id);
CREATE INDEX idx_folio_charges_invoice ON public.folio_charges(invoice_id);

CREATE TRIGGER t_folio_updated BEFORE UPDATE ON public.folio_charges
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS notes text;

CREATE POLICY "payments settle receptionist+" ON public.payments FOR UPDATE TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));

-- ==================== migrations/20260908035713_8574395f-0533-49b2-861b-9ec083df65e4.sql ====================
INSERT INTO public.ota_providers (slug, name, category, logo_text, website, description, integration_guide,
  auth_method, capabilities, rate_limit_per_min, requires_certification, self_service,
  default_commission_pct, is_live, sort_order)
VALUES ('channel-manager', 'Channel Manager (live sync)', 'ota', 'CM', 'https://channex.io',
  'One live connection that distributes your rates and availability to every OTA wired up in your channel manager (Booking.com, Expedia, Agoda, MakeMyTrip and more) and pulls their bookings back into AI Hotel OS.',
  E'1. In your channel manager, create a user API key with property, room type, rate plan, availability, restriction and booking access.\n2. Enter the API base URL (e.g. https://staging.channex.io/api/v1) and that API key here.\n3. Validate, pick your property, then map each room type and rate plan.\n4. Run the test sync. Availability and rate publishing then go out live to every connected OTA.\n\nNo credentials yet? Point the API URL at this app''s built-in test service at /api/public/mock/channex and use the API key "mock-key" to walk the full flow first.',
  'api_key', '{"pull_reservations":true,"push_inventory":true,"push_rates":true,"push_restrictions":true,"cancellations":true,"modifications":true,"content":false}'::jsonb,
  120, false, true, 15, true, 5)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, category = EXCLUDED.category, logo_text = EXCLUDED.logo_text,
  website = EXCLUDED.website, description = EXCLUDED.description, integration_guide = EXCLUDED.integration_guide,
  auth_method = EXCLUDED.auth_method, capabilities = EXCLUDED.capabilities,
  rate_limit_per_min = EXCLUDED.rate_limit_per_min, requires_certification = EXCLUDED.requires_certification,
  self_service = EXCLUDED.self_service, default_commission_pct = EXCLUDED.default_commission_pct,
  is_live = EXCLUDED.is_live, sort_order = EXCLUDED.sort_order;

-- ==================== migrations/20261017000000_crm_marketing_phase2.sql ====================
-- ============ CRM & MARKETING (Phase 2) ============

-- Guest segments (dynamic, AI-driven)
CREATE TABLE public.guest_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'dynamic' CHECK (category IN ('vip','business','leisure','wedding','corporate','at-risk','loyal','dynamic')),
  rules JSONB NOT NULL DEFAULT '{}'::jsonb, -- segment membership rules evaluated by AI
  is_ai_driven BOOLEAN NOT NULL DEFAULT true,
  member_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_segments TO authenticated;
GRANT ALL ON public.guest_segments TO service_role;
ALTER TABLE public.guest_segments ENABLE ROW LEVEL SECURITY;
CREATE POLICY guest_segments_read ON public.guest_segments FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY guest_segments_write ON public.guest_segments FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER guest_segments_set_updated_at
  BEFORE UPDATE ON public.guest_segments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Guest -> segment assignments (calculated by AI)
CREATE TABLE public.guest_segment_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segment_id UUID NOT NULL REFERENCES public.guest_segments(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  confidence INTEGER NOT NULL DEFAULT 100 CHECK (confidence BETWEEN 0 AND 100),
  assigned_by TEXT NOT NULL DEFAULT 'ai', -- 'ai' or 'manual'
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(segment_id, guest_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_segment_memberships TO authenticated;
GRANT ALL ON public.guest_segment_memberships TO service_role;
ALTER TABLE public.guest_segment_memberships ENABLE ROW LEVEL SECURITY;
CREATE POLICY guest_segment_memberships_read ON public.guest_segment_memberships FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY guest_segment_memberships_write ON public.guest_segment_memberships FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_guest_segment_memberships_guest ON public.guest_segment_memberships(guest_id);
CREATE INDEX idx_guest_segment_memberships_segment ON public.guest_segment_memberships(segment_id);

-- Marketing campaigns (email/SMS/WhatsApp)
CREATE TABLE public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email','sms','whatsapp')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','sending','sent','paused','archived')),
  segment_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  template TEXT,
  subject TEXT,
  body TEXT,
  send_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_campaigns TO authenticated;
GRANT ALL ON public.marketing_campaigns TO service_role;
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY marketing_campaigns_read ON public.marketing_campaigns FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY marketing_campaigns_write ON public.marketing_campaigns FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER marketing_campaigns_set_updated_at
  BEFORE UPDATE ON public.marketing_campaigns FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Campaign recipients (targeting + delivery status)
CREATE TABLE public.campaign_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','delivered','opened','clicked','bounced','failed')),
  sent_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  external_message_id TEXT,
  UNIQUE(campaign_id, guest_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_recipients TO authenticated;
GRANT ALL ON public.campaign_recipients TO service_role;
ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY campaign_recipients_read ON public.campaign_recipients FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY campaign_recipients_write ON public.campaign_recipients FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_campaign_recipients_campaign ON public.campaign_recipients(campaign_id);
CREATE INDEX idx_campaign_recipients_guest ON public.campaign_recipients(guest_id);
CREATE INDEX idx_campaign_recipients_status ON public.campaign_recipients(status);

-- Campaign metrics (aggregated open/click/conversion)
CREATE TABLE public.campaign_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  sent INTEGER NOT NULL DEFAULT 0,
  delivered INTEGER NOT NULL DEFAULT 0,
  opened INTEGER NOT NULL DEFAULT 0,
  clicked INTEGER NOT NULL DEFAULT 0,
  converted INTEGER NOT NULL DEFAULT 0,
  revenue NUMERIC(12,2) NOT NULL DEFAULT 0,
  UNIQUE(campaign_id, date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_metrics TO authenticated;
GRANT ALL ON public.campaign_metrics TO service_role;
ALTER TABLE public.campaign_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY campaign_metrics_read ON public.campaign_metrics FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY campaign_metrics_write ON public.campaign_metrics FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_campaign_metrics_campaign ON public.campaign_metrics(campaign_id);

-- Loyalty program tier rules
CREATE TABLE public.loyalty_program (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier_name TEXT NOT NULL,
  tier_level INTEGER NOT NULL UNIQUE,
  min_points INTEGER NOT NULL DEFAULT 0,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  perks TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.loyalty_program TO authenticated;
GRANT ALL ON public.loyalty_program TO service_role;
ALTER TABLE public.loyalty_program ENABLE ROW LEVEL SECURITY;
CREATE POLICY loyalty_program_read ON public.loyalty_program FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY loyalty_program_write ON public.loyalty_program FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER loyalty_program_set_updated_at
  BEFORE UPDATE ON public.loyalty_program FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Loyalty transactions (points earn/burn history)
CREATE TABLE public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'earn' CHECK (type IN ('earn','burn','adjust','expire')),
  points INTEGER NOT NULL DEFAULT 0,
  balance_after INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  reference_type TEXT,
  reference_id UUID,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.loyalty_transactions TO authenticated;
GRANT ALL ON public.loyalty_transactions TO service_role;
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY loyalty_transactions_read ON public.loyalty_transactions FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY loyalty_transactions_write ON public.loyalty_transactions FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_loyalty_transactions_guest ON public.loyalty_transactions(guest_id);
CREATE INDEX idx_loyalty_transactions_created ON public.loyalty_transactions(created_at DESC);

-- Guest preferences (detailed, structured)
CREATE TABLE public.guest_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL UNIQUE REFERENCES public.guests(id) ON DELETE CASCADE,
  room_type TEXT,
  floor INTEGER,
  pillow TEXT,
  dietary TEXT[],
  allergies TEXT[],
  language TEXT,
  newspaper BOOLEAN DEFAULT false,
  wake_up_call TIME,
  minibar_pref TEXT[],
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_preferences TO authenticated;
GRANT ALL ON public.guest_preferences TO service_role;
ALTER TABLE public.guest_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY guest_preferences_read ON public.guest_preferences FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY guest_preferences_write ON public.guest_preferences FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER guest_preferences_set_updated_at
  BEFORE UPDATE ON public.guest_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Guest communications (all touchpoints)
CREATE TABLE public.guest_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id UUID NOT NULL REFERENCES public.guests(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email','sms','whatsapp','call','in-person')),
  direction TEXT NOT NULL DEFAULT 'outbound' CHECK (direction IN ('inbound','outbound')),
  subject TEXT,
  body TEXT,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','delivered','read','failed')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  campaign_id UUID REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  external_message_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.guest_communications TO authenticated;
GRANT ALL ON public.guest_communications TO service_role;
ALTER TABLE public.guest_communications ENABLE ROW LEVEL SECURITY;
CREATE POLICY guest_communications_read ON public.guest_communications FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE POLICY guest_communications_write ON public.guest_communications FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX idx_guest_communications_guest ON public.guest_communications(guest_id);
CREATE INDEX idx_guest_communications_created ON public.guest_communications(created_at DESC);

-- Seed loyalty tiers
INSERT INTO public.loyalty_program (tier_name, tier_level, min_points, benefits, perks) VALUES
  ('Member', 1, 0, '[]'::jsonb, ARRAY[]::text[]),
  ('Silver', 2, 500, '["late_checkout","room_upgrade"]'::jsonb, ARRAY['Late checkout (2 PM)', 'Room upgrade subject to availability']),
  ('Gold', 3, 1500, '["late_checkout","room_upgrade","welcome_amenity","points_bonus"]'::jsonb, ARRAY['Late checkout (4 PM)', 'Guaranteed room upgrade', 'Welcome amenity', '10% points bonus']),
  ('Platinum', 4, 4000, '["late_checkout","room_upgrade","welcome_amenity","points_bonus","lounge_access","priority_reservations"]'::jsonb, ARRAY['Late checkout (6 PM)', 'Suite upgrade subject to availability', 'Welcome amenity', '15% points bonus', 'Executive lounge access', 'Priority reservations']),
  ('Diamond', 5, 10000, '["late_checkout","room_upgrade","welcome_amenity","points_bonus","lounge_access","priority_reservations","personal_host"]'::jsonb, ARRAY['Late checkout (8 PM)', 'Suite upgrade guaranteed', 'Welcome amenity', '20% points bonus', 'Executive lounge access', 'Priority reservations', 'Personal host']);

-- ==================== migrations/20261018000000_operations_phase3.sql ====================
-- =========== PHASE 3: OPERATIONS ===========
-- Housekeeping checklists, Maintenance work orders, Asset inventory

-- =========== HOUSEKEEPING CHECKLISTS ===========
CREATE TABLE IF NOT EXISTS public.housekeeping_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type text NOT NULL,
  name text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.housekeeping_checklists TO authenticated;
GRANT ALL ON public.housekeeping_checklists TO service_role;
ALTER TABLE public.housekeeping_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "hkcl read all staff" ON public.housekeeping_checklists FOR SELECT TO authenticated USING (true);
CREATE POLICY "hkcl write manager+" ON public.housekeeping_checklists FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER t_hkcl_updated BEFORE UPDATE ON public.housekeeping_checklists FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== MAINTENANCE WORK ORDERS ===========
CREATE TABLE IF NOT EXISTS public.maintenance_work_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid REFERENCES public.maintenance_tickets(id) ON DELETE SET NULL,
  vendor_name text,
  po_number text,
  invoice_url text,
  amount numeric(12,2),
  warranty_expiry date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','closed')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.maintenance_work_orders TO authenticated;
GRANT ALL ON public.maintenance_work_orders TO service_role;
ALTER TABLE public.maintenance_work_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mwo read all staff" ON public.maintenance_work_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "mwo write manager+" ON public.maintenance_work_orders FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER t_mwo_updated BEFORE UPDATE ON public.maintenance_work_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== PREVENTIVE MAINTENANCE ===========
CREATE TABLE IF NOT EXISTS public.preventive_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid,
  title text NOT NULL,
  description text,
  frequency_days int NOT NULL DEFAULT 30,
  last_done_at timestamptz,
  next_due_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.preventive_maintenance TO authenticated;
GRANT ALL ON public.preventive_maintenance TO service_role;
ALTER TABLE public.preventive_maintenance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pm read all staff" ON public.preventive_maintenance FOR SELECT TO authenticated USING (true);
CREATE POLICY "pm write manager+" ON public.preventive_maintenance FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE TRIGGER t_pm_updated BEFORE UPDATE ON public.preventive_maintenance FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== ASSET INVENTORY ===========
CREATE TABLE IF NOT EXISTS public.asset_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  location text,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  serial_number text,
  purchase_date date,
  purchase_cost numeric(12,2),
  warranty_expiry date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','in_repair','retired','lost')),
  condition text NOT NULL DEFAULT 'good' CHECK (condition IN ('excellent','good','fair','poor')),
  notes text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.asset_inventory TO authenticated;
GRANT ALL ON public.asset_inventory TO service_role;
ALTER TABLE public.asset_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "asset read all staff" ON public.asset_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "asset write manager+" ON public.asset_inventory FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE INDEX IF NOT EXISTS idx_asset_category ON public.asset_inventory(category);
CREATE INDEX IF NOT EXISTS idx_asset_status ON public.asset_inventory(status);
CREATE INDEX IF NOT EXISTS idx_asset_room ON public.asset_inventory(room_id);
CREATE TRIGGER t_asset_updated BEFORE UPDATE ON public.asset_inventory FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==================== migrations/20261018020000_payments_phase4.sql ====================
-- =========== PHASE 4: PAYMENTS ===========
-- Payment gateway integration: payment orders, immutable event log, refunds.
-- All monetary amounts are stored in integer paise. Currency is explicit (ISO 4217).

-- =========== PAYMENT ORDERS ===========
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE SET NULL,
  guest_id uuid,
  amount_paise bigint NOT NULL CHECK (amount_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','authorized','captured','failed','refunded','partially_refunded','voided')),
  gateway text NOT NULL DEFAULT 'sandbox' CHECK (gateway IN ('sandbox','razorpay','stripe')),
  gateway_reference text UNIQUE,
  idempotency_key text UNIQUE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_orders TO authenticated;
GRANT ALL ON public.payment_orders TO service_role;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payment_orders read own" ON public.payment_orders FOR SELECT TO authenticated
  USING (guest_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.reservations r WHERE r.id = payment_orders.reservation_id AND r.guest_id = auth.uid()
  ));
CREATE POLICY "payment_orders write staff" ON public.payment_orders FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE INDEX IF NOT EXISTS idx_payment_orders_reservation ON public.payment_orders(reservation_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON public.payment_orders(status);
CREATE INDEX IF NOT EXISTS idx_payment_orders_gateway_ref ON public.payment_orders(gateway_reference);
CREATE INDEX IF NOT EXISTS idx_payment_orders_idempotency ON public.payment_orders(idempotency_key);
CREATE TRIGGER t_payment_orders_updated BEFORE UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== PAYMENT EVENTS ===========
-- Immutable, append-only webhook/event history. Idempotency key prevents double-processing.
CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_order_id uuid NOT NULL REFERENCES public.payment_orders(id) ON DELETE CASCADE,
  gateway text NOT NULL,
  event_type text NOT NULL,
  gateway_event_id text NOT NULL,
  idempotency_key text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  signature_valid boolean NOT NULL DEFAULT false,
  processed boolean NOT NULL DEFAULT false,
  processing_error text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_events TO authenticated;
GRANT ALL ON public.payment_events TO service_role;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payment_events read own" ON public.payment_events FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.payment_orders po WHERE po.id = payment_events.payment_order_id
      AND (po.guest_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.reservations r WHERE r.id = po.reservation_id AND r.guest_id = auth.uid()
      ))
  ));
CREATE POLICY "payment_events write staff" ON public.payment_events FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_events_idempotency ON public.payment_events(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_payment_events_order ON public.payment_events(payment_order_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_gateway_event ON public.payment_events(gateway_event_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_processed ON public.payment_events(processed);

-- =========== REFUNDS ===========
CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_order_id uuid NOT NULL REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed','reversed')),
  gateway_reference text UNIQUE,
  idempotency_key text UNIQUE,
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.refunds TO authenticated;
GRANT ALL ON public.refunds TO service_role;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "refunds read own" ON public.refunds FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.payment_orders po WHERE po.id = refunds.payment_order_id
      AND (po.guest_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.reservations r WHERE r.id = po.reservation_id AND r.guest_id = auth.uid()
      ))
  ));
CREATE POLICY "refunds write staff" ON public.refunds FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'receptionist'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'receptionist'::public.app_role));
CREATE INDEX IF NOT EXISTS idx_refunds_order ON public.refunds(payment_order_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refunds(status);
CREATE INDEX IF NOT EXISTS idx_refunds_gateway_ref ON public.refunds(gateway_reference);
CREATE INDEX IF NOT EXISTS idx_refunds_idempotency ON public.refunds(idempotency_key);
CREATE TRIGGER t_refunds_updated BEFORE UPDATE ON public.refunds FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== HELPER: capture paise from decimal amount ===========
CREATE OR REPLACE FUNCTION public.amount_to_paise(amount numeric, currency text)
RETURNS bigint LANGUAGE sql IMMUTABLE AS $$
  SELECT round((amount::numeric * 100)::numeric)::bigint;
$$;

COMMENT ON TABLE public.payment_orders IS 'Payment gateway orders (sandbox, razorpay, stripe). All amounts in integer paise.';
COMMENT ON TABLE public.payment_events IS 'Immutable webhook/event history for payment orders.';
COMMENT ON TABLE public.refunds IS 'Refund records for captured payments.';

-- ==================== migrations/20261018030000_payment_gateway_credentials.sql ====================
-- =========== PHASE 4: PAYMENTS (PRODUCTION CREDENTIALS) ===========
-- Encrypted payment gateway credential storage.
-- Credentials are encrypted at rest using PAYMENT_CREDENTIAL_KEY (AES-256-GCM)
-- and never logged or returned in plaintext (only a trailing-hint is exposed).

CREATE TABLE IF NOT EXISTS public.payment_gateway_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid,
  gateway text NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay','stripe')),
  label text NOT NULL DEFAULT 'Gateway credentials',
  environment text NOT NULL DEFAULT 'test' CHECK (environment IN ('test','live')),
  credentials_ciphertext text NOT NULL,
  credential_hint text NOT NULL, -- e.g. "rzr_test_••••4f2a" or "sk_test_••••4f2a"
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_gateway_credentials TO authenticated;
GRANT ALL ON public.payment_gateway_credentials TO service_role;
ALTER TABLE public.payment_gateway_credentials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pgc read staff" ON public.payment_gateway_credentials FOR SELECT TO authenticated
  USING (public.has_min_role(auth.uid(), 'accountant'::public.app_role));
CREATE POLICY "pgc write manager+" ON public.payment_gateway_credentials FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'general_manager'::public.app_role))
  WITH CHECK (public.has_min_role(auth.uid(), 'general_manager'::public.app_role));
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_gateway_credentials_active
  ON public.payment_gateway_credentials(gateway, environment)
  WHERE (is_active = true);
CREATE INDEX IF NOT EXISTS idx_payment_gateway_credentials_property ON public.payment_gateway_credentials(property_id);
CREATE TRIGGER t_payment_gateway_credentials_updated BEFORE UPDATE ON public.payment_gateway_credentials FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

COMMENT ON TABLE public.payment_gateway_credentials IS 'Encrypted payment gateway credentials (test/live). Plaintext secrets are never stored or returned.';

-- ==================== migrations/20261113000000_guest_documents_bucket.sql ====================
-- Private storage bucket for guest ID documents used by the guest form.
-- Policies for this bucket already exist in
-- 20260809134026_dbd979d9-fa90-458d-942e-b5f22d56b438.sql.
INSERT INTO storage.buckets (id, name, public)
VALUES ('guest-documents', 'guest-documents', false)
ON CONFLICT (id) DO NOTHING;

-- ==================== migrations/20261114090000_ota_realtime_perf.sql ====================
-- OTA channel manager: live updates via Supabase Realtime + indexes for the
-- hot paths that grow with the channel ledger. Idempotent — safe to re-run.

-- 1) Indexes the control centre needs as the ledger grows.
--    (connection/created_at, jobs queue and parity already have indexes.)
CREATE INDEX IF NOT EXISTS idx_ota_res_dates ON public.ota_reservations (check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_ota_events_created ON public.ota_sync_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ota_room_mappings_conn ON public.ota_room_mappings (connection_id);
CREATE INDEX IF NOT EXISTS idx_ota_rate_plan_mappings_conn ON public.ota_rate_plan_mappings (connection_id);
CREATE INDEX IF NOT EXISTS idx_ota_rate_rules_active ON public.ota_rate_rules (active, priority DESC);
CREATE INDEX IF NOT EXISTS idx_ota_inv_overrides_type_date ON public.ota_inventory_overrides (room_type_id, for_date);

-- 2) Publish the live tables so the UI can subscribe instead of polling.
--    Postgres change events still respect RLS: a user only receives rows their
--    SELECT policies allow (OTA screens are manager+).
DO $$
DECLARE
  t text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH t IN ARRAY ARRAY[
      'ota_connections',
      'ota_sync_events',
      'ota_sync_jobs',
      'ota_reservations',
      'ota_booking_conflicts'
    ]
    LOOP
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
      -- Never let realtime publishing break the deploy: already-published
      -- tables, FOR ALL TABLES publications and missing tables all end here.
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END LOOP;
  END IF;
END $$;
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

-- ============================================================================
-- Phase 5: Enterprise Multi-Property SaaS, Direct Commerce & Guest Ecosystem
-- Migration: 20261118180000_phase5_enterprise_saas.sql
-- ============================================================================

-- 1. Brands & Property Hierarchy
CREATE TABLE IF NOT EXISTS public.brands (
  id TEXT PRIMARY KEY DEFAULT 'brd_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  brand_colors JSONB DEFAULT '{"primary": "#1E3A8A", "secondary": "#D97706"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.property_brand_memberships (
  id TEXT PRIMARY KEY DEFAULT 'pbm_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL,
  brand_id TEXT NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(property_id, brand_id)
);

-- 2. SaaS Subscriptions & Lifecycle
CREATE TABLE IF NOT EXISTS public.saas_subscriptions (
  id TEXT PRIMARY KEY DEFAULT 'sub_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL UNIQUE,
  plan_name TEXT NOT NULL DEFAULT 'ENTERPRISE_CHAIN',
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ONBOARDING, TRIAL, ACTIVE, GRACE_PERIOD, RESTRICTED, SUSPENDED, CLOSED
  max_properties INT NOT NULL DEFAULT 50,
  max_rooms INT NOT NULL DEFAULT 5000,
  max_staff INT NOT NULL DEFAULT 500,
  billing_period TEXT NOT NULL DEFAULT 'ANNUAL',
  current_period_end TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '365 days'),
  grace_period_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Custom Domains & Verification
CREATE TABLE IF NOT EXISTS public.custom_domains (
  id TEXT PRIMARY KEY DEFAULT 'dom_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  hostname TEXT NOT NULL UNIQUE,
  verification_token TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  ssl_status TEXT NOT NULL DEFAULT 'PENDING',
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. White-Label Hotel Website Configs
CREATE TABLE IF NOT EXISTS public.website_configs (
  id TEXT PRIMARY KEY DEFAULT 'web_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL UNIQUE,
  brand_id TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, REVIEW, PUBLISHED, ARCHIVED
  title TEXT NOT NULL,
  description TEXT,
  hero_images JSONB DEFAULT '[]'::jsonb,
  sections JSONB DEFAULT '[]'::jsonb,
  theme_tokens JSONB DEFAULT '{}'::jsonb,
  meta_tags JSONB DEFAULT '{}'::jsonb,
  published_at TIMESTAMPTZ,
  version INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Short-Lived Booking Quotes
CREATE TABLE IF NOT EXISTS public.booking_quotes (
  id TEXT PRIMARY KEY DEFAULT 'qte_' || lower(hex(randomblob(6))),
  property_id TEXT NOT NULL,
  quote_token TEXT NOT NULL UNIQUE,
  room_type_id TEXT NOT NULL,
  rate_plan_id TEXT NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  adults INT NOT NULL DEFAULT 2,
  children INT NOT NULL DEFAULT 0,
  base_amount_cents BIGINT NOT NULL,
  tax_amount_cents BIGINT NOT NULL,
  discount_amount_cents BIGINT NOT NULL DEFAULT 0,
  total_amount_cents BIGINT NOT NULL,
  promo_code TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  is_consumed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Central Guest CRM Profiles & DPDP Consent Receipts
CREATE TABLE IF NOT EXISTS public.guest_crm_profiles (
  id TEXT PRIMARY KEY DEFAULT 'crm_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  full_name TEXT NOT NULL,
  nationality TEXT,
  vip_status TEXT DEFAULT 'STANDARD',
  preferences JSONB DEFAULT '{"highFloor": true, "quietZone": false}'::jsonb,
  total_stays INT NOT NULL DEFAULT 0,
  total_spend_cents BIGINT NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(organization_id, email)
);

CREATE TABLE IF NOT EXISTS public.guest_consent_receipts (
  id TEXT PRIMARY KEY DEFAULT 'cns_' || lower(hex(randomblob(6))),
  guest_id TEXT NOT NULL REFERENCES public.guest_crm_profiles(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL,
  consent_type TEXT NOT NULL, -- MARKETING_EMAIL, MARKETING_SMS, SERVICE_COMMUNICATIONS
  purpose TEXT NOT NULL,
  is_granted BOOLEAN NOT NULL DEFAULT true,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  revoked_at TIMESTAMPTZ,
  receipt_token TEXT NOT NULL UNIQUE
);

-- 7. Loyalty Engine & Auditable Points Ledger
CREATE TABLE IF NOT EXISTS public.loyalty_programs (
  id TEXT PRIMARY KEY DEFAULT 'lp_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  points_to_currency_ratio NUMERIC(10, 4) NOT NULL DEFAULT 0.05, -- 1 point = â‚¹0.05
  earn_rate_per_currency_unit NUMERIC(10, 4) NOT NULL DEFAULT 0.10, -- 10 points per â‚¹100
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.loyalty_members (
  id TEXT PRIMARY KEY DEFAULT 'lpm_' || lower(hex(randomblob(6))),
  program_id TEXT NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE CASCADE,
  guest_id TEXT NOT NULL,
  member_number TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL DEFAULT 'SILVER', -- SILVER, GOLD, PLATINUM
  points_balance BIGINT NOT NULL DEFAULT 0,
  lifetime_points BIGINT NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.loyalty_ledger_entries (
  id TEXT PRIMARY KEY DEFAULT 'lpl_' || lower(hex(randomblob(6))),
  member_id TEXT NOT NULL REFERENCES public.loyalty_members(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL, -- EARN, REDEEM, EXPIRE, REVERSAL, ADJUSTMENT
  points_delta BIGINT NOT NULL,
  running_balance_after BIGINT NOT NULL,
  reference_id TEXT, -- e.g. reservation ID
  notes TEXT,
  staff_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Promotions & Coupon Engine
CREATE TABLE IF NOT EXISTS public.promotions_coupons (
  id TEXT PRIMARY KEY DEFAULT 'cpn_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  property_id TEXT, -- Nullable for organization-wide promotions
  code TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL, -- PERCENTAGE, FIXED_AMOUNT, FREE_SERVICE
  discount_value NUMERIC(10, 2) NOT NULL,
  min_nights INT NOT NULL DEFAULT 1,
  max_uses INT NOT NULL DEFAULT 500,
  current_uses INT NOT NULL DEFAULT 0,
  reserved_uses INT NOT NULL DEFAULT 0,
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(organization_id, code)
);

-- 9. Corporate Accounts & Negotiated Contracts
CREATE TABLE IF NOT EXISTS public.corporate_accounts (
  id TEXT PRIMARY KEY DEFAULT 'corp_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  tax_identifier TEXT,
  credit_limit_cents BIGINT NOT NULL DEFAULT 50000000, -- â‚¹5,00,000 credit limit
  current_balance_cents BIGINT NOT NULL DEFAULT 0,
  payment_terms_days INT NOT NULL DEFAULT 30,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.corporate_contracts (
  id TEXT PRIMARY KEY DEFAULT 'ccon_' || lower(hex(randomblob(6))),
  corporate_account_id TEXT NOT NULL REFERENCES public.corporate_accounts(id) ON DELETE CASCADE,
  property_id TEXT NOT NULL,
  contract_code TEXT NOT NULL UNIQUE,
  negotiated_discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 20.0,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Travel Agencies & B2B Portals
CREATE TABLE IF NOT EXISTS public.travel_agencies (
  id TEXT PRIMARY KEY DEFAULT 'agy_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  agency_name TEXT NOT NULL,
  iata_number TEXT,
  contact_email TEXT NOT NULL,
  commission_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.0,
  status TEXT NOT NULL DEFAULT 'APPROVED', -- PENDING, APPROVED, SUSPENDED
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Marketing Automation Campaigns
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id TEXT PRIMARY KEY DEFAULT 'cmp_' || lower(hex(randomblob(6))),
  organization_id TEXT NOT NULL,
  property_id TEXT,
  title TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'EMAIL', -- EMAIL, SMS, IN_APP
  target_segment TEXT NOT NULL DEFAULT 'LOYALTY_MEMBERS',
  template_body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING_APPROVAL, APPROVED, DISPATCHED, CANCELLED
  total_audience_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  approved_by_staff_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Integration Marketplace & Signed Webhooks
CREATE TABLE IF NOT EXISTS public.integration_apps (
  id TEXT PRIMARY KEY DEFAULT 'app_' || lower(hex(randomblob(6))),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  app_category TEXT NOT NULL, -- ACCOUNTING, CRM, DOOR_LOCKS, POS_PERIPHERAL, OTA_ADAPTER
  client_id TEXT NOT NULL UNIQUE,
  client_secret_hash TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.integration_installations (
  id TEXT PRIMARY KEY DEFAULT 'inst_' || lower(hex(randomblob(6))),
  app_id TEXT NOT NULL REFERENCES public.integration_apps(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL,
  property_id TEXT,
  scopes JSONB DEFAULT '["read:reservations"]'::jsonb,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, REVOKED
  installed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  revoked_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.integration_webhooks (
  id TEXT PRIMARY KEY DEFAULT 'whk_' || lower(hex(randomblob(6))),
  installation_id TEXT NOT NULL REFERENCES public.integration_installations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  target_url TEXT NOT NULL,
  secret_key_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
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
-- ============================================================================
-- AI HOTEL OS — PHASE 6 ENTERPRISE INFRASTRUCTURE MIGRATIONS
-- Infrastructure Control, Cybersecurity, High Availability & Autonomous Reliability
-- ============================================================================

-- 1. Nodes & Service Instances
CREATE TABLE IF NOT EXISTS infrastructure_nodes (
  id TEXT PRIMARY KEY,
  hostname TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'PRIMARY', -- 'PRIMARY', 'STANDBY', 'WORKER', 'GATEWAY'
  cpu_cores INTEGER NOT NULL DEFAULT 4,
  memory_mb INTEGER NOT NULL DEFAULT 16384,
  disk_total_gb INTEGER NOT NULL DEFAULT 250,
  disk_free_gb INTEGER NOT NULL DEFAULT 180,
  status TEXT NOT NULL DEFAULT 'HEALTHY', -- 'HEALTHY', 'DEGRADED', 'DRAINING', 'OFFLINE'
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_instances (
  id TEXT PRIMARY KEY,
  node_id TEXT REFERENCES infrastructure_nodes(id) ON DELETE SET NULL,
  service_type TEXT NOT NULL, -- 'WEB', 'API', 'WORKER', 'POSTGRES', 'CADDY', 'OTEL_COLLECTOR'
  version TEXT NOT NULL,
  port INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'HEALTHY', -- 'STARTING', 'HEALTHY', 'UNHEALTHY', 'DRAINING', 'STOPPED'
  uptime_seconds BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Backups & Disaster Recovery Drills
CREATE TABLE IF NOT EXISTS backup_executions (
  id TEXT PRIMARY KEY,
  backup_type TEXT NOT NULL DEFAULT 'FULL', -- 'FULL', 'WAL_ARCHIVE', 'COLD_SNAPSHOT'
  status TEXT NOT NULL DEFAULT 'COMPLETED', -- 'SCHEDULED', 'RUNNING', 'COMPLETED', 'VERIFIED', 'FAILED'
  size_bytes BIGINT NOT NULL DEFAULT 0,
  is_encrypted BOOLEAN NOT NULL DEFAULT TRUE,
  checksum_sha256 TEXT NOT NULL,
  storage_location TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS recovery_drills (
  id TEXT PRIMARY KEY,
  backup_id TEXT NOT NULL REFERENCES backup_executions(id) ON DELETE CASCADE,
  test_environment_id TEXT NOT NULL,
  restore_duration_ms INTEGER NOT NULL,
  schema_integrity_valid BOOLEAN NOT NULL DEFAULT TRUE,
  rpo_seconds INTEGER NOT NULL,
  rto_seconds INTEGER NOT NULL,
  verified_by TEXT NOT NULL,
  drilled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SLOs, Error Budgets & Telemetry
CREATE TABLE IF NOT EXISTS slo_definitions (
  id TEXT PRIMARY KEY,
  service_name TEXT NOT NULL,
  target_availability_percentage NUMERIC(5,2) NOT NULL DEFAULT 99.95,
  target_p95_latency_ms INTEGER NOT NULL DEFAULT 250,
  tier TEXT NOT NULL DEFAULT 'ENTERPRISE', -- 'STARTER', 'BUSINESS', 'ENTERPRISE'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS error_budget_records (
  id TEXT PRIMARY KEY,
  slo_id TEXT NOT NULL REFERENCES slo_definitions(id) ON DELETE CASCADE,
  budget_total_minutes INTEGER NOT NULL,
  budget_spent_minutes INTEGER NOT NULL DEFAULT 0,
  budget_remaining_percentage NUMERIC(5,2) NOT NULL DEFAULT 100.00,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL
);

-- 4. Incident Command & Runbooks
CREATE TABLE IF NOT EXISTS platform_incidents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'SEV3_MEDIUM', -- 'SEV1_CRITICAL', 'SEV2_HIGH', 'SEV3_MEDIUM', 'SEV4_LOW'
  status TEXT NOT NULL DEFAULT 'DETECTED', -- 'DETECTED', 'TRIAGED', 'INVESTIGATING', 'MITIGATING', 'MONITORING', 'RESOLVED', 'POSTMORTEM_COMPLETE'
  detection_source TEXT NOT NULL,
  assigned_to TEXT,
  root_cause TEXT,
  mitigation_plan TEXT,
  customer_impact TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS incident_runbooks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  trigger_condition TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_automated BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Security Alerts & Privileged Approvals
CREATE TABLE IF NOT EXISTS security_alerts (
  id TEXT PRIMARY KEY,
  alert_type TEXT NOT NULL, -- 'BOLA_ATTEMPT', 'BRUTE_FORCE', 'UNAUTHORIZED_EXPORT', 'PRIVILEGED_ESCALATION'
  severity TEXT NOT NULL DEFAULT 'HIGH', -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  source_ip TEXT,
  target_resource TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW', -- 'NEW', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS privileged_approvals (
  id TEXT PRIMARY KEY,
  action_type TEXT NOT NULL, -- 'PRODUCTION_DB_RESTORE', 'BACKUP_DELETION', 'TENANT_DATA_WIPE', 'SECRET_ROTATION'
  requested_by TEXT NOT NULL,
  approved_by TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED', 'EXECUTED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acted_at TIMESTAMPTZ
);

-- 6. OTA Connection Reliability Snapshots
CREATE TABLE IF NOT EXISTS ota_connection_health (
  id TEXT PRIMARY KEY,
  channel TEXT NOT NULL, -- 'BOOKING_COM', 'EXPEDIA', 'AGODA', 'AIRBNB'
  property_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPERATIONAL', -- 'OPERATIONAL', 'DEGRADED', 'PAUSED', 'FAILED'
  last_auth_success TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_ari_ack TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  pending_sync_count INTEGER NOT NULL DEFAULT 0,
  failed_request_count INTEGER NOT NULL DEFAULT 0,
  last_error_code TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Deployments & Release Management
CREATE TABLE IF NOT EXISTS deployment_releases (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  commit_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'PENDING_APPROVAL', 'DEPLOYING', 'ACTIVE', 'ROLLED_BACK'
  approved_by TEXT,
  deployed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance & quick operator lookups
CREATE INDEX IF NOT EXISTS idx_service_instances_type ON service_instances(service_type, status);
CREATE INDEX IF NOT EXISTS idx_backup_executions_status ON backup_executions(status, started_at);
CREATE INDEX IF NOT EXISTS idx_platform_incidents_status ON platform_incidents(status, severity);
CREATE INDEX IF NOT EXISTS idx_security_alerts_status ON security_alerts(status, severity);
CREATE INDEX IF NOT EXISTS idx_ota_health_channel ON ota_connection_health(channel, status);


-- ============================================================================
-- PHASE 7: REAL HOTEL PILOTS, OTA CERTIFICATION & COMMERCIAL LAUNCH
-- Migration: 20261118220000_phase7_commercial_launch.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS hotel_implementation_projects (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    stage TEXT NOT NULL DEFAULT 'LEAD',
    hotel_name TEXT NOT NULL,
    room_count INTEGER NOT NULL DEFAULT 0,
    incumbent_pms TEXT,
    incumbent_channel_manager TEXT,
    assigned_implementation_lead TEXT,
    hotel_decision_maker TEXT,
    authorized_at TIMESTAMPTZ,
    target_go_live_date DATE,
    actual_go_live_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_implementation_milestones (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    milestone_order INTEGER NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    verified_by TEXT
);

CREATE TABLE IF NOT EXISTS migration_jobs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    source_system TEXT NOT NULL,
    schema_version TEXT NOT NULL DEFAULT '1.0',
    source_checksum_sha256 TEXT NOT NULL,
    import_mode TEXT NOT NULL DEFAULT 'FULL_REPLACE',
    status TEXT NOT NULL DEFAULT 'UPLOADED',
    total_records INTEGER NOT NULL DEFAULT 0,
    validated_records INTEGER NOT NULL DEFAULT 0,
    rejected_records INTEGER NOT NULL DEFAULT 0,
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    imported_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS migration_mappings (
    id TEXT PRIMARY KEY,
    migration_job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    mapping_type TEXT NOT NULL,
    legacy_identifier TEXT NOT NULL,
    canonical_identifier TEXT NOT NULL,
    legacy_label TEXT,
    canonical_label TEXT,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS migration_validation_issues (
    id TEXT PRIMARY KEY,
    migration_job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    record_index INTEGER NOT NULL,
    severity TEXT NOT NULL DEFAULT 'ERROR',
    field_name TEXT NOT NULL,
    issue_code TEXT NOT NULL,
    message TEXT NOT NULL,
    legacy_raw_value TEXT,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS migration_reconciliations (
    id TEXT PRIMARY KEY,
    migration_job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    source_reservations_count INTEGER NOT NULL,
    target_reservations_count INTEGER NOT NULL,
    source_room_nights INTEGER NOT NULL,
    target_room_nights INTEGER NOT NULL,
    source_folio_balance_cents BIGINT NOT NULL,
    target_folio_balance_cents BIGINT NOT NULL,
    source_advance_deposits_cents BIGINT NOT NULL,
    target_advance_deposits_cents BIGINT NOT NULL,
    discrepancy_count INTEGER NOT NULL DEFAULT 0,
    is_balanced BOOLEAN NOT NULL DEFAULT FALSE,
    reconciled_by TEXT,
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS legacy_identifier_maps (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL,
    legacy_id TEXT NOT NULL,
    canonical_id TEXT NOT NULL,
    migration_job_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(property_id, entity_type, legacy_id)
);

CREATE TABLE IF NOT EXISTS cutover_plans (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    planned_window_start TIMESTAMPTZ NOT NULL,
    planned_window_end TIMESTAMPTZ NOT NULL,
    stage TEXT NOT NULL DEFAULT 'PLANNED',
    single_inventory_publisher_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    hotel_owner_signed_off BOOLEAN NOT NULL DEFAULT FALSE,
    signed_off_by TEXT,
    signed_off_at TIMESTAMPTZ,
    rollback_runbook_verified BOOLEAN NOT NULL DEFAULT FALSE,
    activated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cutover_events (
    id TEXT PRIMARY KEY,
    cutover_plan_id TEXT NOT NULL REFERENCES cutover_plans(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    actor TEXT NOT NULL,
    event_message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ota_partner_applications (
    id TEXT PRIMARY KEY,
    channel_name TEXT NOT NULL,
    application_status TEXT NOT NULL DEFAULT 'UNVERIFIED',
    partner_program_tier TEXT,
    legal_agreement_signed BOOLEAN NOT NULL DEFAULT FALSE,
    sandbox_credentials_active BOOLEAN NOT NULL DEFAULT FALSE,
    production_credentials_active BOOLEAN NOT NULL DEFAULT FALSE,
    supported_capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
    official_portal_url TEXT,
    account_owner TEXT,
    last_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ota_certification_runs (
    id TEXT PRIMARY KEY,
    channel_name TEXT NOT NULL,
    test_suite_name TEXT NOT NULL,
    total_contract_tests INTEGER NOT NULL,
    passed_contract_tests INTEGER NOT NULL,
    failed_contract_tests INTEGER NOT NULL,
    is_certified BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_archive_url TEXT,
    run_by TEXT NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ota_property_activations (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    channel_name TEXT NOT NULL,
    is_property_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    is_certified_connector BOOLEAN NOT NULL DEFAULT FALSE,
    live_sync_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    activated_by TEXT,
    activated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(property_id, channel_name)
);

CREATE TABLE IF NOT EXISTS pilot_properties (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    pilot_stage TEXT NOT NULL DEFAULT 'STAGE_A_SHADOW',
    pilot_profile TEXT NOT NULL,
    start_date DATE NOT NULL,
    target_end_date DATE NOT NULL,
    is_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    acceptance_signoff_by TEXT,
    acceptance_signoff_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pilot_test_executions (
    id TEXT PRIMARY KEY,
    pilot_property_id TEXT NOT NULL REFERENCES pilot_properties(id) ON DELETE CASCADE,
    test_scenario_id TEXT NOT NULL,
    test_title TEXT NOT NULL,
    expected_result TEXT NOT NULL,
    actual_result TEXT NOT NULL,
    is_passed BOOLEAN NOT NULL,
    executed_by TEXT NOT NULL,
    evidence_url TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_training_courses (
    id TEXT PRIMARY KEY,
    role_category TEXT NOT NULL,
    course_title TEXT NOT NULL,
    description TEXT NOT NULL,
    module_count INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS training_enrollments (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES hotel_training_courses(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    staff_user_id TEXT NOT NULL,
    staff_name TEXT NOT NULL,
    progress_percentage INTEGER NOT NULL DEFAULT 0,
    assessment_score INTEGER,
    is_certified BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS customer_success_accounts (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    assigned_csm TEXT,
    health_score INTEGER NOT NULL DEFAULT 100,
    onboarding_completion_pct INTEGER NOT NULL DEFAULT 0,
    support_ticket_volume_30d INTEGER NOT NULL DEFAULT 0,
    nrr_expansion_pct NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_tickets (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    ticket_category TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'SEV3',
    status TEXT NOT NULL DEFAULT 'OPEN',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    reported_by_user_id TEXT NOT NULL,
    reported_by_name TEXT NOT NULL,
    assigned_agent TEXT,
    sla_response_due_at TIMESTAMPTZ NOT NULL,
    sla_resolution_due_at TIMESTAMPTZ NOT NULL,
    first_responded_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_ticket_events (
    id TEXT PRIMARY KEY,
    ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    actor TEXT NOT NULL,
    is_customer_visible BOOLEAN NOT NULL DEFAULT TRUE,
    event_type TEXT NOT NULL DEFAULT 'COMMENT',
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_readiness_assessments (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    evaluation_version TEXT NOT NULL DEFAULT '1.0',
    status TEXT NOT NULL DEFAULT 'BLOCKED',
    checklist_results JSONB NOT NULL,
    blocking_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
    evaluated_by TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- PHASE 7 V2: ENTERPRISE HOTEL IMPLEMENTATION & MIGRATION EXPANSION
-- Migration: 20261118230000_phase7_v2_enterprise_expansion.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS hotel_implementation_assessments (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    hotel_type TEXT NOT NULL,
    room_count INTEGER NOT NULL,
    floor_count INTEGER NOT NULL DEFAULT 1,
    fnb_outlets_count INTEGER NOT NULL DEFAULT 0,
    current_pms TEXT NOT NULL,
    current_channel_manager TEXT NOT NULL,
    network_bandwidth_mbps INTEGER NOT NULL DEFAULT 100,
    hardware_constraints TEXT,
    requirements_matrix JSONB NOT NULL DEFAULT '[]'::jsonb,
    assessment_status TEXT NOT NULL DEFAULT 'COMPLETED',
    assessed_by TEXT NOT NULL,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS implementation_dependencies (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    dependency_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    blocking_reason TEXT,
    due_date DATE
);

CREATE TABLE IF NOT EXISTS implementation_risks (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES hotel_implementation_projects(id) ON DELETE CASCADE,
    risk_title TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'MEDIUM',
    mitigation_strategy TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'IDENTIFIED',
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS migration_source_manifests (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    source_format TEXT NOT NULL,
    source_filename TEXT NOT NULL,
    file_checksum_sha256 TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    encoding TEXT NOT NULL DEFAULT 'UTF-8',
    date_format TEXT NOT NULL DEFAULT 'YYYY-MM-DD',
    currency_code TEXT NOT NULL DEFAULT 'USD',
    is_formula_escaped BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mapping_suggestions (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    source_field TEXT NOT NULL,
    target_field TEXT NOT NULL,
    suggested_by_agent TEXT NOT NULL,
    confidence_score NUMERIC(4, 3) NOT NULL,
    compatibility_notes TEXT,
    risk_level TEXT NOT NULL DEFAULT 'LOW',
    approval_status TEXT NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW',
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS reservation_integrity_findings (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    legacy_reservation_id TEXT NOT NULL,
    external_ota_reference TEXT,
    discrepancy_category TEXT NOT NULL,
    stay_date DATE,
    source_value TEXT,
    expected_value TEXT,
    resolution_status TEXT NOT NULL DEFAULT 'OPEN',
    resolved_by TEXT,
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS inventory_reconciliation_days (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL REFERENCES migration_jobs(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_type_id TEXT NOT NULL,
    stay_date DATE NOT NULL,
    source_sold_nights INTEGER NOT NULL,
    target_sold_nights INTEGER NOT NULL,
    variance_nights INTEGER NOT NULL,
    is_balanced BOOLEAN NOT NULL,
    audited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS distribution_ownership_transfers (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    channel_name TEXT NOT NULL,
    ownership_state TEXT NOT NULL DEFAULT 'LEGACY_MANAGER',
    incumbent_manager_name TEXT NOT NULL,
    disconnect_confirmed_by TEXT,
    disconnect_confirmed_at TIMESTAMPTZ,
    ai_hotel_os_activated_by TEXT,
    ai_hotel_os_activated_at TIMESTAMPTZ,
    sync_parity_verified BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recovery_decisions (
    id TEXT PRIMARY KEY,
    cutover_plan_id TEXT NOT NULL REFERENCES cutover_plans(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    decision_type TEXT NOT NULL,
    trigger_anomaly TEXT NOT NULL,
    authorized_by TEXT NOT NULL,
    justification TEXT NOT NULL,
    live_transactions_quarantined_count INTEGER NOT NULL DEFAULT 0,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_feature_requests (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    module_name TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    status TEXT NOT NULL DEFAULT 'SUBMITTED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- AI HOTEL OS â€” PHASE 8
-- Global Hospitality Marketplace, International Expansion & Enterprise Partner Platform
-- PostgreSQL / Supabase Schema Extensions

-- 1. Regional Infrastructure & Data Policy
CREATE TABLE IF NOT EXISTS deployment_regions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    cloud_provider TEXT NOT NULL DEFAULT 'AWS',
    datacenter_location TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_sovereign_eu BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS property_home_regions (
    property_id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    home_region_id TEXT NOT NULL REFERENCES deployment_regions(id),
    operating_timezone TEXT NOT NULL DEFAULT 'UTC',
    accounting_currency TEXT NOT NULL DEFAULT 'USD',
    data_residency_policy TEXT NOT NULL DEFAULT 'STRICT_HOME_REGION',
    write_fencing_epoch BIGINT NOT NULL DEFAULT 1,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Developer Organization & Identity
CREATE TABLE IF NOT EXISTS developer_organizations (
    id TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    website_url TEXT,
    verification_status TEXT NOT NULL DEFAULT 'REGISTERED', -- REGISTERED, VERIFICATION_PENDING, VERIFIED, RESTRICTED, SUSPENDED
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Marketplace Applications & Versions
CREATE TABLE IF NOT EXISTS marketplace_applications (
    id TEXT PRIMARY KEY,
    developer_org_id TEXT NOT NULL REFERENCES developer_organizations(id),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    short_description TEXT NOT NULL,
    category TEXT NOT NULL, -- ACCOUNTING, PAYMENTS, GUEST_MESSAGING, REVENUE, POS, DOOR_LOCKS, AI_AGENTS
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, SECURITY_REVIEW, CONTRACT_REVIEW, APPROVED, PUBLISHED, PAUSED, REVOKED
    pricing_model TEXT NOT NULL DEFAULT 'FREE', -- FREE, FLAT_MONTHLY, USAGE_BASED, ENTERPRISE
    published_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace_app_versions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    version_number TEXT NOT NULL,
    requested_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
    requested_events JSONB NOT NULL DEFAULT '[]'::jsonb,
    redirect_uris JSONB NOT NULL DEFAULT '[]'::jsonb,
    data_purpose TEXT NOT NULL,
    data_region_boundary TEXT NOT NULL DEFAULT 'GLOBAL',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(app_id, version_number)
);

-- 4. Tenant App Installations & Consent Grants
CREATE TABLE IF NOT EXISTS app_installations (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    version_id TEXT NOT NULL REFERENCES marketplace_app_versions(id),
    approved_properties JSONB NOT NULL DEFAULT '["ALL"]'::jsonb,
    approved_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, CONSENT_REQUIRED, SUSPENDED, REVOKED
    installed_by TEXT NOT NULL,
    installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    revocation_reason TEXT
);

-- 5. OAuth Clients & Token Registry
CREATE TABLE IF NOT EXISTS oauth_clients (
    client_id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    client_secret_hash TEXT NOT NULL,
    client_type TEXT NOT NULL DEFAULT 'CONFIDENTIAL', -- PUBLIC, CONFIDENTIAL
    redirect_uris JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS oauth_tokens (
    token_id TEXT PRIMARY KEY,
    client_id TEXT NOT NULL REFERENCES oauth_clients(client_id),
    installation_id TEXT REFERENCES app_installations(id),
    organization_id TEXT NOT NULL,
    property_id TEXT,
    token_type TEXT NOT NULL DEFAULT 'BEARER',
    scopes JSONB NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    refresh_token_hash TEXT,
    refresh_token_family TEXT,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Durable Webhooks & Deliveries
CREATE TABLE IF NOT EXISTS webhook_subscriptions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    organization_id TEXT NOT NULL,
    property_id TEXT,
    target_url TEXT NOT NULL,
    secret_key_hash TEXT NOT NULL,
    subscribed_events JSONB NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS webhook_delivery_attempts (
    id TEXT PRIMARY KEY,
    subscription_id TEXT NOT NULL REFERENCES webhook_subscriptions(id),
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    attempt_number INT NOT NULL,
    http_status INT,
    latency_ms INT,
    status TEXT NOT NULL, -- DELIVERED, RETRYING, DEAD_LETTER
    error_message TEXT,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. International FX Rates & Financial Records
CREATE TABLE IF NOT EXISTS currency_exchange_rates (
    id TEXT PRIMARY KEY,
    source_currency TEXT NOT NULL,
    target_currency TEXT NOT NULL,
    exchange_rate NUMERIC(14, 6) NOT NULL,
    source_provider TEXT NOT NULL, -- ECB, OANDA, FIXED
    effective_date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(source_currency, target_currency, effective_date)
);

-- 8. Hotel Hardware Adapters
CREATE TABLE IF NOT EXISTS hardware_devices (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    device_type TEXT NOT NULL, -- DOOR_LOCK_ENCODER, RECEIPT_PRINTER, PAYMENT_TERMINAL, CASH_DRAWER
    manufacturer TEXT NOT NULL,
    model_name TEXT NOT NULL,
    local_bridge_id TEXT,
    connection_status TEXT NOT NULL DEFAULT 'NOT_CONFIGURED',
    last_heartbeat_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. AI Agent Extensions Registry
CREATE TABLE IF NOT EXISTS ai_agent_extensions (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    agent_name TEXT NOT NULL,
    llm_provider TEXT NOT NULL,
    allowed_tools JSONB NOT NULL DEFAULT '[]'::jsonb,
    requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
    data_processing_region TEXT NOT NULL DEFAULT 'EU',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Partner Certification Center
CREATE TABLE IF NOT EXISTS partner_certifications (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL REFERENCES marketplace_applications(id),
    certification_category TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'APPLICATION_SUBMITTED', -- APPLICATION_SUBMITTED, SECURITY_REVIEW, CONTRACT_TESTING, APPROVED, REJECTED
    total_contract_tests INT NOT NULL DEFAULT 0,
    passed_contract_tests INT NOT NULL DEFAULT 0,
    certified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for tenant isolation and query performance
CREATE INDEX IF NOT EXISTS idx_property_home_regions_org ON property_home_regions(organization_id);
CREATE INDEX IF NOT EXISTS idx_marketplace_apps_category ON marketplace_applications(category);
CREATE INDEX IF NOT EXISTS idx_marketplace_apps_status ON marketplace_applications(status);
CREATE INDEX IF NOT EXISTS idx_app_installations_org ON app_installations(organization_id);
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_client ON oauth_tokens(client_id);
CREATE INDEX IF NOT EXISTS idx_oauth_tokens_org ON oauth_tokens(organization_id);
CREATE INDEX IF NOT EXISTS idx_webhook_subs_app ON webhook_subscriptions(app_id);
CREATE INDEX IF NOT EXISTS idx_currency_fx_lookup ON currency_exchange_rates(source_currency, target_currency, effective_date);
CREATE INDEX IF NOT EXISTS idx_hardware_devices_property ON hardware_devices(property_id);
-- AI HOTEL OS â€” PHASE 8 V4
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


-- ==================== migrations/20261118260000_phase9_cognitive_hotel_intelligence.sql ====================
-- ==============================================================================
-- AI HOTEL OS — PHASE 9: COGNITIVE HOTEL INTELLIGENCE & DIGITAL TWIN
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.twin_state_snapshots (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    business_date DATE NOT NULL,
    occupancy_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    total_rooms INTEGER NOT NULL DEFAULT 0,
    clean_rooms INTEGER NOT NULL DEFAULT 0,
    dirty_rooms INTEGER NOT NULL DEFAULT 0,
    inspected_rooms INTEGER NOT NULL DEFAULT 0,
    maintenance_blocked_rooms INTEGER NOT NULL DEFAULT 0,
    expected_arrivals INTEGER NOT NULL DEFAULT 0,
    expected_departures INTEGER NOT NULL DEFAULT 0,
    active_stays INTEGER NOT NULL DEFAULT 0,
    pending_guest_requests INTEGER NOT NULL DEFAULT 0,
    on_duty_staff INTEGER NOT NULL DEFAULT 0,
    freshness_status TEXT NOT NULL DEFAULT 'FRESH' CHECK (freshness_status IN ('FRESH', 'DELAYED', 'STALE', 'PARTIAL', 'UNAVAILABLE')),
    event_lag_seconds INTEGER NOT NULL DEFAULT 0,
    source_checkpoint_id TEXT,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_twin_snapshots_property_date ON public.twin_state_snapshots(property_id, business_date);

CREATE TABLE IF NOT EXISTS public.twin_projection_checkpoints (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    last_processed_event_id TEXT,
    last_event_timestamp TIMESTAMPTZ,
    lag_seconds INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'FRESH' CHECK (status IN ('FRESH', 'DELAYED', 'STALE', 'PARTIAL', 'UNAVAILABLE')),
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.simulation_scenarios (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    scenario_type TEXT NOT NULL CHECK (scenario_type IN (
        'HIGH_OCCUPANCY',
        'DELAYED_CHECKOUT',
        'HOUSEKEEPING_STAFF_SHORTAGE',
        'MAINTENANCE_ROOM_OUTAGE',
        'RESTAURANT_DEMAND_SPIKE',
        'LATE_GROUP_ARRIVAL',
        'BOOKING_CANCELLATION_SPIKE',
        'RESOURCE_ALLOCATION_CHANGE'
    )),
    name TEXT NOT NULL,
    parameters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.simulation_runs (
    id TEXT PRIMARY KEY,
    scenario_id TEXT NOT NULL REFERENCES public.simulation_scenarios(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    baseline_date DATE NOT NULL,
    input_snapshot_json JSONB NOT NULL,
    results_json JSONB NOT NULL,
    assumptions_log_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_simulation_runs_property ON public.simulation_runs(property_id, executed_at DESC);

CREATE TABLE IF NOT EXISTS public.operational_forecasts (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    target_date DATE NOT NULL,
    forecast_type TEXT NOT NULL CHECK (forecast_type IN (
        'HOUSEKEEPING_WORKLOAD',
        'ROOM_TURNAROUND_RISK',
        'MAINTENANCE_FAILURE_RISK',
        'FRONTDESK_ARRIVAL_SPIKE',
        'KITCHEN_ORDER_LOAD'
    )),
    predicted_values_json JSONB NOT NULL,
    confidence_interval_json JSONB NOT NULL,
    as_of_timestamp TIMESTAMPTZ NOT NULL,
    model_version TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_operational_forecasts_target ON public.operational_forecasts(property_id, target_date);

CREATE TABLE IF NOT EXISTS public.action_proposals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    agent_name TEXT NOT NULL,
    action_type TEXT NOT NULL,
    target_entity_type TEXT NOT NULL,
    target_entity_id TEXT NOT NULL,
    proposed_payload_json JSONB NOT NULL,
    autonomy_tier INTEGER NOT NULL CHECK (autonomy_tier BETWEEN 0 AND 4),
    status TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN (
        'DRAFT',
        'PENDING_REVIEW',
        'APPROVED',
        'REJECTED',
        'EXPIRED',
        'CANCELLED',
        'EXECUTED'
    )),
    evidence_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    current_resource_version TEXT NOT NULL DEFAULT 'v1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.action_approvals (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES public.action_proposals(id) ON DELETE CASCADE,
    reviewer_user_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('APPROVE', 'REJECT')),
    decision_notes TEXT,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.action_executions (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES public.action_proposals(id) ON DELETE CASCADE,
    executed_by TEXT NOT NULL,
    canonical_service_called TEXT NOT NULL,
    execution_status TEXT NOT NULL CHECK (execution_status IN ('SUCCESS', 'FAILED', 'REQUIRES_RECONCILIATION')),
    result_json JSONB,
    error_message TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_autonomy_policies (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    rollout_mode TEXT NOT NULL DEFAULT 'APPROVAL_REQUIRED' CHECK (rollout_mode IN (
        'DISABLED',
        'READ_ONLY',
        'SIMULATION',
        'SHADOW',
        'APPROVAL_REQUIRED',
        'POLICY_AUTOMATED'
    )),
    emergency_stop_active BOOLEAN NOT NULL DEFAULT FALSE,
    emergency_stop_reason TEXT,
    daily_execution_budget INTEGER NOT NULL DEFAULT 50,
    executions_today INTEGER NOT NULL DEFAULT 0,
    last_reset_date DATE NOT NULL DEFAULT CURRENT_DATE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==================== migrations/20261118270000_phase9_v2_cognitive_enterprise.sql ====================
-- ==============================================================================
-- AI HOTEL OS — PHASE 9 V2: ENTERPRISE COGNITIVE HOTEL INTELLIGENCE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.twin_v2_definitions (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    total_physical_rooms INTEGER NOT NULL DEFAULT 80,
    floors_count INTEGER NOT NULL DEFAULT 4,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.twin_v2_reconciliation_findings (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    discrepancy_type TEXT NOT NULL,
    canonical_value TEXT NOT NULL,
    projected_value TEXT NOT NULL,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.simulation_v2_branches (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    branch_name TEXT NOT NULL,
    scenario_type TEXT NOT NULL,
    input_parameters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    baseline_snapshot_id TEXT NOT NULL,
    projected_metrics_json JSONB NOT NULL,
    assumptions_log_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_reproducible BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.optimization_v2_jobs (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    optimization_domain TEXT NOT NULL,
    solver_status TEXT NOT NULL CHECK (solver_status IN ('OPTIMAL', 'FEASIBLE', 'INFEASIBLE', 'TIME_LIMIT', 'ERROR')),
    hard_constraints_satisfied BOOLEAN NOT NULL DEFAULT TRUE,
    assignments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    infeasible_reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    fairness_score NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
    solved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.operational_risk_radar_signals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    risk_category TEXT NOT NULL CHECK (risk_category IN (
        'HOUSEKEEPING_SLA_BREACH',
        'MAINTENANCE_RECURRING_FAILURE',
        'FRONTDESK_ARRIVAL_CONGESTION',
        'KITCHEN_ORDER_DELAY',
        'BOOKING_ANOMALY',
        'SAFETY_BLOCK_VIOLATION'
    )),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    title TEXT NOT NULL,
    evidence_ids TEXT[] NOT NULL DEFAULT '{}',
    suggested_mitigation TEXT,
    resolved BOOLEAN NOT NULL DEFAULT FALSE,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.operational_decision_memory (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    decision_type TEXT NOT NULL,
    problem_statement TEXT NOT NULL,
    evidence_snapshot_json JSONB NOT NULL,
    agent_name TEXT NOT NULL,
    alternatives_considered_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    chosen_action_json JSONB NOT NULL,
    approved_by_user_id TEXT,
    actual_outcome_json JSONB,
    evaluation_score NUMERIC(4, 2),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_autonomy_v2_policies (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL UNIQUE,
    tenant_id TEXT NOT NULL,
    autonomy_mode TEXT NOT NULL DEFAULT 'APPROVAL_REQUIRED' CHECK (autonomy_mode IN (
        'OBSERVE_ONLY',
        'RECOMMEND_ONLY',
        'DRAFT_ONLY',
        'APPROVAL_REQUIRED',
        'LIMITED_POLICY_EXECUTION',
        'DISABLED'
    )),
    emergency_stop_scopes JSONB NOT NULL DEFAULT '{"global": false, "property": false, "agents": []}'::jsonb,
    daily_budget INTEGER NOT NULL DEFAULT 100,
    executions_today INTEGER NOT NULL DEFAULT 0,
    two_person_rule_enforced BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.action_v2_proposals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    initiator_agent TEXT NOT NULL,
    initiator_user_id TEXT,
    action_type TEXT NOT NULL,
    target_entity_type TEXT NOT NULL,
    target_entity_id TEXT NOT NULL,
    desired_change_json JSONB NOT NULL,
    evidence_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    risk_tier TEXT NOT NULL CHECK (risk_tier IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN (
        'DRAFT',
        'VALIDATING',
        'PENDING_APPROVAL',
        'APPROVED',
        'REJECTED',
        'WITHDRAWN',
        'EXPIRED',
        'SUPERSEDED',
        'APPLIED',
        'FAILED'
    )),
    resource_version TEXT NOT NULL DEFAULT 'v1.0',
    reviewer_user_id TEXT,
    decision_notes TEXT,
    reviewed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.action_v2_executions (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES public.action_v2_proposals(id) ON DELETE CASCADE,
    executed_by TEXT NOT NULL,
    canonical_service_invoked TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    execution_status TEXT NOT NULL CHECK (execution_status IN ('NOT_STARTED', 'QUEUED', 'EXECUTING', 'APPLIED', 'FAILED', 'UNKNOWN', 'RECONCILIATION_REQUIRED')),
    result_payload_json JSONB,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- ============================================================================
-- PHASE 10: Global Hotel AI Operating Network, Smart Property Infrastructure & Fleet Intelligence
-- Migration: 20261118280000_phase10_edge_fleet_infrastructure.sql
-- ============================================================================

-- 1. Edge Gateways
CREATE TABLE IF NOT EXISTS edge_gateways (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    hardware_model TEXT NOT NULL DEFAULT 'Antigravity-Edge-Box-Gen2',
    mac_address TEXT NOT NULL,
    firmware_version TEXT NOT NULL DEFAULT 'v2.4.1',
    status TEXT NOT NULL DEFAULT 'ONLINE' CHECK (status IN ('ONLINE', 'OFFLINE', 'DEGRADED', 'MAINTENANCE')),
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    public_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_edge_gateways_property ON edge_gateways (property_id, tenant_id);

-- 2. Edge Connected Devices
CREATE TABLE IF NOT EXISTS edge_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway_id UUID REFERENCES edge_gateways(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    room_number TEXT,
    device_name TEXT NOT NULL,
    device_type TEXT NOT NULL CHECK (device_type IN (
        'THERMOSTAT', 'POWER_METER', 'WATER_METER', 'CHILLER',
        'LIGHTING_CONTROLLER', 'LIFE_SAFETY_FIRE_PANEL', 'DOOR_SENSOR', 'BOILER'
    )),
    protocol TEXT NOT NULL DEFAULT 'BACNET_IP' CHECK (protocol IN ('BACNET_IP', 'MQTT', 'MODBUS_TCP', 'ZIGBEE')),
    endpoint_address TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'OFFLINE', 'FAULT', 'UNCONFIGURED')),
    is_write_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    capabilities JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_edge_devices_lookup ON edge_devices (property_id, device_type, room_number);

-- 3. Edge Telemetry Records
CREATE TABLE IF NOT EXISTS edge_telemetry_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway_id UUID REFERENCES edge_gateways(id) ON DELETE CASCADE,
    device_id UUID REFERENCES edge_devices(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    metric_value NUMERIC(12, 4) NOT NULL,
    unit TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    ingested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_provenance_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_edge_telemetry_time ON edge_telemetry_records (property_id, metric_name, recorded_at DESC);

-- 4. Edge Actuation Commands
CREATE TABLE IF NOT EXISTS edge_actuation_commands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gateway_id UUID REFERENCES edge_gateways(id) ON DELETE CASCADE,
    device_id UUID REFERENCES edge_devices(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    command_action TEXT NOT NULL,
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    nonce BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'DISPATCHED', 'APPLIED', 'REJECTED', 'EXPIRED')),
    authorized_by TEXT NOT NULL,
    proposal_id TEXT,
    signature TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    executed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_edge_commands_status ON edge_actuation_commands (property_id, status);

-- 5. Fleet Properties
CREATE TABLE IF NOT EXISTS fleet_properties (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    property_name TEXT NOT NULL,
    property_code TEXT NOT NULL,
    room_count INT NOT NULL DEFAULT 120,
    climate_zone TEXT NOT NULL DEFAULT 'ASHRAE_4A',
    grid_emission_factor_kg_per_kwh NUMERIC(8, 4) NOT NULL DEFAULT 0.3850,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Fleet Energy Benchmarks
CREATE TABLE IF NOT EXISTS fleet_energy_benchmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_kwh NUMERIC(12, 2) NOT NULL,
    occupied_room_nights INT NOT NULL,
    kwh_per_orn NUMERIC(8, 2) NOT NULL,
    water_liters_per_orn NUMERIC(8, 2) NOT NULL,
    carbon_kg_co2e NUMERIC(12, 2) NOT NULL,
    cost_usd NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fleet_benchmarks ON fleet_energy_benchmarks (tenant_id, property_id, period_start DESC);

-- 7. Equipment Anomaly Tickets
CREATE TABLE IF NOT EXISTS equipment_anomaly_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id TEXT NOT NULL,
    device_id UUID REFERENCES edge_devices(id) ON DELETE SET NULL,
    equipment_name TEXT NOT NULL,
    anomaly_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    confidence_score NUMERIC(5, 4) NOT NULL,
    telemetry_evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    recommended_action TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'PROPOSAL_CREATED', 'RESOLVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_equipment_anomalies ON equipment_anomaly_tickets (property_id, status);


-- ============================================================================
-- Phase 10 V2: Building Knowledge Graph, Digital Twin 3.0, Continuous Commissioning & Deterministic Safety Kernel
-- ============================================================================

CREATE TABLE IF NOT EXISTS building_graph_nodes (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    node_type TEXT NOT NULL, -- PROPERTY, BUILDING, FLOOR, HVAC_ZONE, ROOM, EQUIPMENT, METER, SENSOR, ACTUATOR
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    parent_node_id TEXT REFERENCES building_graph_nodes(id) ON DELETE SET NULL,
    spatial_level INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb,
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS building_graph_edges (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    source_node_id TEXT NOT NULL REFERENCES building_graph_nodes(id) ON DELETE CASCADE,
    target_node_id TEXT NOT NULL REFERENCES building_graph_nodes(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL, -- LOCATED_IN, SERVES, FEEDS, CONTROLS, MONITORS, DEPENDS_ON
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS building_zones (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    name TEXT NOT NULL,
    zone_type TEXT NOT NULL, -- GUEST_ROOM_ZONE, PUBLIC_SPACE, BALLROOM, BACK_OF_HOUSE
    thermal_mass_factor NUMERIC(4,2) DEFAULT 1.0,
    default_cooling_setpoint NUMERIC(4,1) DEFAULT 22.0,
    default_heating_setpoint NUMERIC(4,1) DEFAULT 20.0,
    drift_tolerance NUMERIC(4,1) DEFAULT 2.5,
    current_status TEXT DEFAULT 'NORMAL',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telemetry_schemas (
    id TEXT PRIMARY KEY,
    device_type TEXT NOT NULL,
    metric_keys TEXT[] NOT NULL,
    unit_mappings JSONB NOT NULL,
    min_value NUMERIC(10,2),
    max_value NUMERIC(10,2),
    max_slew_rate NUMERIC(10,2),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telemetry_quality_findings (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    metric_key TEXT NOT NULL,
    value NUMERIC(12,4) NOT NULL,
    quality_score TEXT NOT NULL, -- VALID, STALE, OUT_OF_RANGE, CLOCK_DRIFT, INTERPOLATED, ANOMALOUS
    reason TEXT NOT NULL,
    raw_payload JSONB DEFAULT '{}'::jsonb,
    quarantined BOOLEAN DEFAULT FALSE,
    detected_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS continuous_commissioning_findings (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    rule_code TEXT NOT NULL, -- CX_01_SIMULTANEOUS_HEAT_COOL, CX_02_STUCK_DAMPER, CX_03_SENSOR_DRIFT, CX_04_MANUAL_OVERRIDE, CX_05_SHORT_CYCLING
    severity TEXT NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    equipment_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    estimated_waste_kwh NUMERIC(10,2) DEFAULT 0.0,
    estimated_cost_waste_usd NUMERIC(10,2) DEFAULT 0.0,
    status TEXT DEFAULT 'OPEN', -- OPEN, ACKNOWLEDGED, RESOLVED
    detected_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS energy_baseline_versions (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    baseline_name TEXT NOT NULL,
    model_type TEXT NOT NULL, -- IPMVP_OPTION_C, IPMVP_OPTION_B
    cdd_base_temp NUMERIC(4,1) DEFAULT 18.3,
    hdd_base_temp NUMERIC(4,1) DEFAULT 18.3,
    beta_intercept NUMERIC(12,4) NOT NULL,
    beta_cdd NUMERIC(12,4) NOT NULL,
    beta_hdd NUMERIC(12,4) NOT NULL,
    beta_occupancy NUMERIC(12,4) NOT NULL,
    r_squared NUMERIC(4,3) NOT NULL,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ipmvp_measurement_reviews (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    baseline_version_id TEXT NOT NULL REFERENCES energy_baseline_versions(id),
    reporting_period_start DATE NOT NULL,
    reporting_period_end DATE NOT NULL,
    actual_kwh NUMERIC(12,2) NOT NULL,
    baseline_adjusted_kwh NUMERIC(12,2) NOT NULL,
    saved_kwh NUMERIC(12,2) NOT NULL,
    saved_cost_usd NUMERIC(10,2) NOT NULL,
    fractional_uncertainty_pct NUMERIC(5,2) NOT NULL,
    high_uncertainty_flag BOOLEAN DEFAULT FALSE,
    verified_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS virtual_commissioning_scenarios (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    scenario_name TEXT NOT NULL,
    ambient_profile JSONB NOT NULL,
    strategy_config JSONB NOT NULL,
    simulated_kwh_reduction NUMERIC(10,2) NOT NULL,
    comfort_violation_count INTEGER DEFAULT 0,
    peak_kw_reduction NUMERIC(10,2) NOT NULL,
    status TEXT DEFAULT 'COMPLETED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS device_command_proposals (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    risk_class TEXT NOT NULL, -- S0, S1, S2, S3, S4
    command_action TEXT NOT NULL,
    target_value NUMERIC(10,2) NOT NULL,
    clamped_value NUMERIC(10,2) NOT NULL,
    rate_limited_steps JSONB DEFAULT '[]'::jsonb,
    monotonic_nonce INTEGER NOT NULL,
    ttl_seconds INTEGER DEFAULT 300,
    status TEXT DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, EXPIRED, DISPATCHED, COMPLETED
    first_approver_id TEXT,
    second_approver_id TEXT,
    emergency_halted BOOLEAN DEFAULT FALSE,
    proposed_at TIMESTAMPTZ DEFAULT NOW(),
    executed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS device_command_audit_records (
    id TEXT PRIMARY KEY,
    proposal_id TEXT NOT NULL REFERENCES device_command_proposals(id),
    property_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    executed_value NUMERIC(10,2) NOT NULL,
    readback_value NUMERIC(10,2),
    readback_verified BOOLEAN DEFAULT FALSE,
    execution_latency_ms INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bg_nodes_prop ON building_graph_nodes(property_id);
CREATE INDEX IF NOT EXISTS idx_bg_edges_source ON building_graph_edges(source_node_id);
CREATE INDEX IF NOT EXISTS idx_bg_edges_target ON building_graph_edges(target_node_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_findings_prop ON telemetry_quality_findings(property_id);
CREATE INDEX IF NOT EXISTS idx_cx_findings_prop ON continuous_commissioning_findings(property_id);
CREATE INDEX IF NOT EXISTS idx_cmd_proposals_prop ON device_command_proposals(property_id);
-- Migration: 20261118300000_phase11_enterprise_finance_erp.sql
-- Phase 11: Enterprise Hospitality Finance ERP, Double-Entry General Ledger, Procure-to-Pay, Fixed Assets & AI Profit Intelligence

CREATE TABLE IF NOT EXISTS financial_legal_entities (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    functional_currency TEXT NOT NULL DEFAULT 'USD',
    reporting_currency TEXT NOT NULL DEFAULT 'USD',
    tax_id TEXT,
    country TEXT NOT NULL DEFAULT 'US',
    fiscal_year_start_month INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_entity_property_assignments (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fiscal_periods (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    fiscal_year INTEGER NOT NULL,
    period_number INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, CLOSE_IN_PROGRESS, SOFT_CLOSED, HARD_CLOSED, REOPEN_REQUESTED, REOPEN_APPROVED
    closed_at TIMESTAMPTZ,
    closed_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chart_of_accounts (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    account_code TEXT NOT NULL,
    account_name TEXT NOT NULL,
    classification TEXT NOT NULL, -- ASSET, LIABILITY, EQUITY, REVENUE, COST_OF_SALES, OPERATING_EXPENSE, OTHER_INCOME, OTHER_EXPENSE
    normal_balance TEXT NOT NULL, -- DEBIT, CREDIT
    parent_account_id TEXT REFERENCES chart_of_accounts(id),
    department_code TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_entity_account_code UNIQUE (legal_entity_id, account_code)
);

CREATE TABLE IF NOT EXISTS journal_batches (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    batch_number TEXT NOT NULL UNIQUE,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, VALIDATING, APPROVED, POSTED, REVERSED
    created_at TIMESTAMPTZ DEFAULT NOW(),
    posted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY,
    batch_id TEXT REFERENCES journal_batches(id) ON DELETE CASCADE,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id) ON DELETE CASCADE,
    property_id TEXT NOT NULL,
    entry_number TEXT NOT NULL UNIQUE,
    business_date DATE NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    exchange_rate NUMERIC(12,6) DEFAULT 1.0,
    source_system TEXT NOT NULL, -- PMS, POS, NIGHT_AUDIT, PROCURE_TO_PAY, TREASURY, FIXED_ASSETS, MANUAL
    source_event_id TEXT NOT NULL,
    source_reference TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, APPROVED, POSTED, REVERSED
    is_reversal BOOLEAN DEFAULT FALSE,
    reversed_entry_id TEXT REFERENCES journal_entries(id),
    reversal_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    posted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS journal_lines (
    id TEXT PRIMARY KEY,
    journal_entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES chart_of_accounts(id),
    account_code TEXT NOT NULL,
    line_number INTEGER NOT NULL,
    description TEXT,
    debit_minor BIGINT NOT NULL DEFAULT 0,
    credit_minor BIGINT NOT NULL DEFAULT 0,
    department_code TEXT,
    cost_center_code TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT chk_debit_credit_positive CHECK (debit_minor >= 0 AND credit_minor >= 0)
);

CREATE TABLE IF NOT EXISTS accounting_event_inbox (
    id TEXT PRIMARY KEY,
    idempotency_key TEXT NOT NULL UNIQUE, -- sourceSystem:sourceEventId:effectType
    legal_entity_id TEXT NOT NULL,
    journal_entry_id TEXT NOT NULL REFERENCES journal_entries(id),
    processed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    vendor_code TEXT NOT NULL,
    vendor_name TEXT NOT NULL,
    tax_id TEXT,
    payment_terms_days INTEGER DEFAULT 30,
    bank_account_number TEXT,
    bank_routing_code TEXT,
    bank_verified BOOLEAN DEFAULT FALSE,
    verified_by TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_entity_vendor_code UNIQUE (legal_entity_id, vendor_code)
);

CREATE TABLE IF NOT EXISTS purchase_requisitions (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    requisition_number TEXT NOT NULL UNIQUE,
    department_code TEXT NOT NULL,
    requester_id TEXT NOT NULL,
    total_amount_minor BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, APPROVED, REJECTED, PO_ISSUED
    budget_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    vendor_id TEXT NOT NULL REFERENCES vendors(id),
    po_number TEXT NOT NULL UNIQUE,
    total_amount_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING_APPROVAL, APPROVED, ISSUED, PARTIALLY_RECEIVED, RECEIVED, CLOSED, CANCELLED
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS goods_receipts (
    id TEXT PRIMARY KEY,
    po_id TEXT NOT NULL REFERENCES purchase_orders(id),
    property_id TEXT NOT NULL,
    grn_number TEXT NOT NULL UNIQUE,
    received_date DATE NOT NULL,
    received_by TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'RECEIVED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS supplier_invoices (
    id TEXT PRIMARY KEY,
    vendor_id TEXT NOT NULL REFERENCES vendors(id),
    po_id TEXT REFERENCES purchase_orders(id),
    grn_id TEXT REFERENCES goods_receipts(id),
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    invoice_number TEXT NOT NULL,
    invoice_date DATE NOT NULL,
    total_amount_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    match_status TEXT NOT NULL DEFAULT 'MATCHING', -- MATCHED, PRICE_VARIANCE, QUANTITY_VARIANCE, MISSING_RECEIPT, MISSING_PO
    status TEXT NOT NULL DEFAULT 'RECEIVED', -- RECEIVED, APPROVED, POSTED, PAID, DISPUTED
    payment_proposed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_vendor_invoice UNIQUE (vendor_id, invoice_number)
);

CREATE TABLE IF NOT EXISTS customer_receivable_accounts (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL,
    corporate_name TEXT NOT NULL,
    tax_id TEXT,
    credit_limit_minor BIGINT NOT NULL,
    current_balance_minor BIGINT NOT NULL DEFAULT 0,
    payment_terms_days INTEGER DEFAULT 30,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS receivable_invoices (
    id TEXT PRIMARY KEY,
    customer_account_id TEXT NOT NULL REFERENCES customer_receivable_accounts(id),
    property_id TEXT NOT NULL,
    invoice_number TEXT NOT NULL UNIQUE,
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,
    amount_minor BIGINT NOT NULL,
    paid_amount_minor BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'UNPAID', -- UNPAID, PARTIALLY_PAID, PAID, OVERDUE, DISPUTED
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bank_accounts (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    bank_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    current_balance_minor BIGINT NOT NULL DEFAULT 0,
    gl_account_id TEXT REFERENCES chart_of_accounts(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bank_statement_imports (
    id TEXT PRIMARY KEY,
    bank_account_id TEXT NOT NULL REFERENCES bank_accounts(id),
    import_date TIMESTAMPTZ DEFAULT NOW(),
    filename TEXT NOT NULL,
    total_transactions INTEGER DEFAULT 0,
    reconciled_transactions INTEGER DEFAULT 0,
    status TEXT DEFAULT 'COMPLETED'
);

CREATE TABLE IF NOT EXISTS fixed_assets (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    asset_code TEXT NOT NULL UNIQUE,
    asset_name TEXT NOT NULL,
    category TEXT NOT NULL, -- BUILDING, PLANT_MACHINERY, FF_AND_E, IT_HARDWARE
    acquisition_date DATE NOT NULL,
    acquisition_cost_minor BIGINT NOT NULL,
    residual_value_minor BIGINT NOT NULL DEFAULT 0,
    useful_life_months INTEGER NOT NULL,
    accumulated_depreciation_minor BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, FULLY_DEPRECIATED, DISPOSED
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS asset_depreciation_runs (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    fiscal_period_id TEXT NOT NULL REFERENCES fiscal_periods(id),
    run_date DATE NOT NULL,
    total_depreciation_minor BIGINT NOT NULL,
    journal_entry_id TEXT REFERENCES journal_entries(id),
    status TEXT NOT NULL DEFAULT 'POSTED',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unq_depr_run UNIQUE (legal_entity_id, fiscal_period_id)
);

CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    property_id TEXT NOT NULL,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    fiscal_year INTEGER NOT NULL,
    department_code TEXT NOT NULL,
    account_code TEXT NOT NULL,
    budget_minor BIGINT NOT NULL,
    version INTEGER DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consolidation_groups (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL,
    group_name TEXT NOT NULL,
    reporting_currency TEXT NOT NULL DEFAULT 'USD',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS intercompany_transactions (
    id TEXT PRIMARY KEY,
    from_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    to_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    transaction_ref TEXT NOT NULL UNIQUE,
    amount_minor BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    eliminated BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_close_runs (
    id TEXT PRIMARY KEY,
    legal_entity_id TEXT NOT NULL REFERENCES financial_legal_entities(id),
    fiscal_period_id TEXT NOT NULL REFERENCES fiscal_periods(id),
    checklist_status JSONB NOT NULL DEFAULT '{}'::jsonb,
    controller_approved BOOLEAN DEFAULT FALSE,
    approved_by TEXT,
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journal_entries_entity ON journal_entries(legal_entity_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(business_date);
CREATE INDEX IF NOT EXISTS idx_journal_lines_entry ON journal_lines(journal_entry_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_inbox_idempotency ON accounting_event_inbox(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_vendor ON supplier_invoices(vendor_id);
CREATE INDEX IF NOT EXISTS idx_receivables_customer ON receivable_invoices(customer_account_id);


-- ============================================================================
-- Phase 11 V2: Institutional-Grade Hotel Finance, Autonomous CFO Intelligence
-- & Global Profit Control Migration
-- ============================================================================

-- 1. Versioned Accounting Policy Registry
CREATE TABLE IF NOT EXISTS accounting_policy_definitions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  current_version_id TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounting_policy_versions (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES accounting_policy_definitions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  valid_from TIMESTAMPTZ NOT NULL,
  valid_to TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Continuous Subledger Reconciliation & Discrepancy Cases
CREATE TABLE IF NOT EXISTS reconciliation_snapshots (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  control_domain TEXT NOT NULL,
  gl_account_code TEXT NOT NULL,
  gl_balance_cents BIGINT NOT NULL,
  subledger_balance_cents BIGINT NOT NULL,
  variance_cents BIGINT NOT NULL,
  tolerance_cents BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  snapshot_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reconciliation_cases (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  snapshot_id TEXT REFERENCES reconciliation_snapshots(id) ON DELETE SET NULL,
  control_domain TEXT NOT NULL,
  discrepancy_cents BIGINT NOT NULL,
  root_cause_category TEXT,
  status TEXT NOT NULL DEFAULT 'DETECTED',
  assigned_controller_id TEXT,
  resolution_journal_id TEXT,
  notes JSONB DEFAULT '[]'::jsonb,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 3. 13-Week Cash Flow Forecasts
CREATE TABLE IF NOT EXISTS cash_flow_forecasts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  forecast_date DATE NOT NULL,
  starting_cash_cents BIGINT NOT NULL,
  minimum_cash_point_cents BIGINT NOT NULL,
  minimum_cash_week INTEGER NOT NULL,
  minimum_reserve_cents BIGINT NOT NULL,
  liquidity_headroom_cents BIGINT NOT NULL,
  deficit_alert BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cash_flow_forecast_weeks (
  id TEXT PRIMARY KEY,
  forecast_id TEXT NOT NULL REFERENCES cash_flow_forecasts(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL,
  start_date DATE NOT NULL,
  confirmed_inflows_cents BIGINT NOT NULL DEFAULT 0,
  scheduled_inflows_cents BIGINT NOT NULL DEFAULT 0,
  estimated_inflows_cents BIGINT NOT NULL DEFAULT 0,
  confirmed_outflows_cents BIGINT NOT NULL DEFAULT 0,
  scheduled_outflows_cents BIGINT NOT NULL DEFAULT 0,
  estimated_outflows_cents BIGINT NOT NULL DEFAULT 0,
  net_cash_flow_cents BIGINT NOT NULL DEFAULT 0,
  closing_cash_cents BIGINT NOT NULL DEFAULT 0
);

-- 4. Revenue Leakage & Exception Findings
CREATE TABLE IF NOT EXISTS revenue_leakage_findings (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  leakage_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'MEDIUM',
  estimated_loss_cents BIGINT NOT NULL,
  entity_reference_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'OPEN',
  remedy_action_proposed TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 5. Contract Commitments & Spend
CREATE TABLE IF NOT EXISTS contract_commitments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  contract_title TEXT NOT NULL,
  contract_reference TEXT NOT NULL,
  total_commitment_cents BIGINT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  category TEXT NOT NULL,
  is_balance_sheet_liability BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Capital Investment Projects & Appraisals
CREATE TABLE IF NOT EXISTS capital_projects (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  project_name TEXT NOT NULL,
  category TEXT NOT NULL,
  initial_outlay_cents BIGINT NOT NULL,
  discount_rate_bps INTEGER NOT NULL DEFAULT 800,
  expected_useful_life_years INTEGER NOT NULL DEFAULT 5,
  approval_tier INTEGER NOT NULL DEFAULT 1,
  approval_status TEXT NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS capital_project_evaluations (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES capital_projects(id) ON DELETE CASCADE,
  npv_cents BIGINT NOT NULL,
  irr_bps INTEGER NOT NULL,
  payback_months INTEGER NOT NULL,
  annual_cash_flows_cents JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Debt Register & Covenant Monitoring
CREATE TABLE IF NOT EXISTS debt_agreements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  lender_name TEXT NOT NULL,
  principal_balance_cents BIGINT NOT NULL,
  annual_interest_rate_bps INTEGER NOT NULL,
  annual_debt_service_cents BIGINT NOT NULL,
  maturity_date DATE NOT NULL,
  dscr_covenant_threshold_scaled INTEGER NOT NULL DEFAULT 125,
  ltv_covenant_threshold_scaled INTEGER NOT NULL DEFAULT 7000,
  debt_yield_covenant_threshold_scaled INTEGER NOT NULL DEFAULT 950,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS debt_covenant_evaluations (
  id TEXT PRIMARY KEY,
  agreement_id TEXT NOT NULL REFERENCES debt_agreements(id) ON DELETE CASCADE,
  evaluation_date DATE NOT NULL,
  actual_noi_cents BIGINT NOT NULL,
  calculated_dscr_scaled INTEGER NOT NULL,
  calculated_ltv_scaled INTEGER NOT NULL,
  calculated_debt_yield_scaled INTEGER NOT NULL,
  covenant_status TEXT NOT NULL,
  warning_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Audit Evidence Vault Records
CREATE TABLE IF NOT EXISTS audit_evidence_vault_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  artifact_type TEXT NOT NULL,
  period TEXT NOT NULL,
  content_sha256 TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Governed AI CFO Scenarios & Invariant Log
CREATE TABLE IF NOT EXISTS cfo_scenario_simulations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  scenario_name TEXT NOT NULL,
  simulation_watermark TEXT NOT NULL DEFAULT 'FORECAST_SIMULATION_NOT_POSTED_TO_LEDGER',
  assumptions JSONB NOT NULL DEFAULT '{}'::jsonb,
  projected_revenue_cents BIGINT NOT NULL,
  projected_gop_cents BIGINT NOT NULL,
  projected_cash_ending_cents BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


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
  status TEXT NOT NULL DEFAULT 'ACTIVE',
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
  status TEXT NOT NULL DEFAULT 'PENDING',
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
  role TEXT NOT NULL DEFAULT 'PRIMARY_BOOKER',
  permissions JSONB NOT NULL DEFAULT '["VIEW_STAY", "SUBMIT_PREARRIVAL", "REQUEST_SERVICE"]'::jsonb,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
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
  document_type TEXT NOT NULL,
  document_number_hash TEXT NOT NULL,
  encrypted_blob_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  retention_expiry_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Check-in Eligibility Snapshots
CREATE TABLE IF NOT EXISTS guest_checkin_eligibility_snapshots (
  id TEXT PRIMARY KEY,
  reservation_id TEXT NOT NULL,
  status TEXT NOT NULL,
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  snapshot_time TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Digital Room Keys
CREATE TABLE IF NOT EXISTS guest_digital_key_credentials (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  room_number TEXT NOT NULL,
  lock_vendor TEXT NOT NULL,
  key_state TEXT NOT NULL DEFAULT 'ISSUED',
  valid_from TIMESTAMPTZ NOT NULL,
  valid_to TIMESTAMPTZ NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- 6. Unified Service Catalog & Orders
CREATE TABLE IF NOT EXISTS guest_service_catalog_items (
  id TEXT PRIMARY KEY,
  property_id TEXT NOT NULL,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price_cents BIGINT NOT NULL DEFAULT 0,
  tax_rate_bps INTEGER NOT NULL DEFAULT 1000,
  fulfillment_dept TEXT NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_service_requests (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  status TEXT NOT NULL DEFAULT 'SUBMITTED',
  assigned_staff TEXT,
  sla_deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 7. Omnichannel Messaging Hub
CREATE TABLE IF NOT EXISTS guest_conversations (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'IN_APP',
  status TEXT NOT NULL DEFAULT 'OPEN',
  assigned_department TEXT NOT NULL DEFAULT 'FRONT_DESK',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS guest_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES guest_conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  content TEXT NOT NULL,
  is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Express Checkout & Folio
CREATE TABLE IF NOT EXISTS guest_checkout_requests (
  id TEXT PRIMARY KEY,
  grant_id TEXT NOT NULL REFERENCES guest_stay_access_grants(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'REQUESTED',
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
  issue_category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DETECTED',
  proposed_compensation_cents BIGINT NOT NULL DEFAULT 0,
  approved_by_manager TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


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


-- ============================================================================
-- Phase 13: Enterprise Hotel Workforce OS, Staff Intelligence & HCM
-- Migration: 20261118340000_phase13_workforce_hcm_os.sql
-- ============================================================================

-- 1. Employee Person Master Data & Personas
CREATE TABLE IF NOT EXISTS employee_persons (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  preferred_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  date_of_birth DATE,
  national_tax_id_encrypted TEXT,
  emergency_contact JSONB,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'INACTIVE', 'ARCHIVED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Employment Relationships (Legal Entity Contract)
CREATE TABLE IF NOT EXISTS employment_relationships (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  legal_entity_id TEXT NOT NULL,
  employee_person_id TEXT NOT NULL REFERENCES employee_persons(id) ON DELETE CASCADE,
  application_user_id TEXT,
  employment_status TEXT NOT NULL DEFAULT 'CANDIDATE', -- 'CANDIDATE', 'OFFER_PENDING', 'ONBOARDING', 'ACTIVE', 'ON_LEAVE', 'SUSPENDED_UNDER_POLICY', 'NOTICE_PERIOD', 'OFFBOARDING', 'SEPARATED', 'ARCHIVED'
  contract_type TEXT NOT NULL DEFAULT 'FULL_TIME', -- 'FULL_TIME', 'PART_TIME', 'SEASONAL', 'CONTRACTOR'
  base_hourly_rate_cents INTEGER NOT NULL DEFAULT 0,
  overtime_multiplier_bps INTEGER NOT NULL DEFAULT 15000, -- 1.5x = 15000 basis points
  start_date DATE NOT NULL,
  end_date DATE,
  notice_period_days INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Property & Department Assignments
CREATE TABLE IF NOT EXISTS employee_property_assignments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE,
  start_date DATE NOT NULL,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_department_assignments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  department TEXT NOT NULL, -- 'FRONT_DESK', 'HOUSEKEEPING', 'FOOD_AND_BEVERAGE', 'KITCHEN', 'MAINTENANCE', 'ENGINEERING', 'SECURITY', 'SPA', 'FINANCE', 'HR', 'MANAGEMENT'
  role_title TEXT NOT NULL,
  is_supervisor BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Labor Policies-as-Code
CREATE TABLE IF NOT EXISTS workforce_policies (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  jurisdiction TEXT NOT NULL, -- 'INDIA_LABOUR_CODES_2025', 'EU_WORKING_TIME', 'US_FLSA', 'GLOBAL_HOSPITALITY_ILO172'
  legal_reference TEXT NOT NULL,
  max_daily_hours REAL NOT NULL DEFAULT 10.0,
  max_weekly_hours REAL NOT NULL DEFAULT 48.0,
  min_rest_interval_hours REAL NOT NULL DEFAULT 11.0,
  max_consecutive_days INTEGER NOT NULL DEFAULT 6,
  meal_break_minutes INTEGER NOT NULL DEFAULT 30,
  meal_break_after_hours REAL NOT NULL DEFAULT 5.0,
  effective_from DATE NOT NULL,
  effective_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Shift Templates & Rosters
CREATE TABLE IF NOT EXISTS shift_templates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  department TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  start_time TEXT NOT NULL, -- '07:00'
  end_time TEXT NOT NULL, -- '15:00'
  duration_hours REAL NOT NULL DEFAULT 8.0,
  is_overnight BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shift_rosters (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  department TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'VALIDATING', 'CONFLICTED', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'AMENDED', 'CANCELLED', 'ARCHIVED'
  version INTEGER NOT NULL DEFAULT 1,
  published_at TIMESTAMPTZ,
  approved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roster_assignments (
  id TEXT PRIMARY KEY,
  roster_id TEXT NOT NULL REFERENCES shift_rosters(id) ON DELETE CASCADE,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  shift_template_id TEXT NOT NULL REFERENCES shift_templates(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  role_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED', -- 'SCHEDULED', 'SWAPPED', 'CANCELLED', 'COMPLETED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shift_swap_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  roster_id TEXT NOT NULL REFERENCES shift_rosters(id) ON DELETE CASCADE,
  source_assignment_id TEXT NOT NULL REFERENCES roster_assignments(id) ON DELETE CASCADE,
  source_employee_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  target_employee_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  target_assignment_id TEXT REFERENCES roster_assignments(id) ON DELETE SET NULL,
  peer_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'PENDING_PEER', -- 'PENDING_PEER', 'PENDING_MANAGER', 'APPROVED', 'REJECTED', 'CANCELLED'
  rejection_reason TEXT,
  manager_approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Time & Attendance Records (Raw Event Provenance)
CREATE TABLE IF NOT EXISTS attendance_events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL, -- 'CLOCK_IN', 'BREAK_START', 'BREAK_END', 'CLOCK_OUT'
  event_timestamp TIMESTAMPTZ NOT NULL,
  source TEXT NOT NULL DEFAULT 'APP', -- 'APP', 'TERMINAL_PIN', 'TERMINAL_NFC', 'SUPERVISOR_MANUAL'
  device_id TEXT,
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED', -- 'VERIFIED', 'DISPUTED', 'REJECTED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timesheets (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  work_date DATE NOT NULL,
  scheduled_hours REAL NOT NULL DEFAULT 0.0,
  regular_hours REAL NOT NULL DEFAULT 0.0,
  approved_overtime_hours REAL NOT NULL DEFAULT 0.0,
  unapproved_overtime_hours REAL NOT NULL DEFAULT 0.0,
  paid_leave_hours REAL NOT NULL DEFAULT 0.0,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- 'PENDING_REVIEW', 'DISPUTED', 'CORRECTED', 'APPROVED'
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timesheet_corrections (
  id TEXT PRIMARY KEY,
  timesheet_id TEXT NOT NULL REFERENCES timesheets(id) ON DELETE CASCADE,
  original_event_id TEXT REFERENCES attendance_events(id) ON DELETE SET NULL,
  requested_timestamp TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL,
  requested_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING_REVIEW', -- 'PENDING_REVIEW', 'APPROVED', 'REJECTED'
  approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Leave Management & Accruals
CREATE TABLE IF NOT EXISTS leave_entitlements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL, -- 'ANNUAL', 'SICK', 'CASUAL', 'MATERNITY', 'PATERNITY', 'COMP_OFF'
  balance_hours REAL NOT NULL DEFAULT 0.0,
  accrued_hours REAL NOT NULL DEFAULT 0.0,
  used_hours REAL NOT NULL DEFAULT 0.0,
  carry_forward_cap_hours REAL NOT NULL DEFAULT 80.0,
  year INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_hours REAL NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'SUBMITTED', -- 'SUBMITTED', 'APPROVED', 'REJECTED', 'CANCELLED'
  approved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Payroll Preparation Batches
CREATE TABLE IF NOT EXISTS payroll_input_batches (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  legal_entity_id TEXT NOT NULL,
  pay_period_start DATE NOT NULL,
  pay_period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- 'DRAFT', 'COLLECTING_INPUTS', 'VALIDATING', 'EXCEPTIONS_FOUND', 'PENDING_HR_APPROVAL', 'PENDING_PAYROLL_APPROVAL', 'APPROVED', 'EXPORTED', 'PROVIDER_ACCEPTED', 'PROVIDER_REJECTED', 'RECONCILED', 'ARCHIVED'
  total_regular_hours REAL NOT NULL DEFAULT 0.0,
  total_overtime_hours REAL NOT NULL DEFAULT 0.0,
  total_gross_cents BIGINT NOT NULL DEFAULT 0,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  exported_at TIMESTAMPTZ,
  export_idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payroll_input_lines (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES payroll_input_batches(id) ON DELETE CASCADE,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  regular_hours REAL NOT NULL DEFAULT 0.0,
  approved_overtime_hours REAL NOT NULL DEFAULT 0.0,
  paid_leave_hours REAL NOT NULL DEFAULT 0.0,
  base_rate_cents INTEGER NOT NULL,
  gross_wage_cents BIGINT NOT NULL,
  allowances_cents BIGINT NOT NULL DEFAULT 0,
  deductions_cents BIGINT NOT NULL DEFAULT 0,
  net_wage_cents BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Skills, Certifications & Task Gating
CREATE TABLE IF NOT EXISTS skill_definitions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department TEXT NOT NULL,
  is_mandatory_for_specialized_tasks BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_certifications (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  employment_id TEXT NOT NULL REFERENCES employment_relationships(id) ON DELETE CASCADE,
  skill_code TEXT NOT NULL REFERENCES skill_definitions(code) ON DELETE CASCADE,
  certified_at DATE NOT NULL,
  expires_at DATE,
  verified_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE', 'EXPIRED', 'REVOKED'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Workplace Safety & Confidential Incidents
CREATE TABLE IF NOT EXISTS workplace_incidents (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  incident_type TEXT NOT NULL, -- 'SAFETY_HAZARD', 'WORKPLACE_INJURY', 'EQUIPMENT_DEFECT', 'WHISTLEBLOWER_GRIEVANCE', 'HARASSMENT_COMPLAINT'
  is_confidential_whistleblower BOOLEAN NOT NULL DEFAULT FALSE,
  reporter_id TEXT,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REPORTED', -- 'REPORTED', 'INVESTIGATING', 'CORRECTIVE_ACTION_PENDING', 'RESOLVED', 'CLOSED'
  investigator_id TEXT,
  investigation_notes TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Optimization Runs & Scheduling Logs
CREATE TABLE IF NOT EXISTS workforce_optimization_runs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  department TEXT NOT NULL,
  roster_id TEXT NOT NULL REFERENCES shift_rosters(id) ON DELETE CASCADE,
  solver_result TEXT NOT NULL, -- 'OPTIMAL', 'FEASIBLE', 'INFEASIBLE', 'TIME_LIMIT', 'ERROR'
  computation_time_ms INTEGER NOT NULL DEFAULT 0,
  hard_constraints_violated INTEGER NOT NULL DEFAULT 0,
  total_rostered_hours REAL NOT NULL DEFAULT 0.0,
  estimated_labor_cost_cents BIGINT NOT NULL DEFAULT 0,
  explanation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-performance workforce queries
CREATE INDEX IF NOT EXISTS idx_v13_emp_person_tenant ON employee_persons(tenant_id, email);
CREATE INDEX IF NOT EXISTS idx_v13_employment_tenant ON employment_relationships(tenant_id, legal_entity_id, employment_status);
CREATE INDEX IF NOT EXISTS idx_v13_prop_assign ON employee_property_assignments(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_v13_dept_assign ON employee_department_assignments(tenant_id, property_id, department);
CREATE INDEX IF NOT EXISTS idx_v13_roster_dates ON shift_rosters(tenant_id, property_id, department, start_date);
CREATE INDEX IF NOT EXISTS idx_v13_roster_assign ON roster_assignments(roster_id, employment_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_v13_attendance_emp ON attendance_events(tenant_id, employment_id, event_timestamp);
CREATE INDEX IF NOT EXISTS idx_v13_timesheets_emp ON timesheets(tenant_id, employment_id, work_date);
CREATE INDEX IF NOT EXISTS idx_v13_leave_emp ON leave_requests(tenant_id, employment_id, status);
CREATE INDEX IF NOT EXISTS idx_v13_payroll_batch ON payroll_input_batches(tenant_id, legal_entity_id, status);
-- ==============================================================================
-- AI HOTEL OS â€” PHASE 13 V2: GLOBAL WORKFORCE INTELLIGENCE CLOUD
-- Enterprise Human Capital Schema, Bi-temporal Audit, Constraint Scheduling & Safety
-- Migration: 20261118350000_phase13_v2_workforce_intelligence.sql
-- ==============================================================================

-- 1. LEGAL EMPLOYERS
CREATE TABLE IF NOT EXISTS legal_employers (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    legal_name TEXT NOT NULL,
    registration_number TEXT,
    tax_identifier TEXT,
    country_code TEXT NOT NULL DEFAULT 'IN',
    state_province TEXT,
    default_currency TEXT NOT NULL DEFAULT 'INR',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. EMPLOYEE RELATIONSHIP VERSIONS (Bi-temporal History)
CREATE TABLE IF NOT EXISTS employee_relationship_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employment_relationship_id TEXT NOT NULL,
    person_id TEXT NOT NULL,
    legal_employer_id TEXT NOT NULL,
    contract_type TEXT NOT NULL,
    pay_basis TEXT NOT NULL,
    base_rate_minor_units BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    valid_from TIMESTAMPTZ NOT NULL,
    valid_to TIMESTAMPTZ,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    authorizing_user_id TEXT NOT NULL,
    change_reason TEXT
);

-- 3. EMPLOYEE ACCOMMODATIONS (Operational Restrictions - Medical Isolation)
CREATE TABLE IF NOT EXISTS employee_accommodations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    person_id TEXT NOT NULL,
    restriction_code TEXT NOT NULL,
    description TEXT NOT NULL,
    effective_start TIMESTAMPTZ NOT NULL,
    effective_end TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. WORKFORCE POLICY VERSIONS
CREATE TABLE IF NOT EXISTS workforce_policy_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    policy_code TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    version_number INT NOT NULL,
    max_weekly_hours NUMERIC(5,2) NOT NULL DEFAULT 48.00,
    min_rest_hours_between_shifts NUMERIC(4,2) NOT NULL DEFAULT 12.00,
    max_consecutive_days INT NOT NULL DEFAULT 6,
    overtime_multiplier NUMERIC(4,2) NOT NULL DEFAULT 2.00,
    rules_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    effective_from TIMESTAMPTZ NOT NULL,
    effective_to TIMESTAMPTZ,
    approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. WORKFORCE POLICY EVALUATIONS (Deterministic Audit Log)
CREATE TABLE IF NOT EXISTS workforce_policy_evaluations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    shift_id TEXT,
    policy_version_id TEXT,
    decision TEXT NOT NULL, -- ALLOWED, ALLOWED_WITH_REVIEW, BLOCKED
    checks_json JSONB NOT NULL,
    violations_json JSONB NOT NULL DEFAULT '[]'::JSONB,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. STAFFING TWIN SNAPSHOTS & SHORTAGES
CREATE TABLE IF NOT EXISTS staffing_twin_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    department TEXT NOT NULL,
    horizon TEXT NOT NULL, -- NEXT_4_HOURS, NEXT_SHIFT, NEXT_DAY, NEXT_7_DAYS
    scheduled_count INT NOT NULL DEFAULT 0,
    verified_present_count INT NOT NULL DEFAULT 0,
    forecast_demand_count INT NOT NULL DEFAULT 0,
    shortage_count INT NOT NULL DEFAULT 0,
    coverage_risk_level TEXT NOT NULL DEFAULT 'LOW', -- LOW, MEDIUM, HIGH, CRITICAL
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ROSTER OPTIMIZATION CANDIDATES (Plan A, Plan B, Plan C)
CREATE TABLE IF NOT EXISTS roster_optimization_candidates (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    optimization_run_id TEXT NOT NULL,
    plan_tier TEXT NOT NULL, -- PLAN_A_COVERAGE, PLAN_B_COST, PLAN_C_CONTINUITY
    feasibility_status TEXT NOT NULL, -- FEASIBLE, INFEASIBLE, TIME_LIMIT
    coverage_percentage NUMERIC(5,2) NOT NULL,
    estimated_cost_minor_units BIGINT NOT NULL,
    estimated_overtime_hours NUMERIC(6,2) NOT NULL,
    preference_satisfaction_percentage NUMERIC(5,2) NOT NULL,
    fairness_score NUMERIC(5,2) NOT NULL,
    schedule_data_json JSONB NOT NULL,
    tradeoff_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. SHIFT MARKETPLACE REQUESTS
CREATE TABLE IF NOT EXISTS shift_marketplace_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    request_type TEXT NOT NULL, -- OPEN_SHIFT_CLAIM, PEER_SWAP
    original_shift_id TEXT NOT NULL,
    target_shift_id TEXT,
    initiating_employee_id TEXT NOT NULL,
    counterparty_employee_id TEXT,
    status TEXT NOT NULL, -- DRAFT, OPEN, PENDING_EMPLOYEE_ACCEPTANCE, POLICY_VALIDATING, PENDING_MANAGER_APPROVAL, APPROVED, PUBLISHED, REJECTED, WITHDRAWN, EXPIRED
    policy_evaluation_id TEXT,
    manager_decision_by TEXT,
    manager_decision_at TIMESTAMPTZ,
    manager_decision_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. SHIFT CHANGE ACKNOWLEDGMENTS
CREATE TABLE IF NOT EXISTS shift_change_acknowledgments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    roster_id TEXT NOT NULL,
    shift_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    previous_start TIMESTAMPTZ,
    new_start TIMESTAMPTZ NOT NULL,
    notice_hours_given NUMERIC(6,2) NOT NULL,
    acknowledged_at TIMESTAMPTZ,
    notification_delivery_status TEXT NOT NULL DEFAULT 'DELIVERED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CROSS-PROPERTY RELIEF REQUESTS & COST ALLOCATIONS
CREATE TABLE IF NOT EXISTS cross_property_relief_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    requesting_property_id TEXT NOT NULL,
    lending_property_id TEXT NOT NULL,
    legal_employer_id TEXT NOT NULL,
    department TEXT NOT NULL,
    role_required TEXT NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    worker_count INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL', -- PENDING_APPROVAL, APPROVED, REJECTED, FULFILLED, CANCELLED
    lending_manager_approved_by TEXT,
    receiving_manager_approved_by TEXT,
    hr_director_approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cross_property_cost_allocations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    relief_request_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    source_property_id TEXT NOT NULL,
    target_property_id TEXT NOT NULL,
    allocated_amount_minor_units BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    gl_journal_entry_id TEXT,
    allocated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. TIMESHEET DISPUTES & EVIDENCE
CREATE TABLE IF NOT EXISTS timesheet_disputes (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    timesheet_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    disputed_field TEXT NOT NULL, -- CLOCKED_START, CLOCKED_END, BREAK_DURATION
    attested_value TEXT NOT NULL,
    evidence_notes TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, UNDER_REVIEW, APPROVED, REJECTED, ESCALATED
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. PAYROLL RECONCILIATIONS & RETRO ADJUSTMENTS
CREATE TABLE IF NOT EXISTS payroll_input_reconciliations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    batch_id TEXT NOT NULL,
    status TEXT NOT NULL, -- PREPARING, VALIDATING, EXCEPTION_REVIEW, HR_APPROVAL, PAYROLL_APPROVAL, EXPORT_PENDING, EXPORTED, PROVIDER_ACCEPTED, PROVIDER_REJECTED, RECONCILED, CLOSED
    line_count INT NOT NULL,
    total_gross_minor_units BIGINT NOT NULL,
    mismatch_count INT NOT NULL DEFAULT 0,
    mismatches_json JSONB NOT NULL DEFAULT '[]'::JSONB,
    export_idempotency_key TEXT,
    provider_reference TEXT,
    provider_response_code TEXT,
    reconciled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payroll_retro_adjustments (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    source_period_start DATE NOT NULL,
    source_period_end DATE NOT NULL,
    target_batch_id TEXT NOT NULL,
    adjustment_type TEXT NOT NULL, -- UNDERPAYMENT_CORRECTION, MISSED_OVERTIME, RETROACTIVE_WAGE_INCREASE
    amount_minor_units BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    approved_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. TIP POOLS & SERVICE CHARGES
CREATE TABLE IF NOT EXISTS tip_pool_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    pool_name TEXT NOT NULL,
    collection_source TEXT NOT NULL, -- RESTAURANT_POS, ROOM_SERVICE, BANQUET_SERVICE_CHARGE
    allocation_method TEXT NOT NULL, -- HOURS_WORKED, POINT_SYSTEM, EQUAL_SPLIT
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tip_allocation_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    tip_pool_id TEXT NOT NULL,
    period_start TIMESTAMPTZ NOT NULL,
    period_end TIMESTAMPTZ NOT NULL,
    total_collected_minor_units BIGINT NOT NULL,
    total_distributed_minor_units BIGINT NOT NULL,
    rounding_residual_minor_units BIGINT NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    status TEXT NOT NULL DEFAULT 'CALCULATED', -- CALCULATED, APPROVED, POSTED_TO_PAYROLL
    approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tip_allocation_lines (
    id TEXT PRIMARY KEY,
    allocation_run_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    eligible_hours NUMERIC(6,2),
    weight_points NUMERIC(4,2),
    allocated_amount_minor_units BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. CONFIDENTIAL HR CASES (POSH, Whistleblower, Protected Grievances)
CREATE TABLE IF NOT EXISTS confidential_hr_cases (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    case_number TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL, -- POSH_HARASSMENT, WHISTLEBLOWER, RETALIATION, WAGE_DISPUTE
    complainant_person_id TEXT NOT NULL,
    accused_person_id TEXT,
    case_status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, INVESTIGATING, COMMITTEE_REVIEW, RESOLVED, DISMISSED
    is_confidential BOOLEAN NOT NULL DEFAULT TRUE,
    summary_encrypted TEXT NOT NULL,
    assigned_investigator_id TEXT NOT NULL,
    resolution_summary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS confidential_hr_case_access_grants (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    granted_person_id TEXT NOT NULL,
    access_level TEXT NOT NULL, -- INVESTIGATOR, COMMITTEE_MEMBER, LEGAL_COUNSEL
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    granted_by TEXT NOT NULL
);

-- 15. AI WORKFORCE RECOMMENDATIONS & DECISION AUDIT
CREATE TABLE IF NOT EXISTS workforce_ai_recommendations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    agent_name TEXT NOT NULL, -- DemandForecastAnalyst, RosterOptimizationAdvisor, etc.
    recommendation_type TEXT NOT NULL, -- STAFFING_SURGE, RELIEF_STAFF_SUGGESTION, FAIRNESS_REBALANCE
    payload_json JSONB NOT NULL,
    confidence_score NUMERIC(4,3) NOT NULL,
    review_status TEXT NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW', -- PENDING_HUMAN_REVIEW, ACCEPTED, REJECTED, CONTESTED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workforce_ai_human_decisions (
    id TEXT PRIMARY KEY,
    recommendation_id TEXT NOT NULL,
    reviewer_user_id TEXT NOT NULL,
    decision TEXT NOT NULL, -- ACCEPT, REJECT, MODIFY
    rationale TEXT NOT NULL,
    decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_ai_review_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    recommendation_id TEXT,
    challenged_aspect TEXT NOT NULL,
    employee_rationale TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'SUBMITTED', -- SUBMITTED, IN_REVIEW, UPHELD, OVERTURNED
    hr_reviewer_id TEXT,
    hr_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_emp_rel_versions_rel ON employee_relationship_versions(employment_relationship_id, valid_from);
CREATE INDEX IF NOT EXISTS idx_staffing_twin_prop_dept ON staffing_twin_snapshots(property_id, department, captured_at);
CREATE INDEX IF NOT EXISTS idx_shift_market_status ON shift_marketplace_requests(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_confidential_cases_accused ON confidential_hr_cases(accused_person_id);
CREATE INDEX IF NOT EXISTS idx_payroll_reconcile_batch ON payroll_input_reconciliations(batch_id, status);
-- ==============================================================================
-- AI HOTEL OS â€” PHASE 14: GLOBAL HOSPITALITY INTELLIGENCE CLOUD
-- Enterprise Data Fabric, Semantic Metrics, Lineage, GRC & Executive Decisions
-- Migration: 20261118360000_phase14_executive_intelligence_governance.sql
-- ==============================================================================

-- 1. SOURCE SYSTEM REGISTRATIONS & DATA PRODUCTS
CREATE TABLE IF NOT EXISTS source_system_registrations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    system_code TEXT NOT NULL, -- PMS, POS, GL, WORKFORCE, SMART_BUILDING, OTA_HUB
    system_name TEXT NOT NULL,
    owning_team TEXT NOT NULL,
    is_authoritative BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_product_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL UNIQUE,
    source_system_code TEXT NOT NULL,
    schema_version INT NOT NULL DEFAULT 1,
    classification TEXT NOT NULL DEFAULT 'INTERNAL', -- PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED, HIGHLY_RESTRICTED
    freshness_sla_seconds INT NOT NULL DEFAULT 300,
    retention_days INT NOT NULL DEFAULT 2555,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. INGESTION RUNS & ANALYTICAL SNAPSHOTS
CREATE TABLE IF NOT EXISTS data_ingestion_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    source_cursor TEXT,
    records_ingested INT NOT NULL DEFAULT 0,
    checksum TEXT,
    status TEXT NOT NULL, -- COMPLETED, DEGRADED, FAILED
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS analytical_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    business_date DATE NOT NULL,
    available_room_nights INT NOT NULL DEFAULT 0,
    sold_room_nights INT NOT NULL DEFAULT 0,
    net_room_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    fnb_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    gross_operating_profit_minor_units BIGINT NOT NULL DEFAULT 0,
    departmental_labor_cost_minor_units BIGINT NOT NULL DEFAULT 0,
    energy_kwh NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    currency TEXT NOT NULL DEFAULT 'INR',
    data_cutoff TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SEMANTIC KPI REGISTRY & VERSIONING
CREATE TABLE IF NOT EXISTS metric_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    metric_code TEXT NOT NULL, -- metric.occupancy_rate, metric.adr, metric.revpar, metric.goppar
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    version_number INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'ACTIVE', -- DRAFT, IN_REVIEW, TESTED, APPROVED, ACTIVE, SUPERSEDED, RETIRED
    formula_expression TEXT NOT NULL,
    date_grain TEXT NOT NULL DEFAULT 'DAILY',
    currency TEXT NOT NULL DEFAULT 'INR',
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DATA QUALITY RULES & FINDINGS
CREATE TABLE IF NOT EXISTS data_quality_rules (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    rule_code TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    rule_category TEXT NOT NULL, -- SCHEMA, FRESHNESS, FINANCIAL_RECONCILIATION, UNIQUENESS
    severity TEXT NOT NULL DEFAULT 'HIGH', -- LOW, MEDIUM, HIGH, CRITICAL
    assertion_expression TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_quality_findings (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    rule_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    status TEXT NOT NULL, -- PASS, WARN, FAIL
    violation_message TEXT,
    affected_dashboards JSONB NOT NULL DEFAULT '[]'::JSONB,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. OPENLINEAGE NODES & EDGES
CREATE TABLE IF NOT EXISTS data_lineage_nodes (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    node_type TEXT NOT NULL, -- DATASET, JOB, TRANSFORMATION, METRIC, DASHBOARD, DECISION
    node_name TEXT NOT NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_lineage_edges (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    source_node_id TEXT NOT NULL,
    target_node_id TEXT NOT NULL,
    transformation_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. CROSS-SYSTEM RECONCILIATIONS
CREATE TABLE IF NOT EXISTS cross_system_reconciliations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    reconciliation_type TEXT NOT NULL, -- PMS_ROOMS_VS_REPORTING, POS_VS_GL_SALES, PAYROLL_VS_GL_LABOR
    source_system_value NUMERIC(14,2) NOT NULL,
    target_system_value NUMERIC(14,2) NOT NULL,
    delta_value NUMERIC(14,2) NOT NULL,
    status TEXT NOT NULL, -- RECONCILED, DISCREPANCY_FLAGGED, UNDER_INVESTIGATION
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. EXECUTIVE ANALYSIS RUNS (Grounded AI)
CREATE TABLE IF NOT EXISTS executive_analysis_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    query_text TEXT NOT NULL,
    analysis_type TEXT NOT NULL DEFAULT 'FACTOR_DECOMPOSITION',
    metrics_used JSONB NOT NULL DEFAULT '[]'::JSONB,
    factors_json JSONB NOT NULL DEFAULT '[]'::JSONB,
    summary_text TEXT NOT NULL,
    data_cutoff TIMESTAMPTZ NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. EXECUTIVE DECISION GOVERNANCE & INITIATIVES
CREATE TABLE IF NOT EXISTS executive_decisions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT,
    title TEXT NOT NULL,
    category TEXT NOT NULL, -- CAPITAL_INVESTMENT, STAFFING_EXPANSION, MARKETING_CAMPAIGN, RENOVATION
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, EVIDENCE_COLLECTION, SCENARIO_EVALUATION, PENDING_APPROVAL, APPROVED, REJECTED, IMPLEMENTED, CLOSED
    version_number INT NOT NULL DEFAULT 1,
    problem_statement TEXT NOT NULL,
    financial_impact_minor_units BIGINT NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS executive_decision_approvals (
    id TEXT PRIMARY KEY,
    decision_id TEXT NOT NULL,
    approver_user_id TEXT NOT NULL,
    approver_role TEXT NOT NULL, -- CEO, CFO, OWNER, REGIONAL_VP
    decision TEXT NOT NULL, -- APPROVE, REJECT
    reason TEXT,
    approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_initiatives (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    decision_id TEXT NOT NULL,
    title TEXT NOT NULL,
    responsible_owner TEXT NOT NULL,
    target_kpi_code TEXT NOT NULL,
    baseline_value NUMERIC(12,2) NOT NULL,
    target_value NUMERIC(12,2) NOT NULL,
    observed_actual_value NUMERIC(12,2),
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, ACHIEVED, MISSED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. GRC: RISKS, CONTROLS & CONTINUOUS MONITORING
CREATE TABLE IF NOT EXISTS governance_risks (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    risk_code TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL, -- CYBERSECURITY, FINANCIAL, OPERATIONAL, COMPLIANCE
    inherent_severity TEXT NOT NULL, -- LOW, MEDIUM, HIGH, CRITICAL
    residual_severity TEXT NOT NULL,
    owner_user_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS governance_controls (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    control_code TEXT NOT NULL, -- NIST_CSF_PR_AC_01, NIST_AI_RMF_GOVERN_01
    framework TEXT NOT NULL DEFAULT 'NIST_CSF_2_0',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    evaluation_method TEXT NOT NULL DEFAULT 'AUTOMATED', -- AUTOMATED, MANUAL_EVIDENCE
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS governance_control_evaluations (
    id TEXT PRIMARY KEY,
    control_id TEXT NOT NULL,
    status TEXT NOT NULL, -- PASS, FAIL, PARTIAL, EVIDENCE_EXPIRED, NOT_TESTED
    evidence_reference TEXT,
    evaluated_by TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AI MODEL GOVERNANCE & EXECUTIVE REPORTS
CREATE TABLE IF NOT EXISTS ai_model_governance_records (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    model_name TEXT NOT NULL,
    version_tag TEXT NOT NULL,
    primary_purpose TEXT NOT NULL,
    risk_tier TEXT NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, CRITICAL
    deployment_status TEXT NOT NULL DEFAULT 'APPROVED', -- SHADOW, PILOT, APPROVED, PAUSED, RETIRED
    emergency_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    last_evaluated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS executive_report_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    report_title TEXT NOT NULL,
    period_label TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, GENERATING, QUALITY_CHECK, APPROVED, PUBLISHED, SUPERSEDED
    report_payload_json JSONB NOT NULL,
    data_cutoff TIMESTAMPTZ NOT NULL,
    export_checksum TEXT NOT NULL,
    authorized_recipients JSONB NOT NULL DEFAULT '[]'::JSONB,
    published_by TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_dependencies (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    service_name TEXT NOT NULL,
    criticality TEXT NOT NULL, -- TIER_0_CRITICAL, TIER_1_IMPORTANT, TIER_2_STANDARD
    status TEXT NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, DEGRADED, OUTAGE
    recovery_plan_reference TEXT NOT NULL,
    last_tested_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR EXECUTIVE QUERIES
CREATE INDEX IF NOT EXISTS idx_analytical_snap_prop_date ON analytical_snapshots(tenant_id, property_id, business_date);
CREATE INDEX IF NOT EXISTS idx_quality_finding_dataset ON data_quality_findings(tenant_id, dataset_id, evaluated_at);
CREATE INDEX IF NOT EXISTS idx_exec_decisions_status ON executive_decisions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_control_eval_control ON governance_control_evaluations(control_id, evaluated_at);


-- ==================== migrations/20261118370000_phase14_v2_enterprise_intelligence_fabric.sql ====================
-- AI HOTEL OS — PHASE 14 V2 ULTIMATE: Enterprise Intelligence Fabric & Data Trust Control Plane
CREATE TABLE IF NOT EXISTS public.canonical_source_definitions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    domain_code TEXT NOT NULL,
    domain_name TEXT NOT NULL,
    authoritative_service TEXT NOT NULL,
    data_owner TEXT NOT NULL,
    business_owner TEXT NOT NULL,
    schema_version INTEGER NOT NULL DEFAULT 1,
    update_frequency_seconds INTEGER NOT NULL DEFAULT 300,
    classification TEXT NOT NULL DEFAULT 'INTERNAL',
    retention_days INTEGER NOT NULL DEFAULT 2555,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.master_data_mappings (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    canonical_id TEXT NOT NULL,
    source_system TEXT NOT NULL,
    source_entity_id TEXT NOT NULL,
    effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    effective_to TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    conflict_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.data_product_contracts (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    contract_code TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    owner_team TEXT NOT NULL,
    source_system TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    schema_definition JSONB NOT NULL DEFAULT '{}'::jsonb,
    primary_keys TEXT[] NOT NULL DEFAULT '{}',
    freshness_sla_seconds INTEGER NOT NULL DEFAULT 300,
    data_classification TEXT NOT NULL DEFAULT 'INTERNAL',
    residency_regions TEXT[] NOT NULL DEFAULT '{"GLOBAL"}',
    permitted_consumers TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.data_contract_test_runs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    contract_id TEXT NOT NULL REFERENCES public.data_product_contracts(id) ON DELETE CASCADE,
    test_suite_name TEXT NOT NULL,
    test_result TEXT NOT NULL,
    passed_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    findings JSONB NOT NULL DEFAULT '[]'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.analytics_backfill_requests (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    property_id TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    contract_version INTEGER NOT NULL DEFAULT 1,
    transformation_version INTEGER NOT NULL DEFAULT 1,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    records_reprocessed INTEGER NOT NULL DEFAULT 0,
    requested_by TEXT NOT NULL,
    approved_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.temporal_data_snapshots (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    property_id TEXT NOT NULL,
    property_business_date DATE NOT NULL,
    financial_accounting_date DATE NOT NULL,
    as_of_cutoff TIMESTAMPTZ NOT NULL,
    event_occurred_at TIMESTAMPTZ,
    source_effective_at TIMESTAMPTZ,
    rooms_available INTEGER NOT NULL DEFAULT 0,
    rooms_sold INTEGER NOT NULL DEFAULT 0,
    rooms_out_of_order INTEGER NOT NULL DEFAULT 0,
    room_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    total_revenue_minor_units BIGINT NOT NULL DEFAULT 0,
    gop_minor_units BIGINT NOT NULL DEFAULT 0,
    labor_cost_minor_units BIGINT NOT NULL DEFAULT 0,
    energy_kwh NUMERIC(10, 2) NOT NULL DEFAULT 0,
    trust_status TEXT NOT NULL DEFAULT 'UNKNOWN',
    quality_reasons TEXT[] NOT NULL DEFAULT '{}',
    lineage_checksum TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.semantic_metric_versions (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    metric_code TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    formula TEXT NOT NULL,
    unit TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    business_owner TEXT NOT NULL,
    approved_by TEXT,
    impact_dashboards TEXT[] NOT NULL DEFAULT '{}',
    impact_reports TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.data_trust_evaluations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    dataset_id TEXT NOT NULL,
    pipeline_stage TEXT NOT NULL,
    trust_outcome TEXT NOT NULL,
    fail_closed BOOLEAN NOT NULL DEFAULT true,
    findings_count INTEGER NOT NULL DEFAULT 0,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reconciliation_ledgers_v2 (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    reconciliation_pair TEXT NOT NULL,
    source_system TEXT NOT NULL,
    target_system TEXT NOT NULL,
    source_amount_minor_units BIGINT NOT NULL DEFAULT 0,
    target_amount_minor_units BIGINT NOT NULL DEFAULT 0,
    variance_minor_units BIGINT NOT NULL DEFAULT 0,
    variance_percent NUMERIC(8, 4) NOT NULL DEFAULT 0,
    threshold_percent NUMERIC(8, 4) NOT NULL DEFAULT 0.01,
    is_balanced BOOLEAN NOT NULL DEFAULT true,
    status TEXT NOT NULL DEFAULT 'BALANCED',
    investigation_notes TEXT,
    assigned_owner TEXT,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.executive_ai_tool_audits (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    tool_name TEXT NOT NULL,
    arguments JSONB NOT NULL DEFAULT '{}'::jsonb,
    grounding_classification TEXT NOT NULL,
    evidence_datasets TEXT[] NOT NULL DEFAULT '{}',
    is_authorized BOOLEAN NOT NULL DEFAULT true,
    response_tokens INTEGER NOT NULL DEFAULT 0,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.executive_decision_cases (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    current_state TEXT NOT NULL DEFAULT 'DRAFT',
    proposer_id TEXT NOT NULL,
    target_kpi_code TEXT NOT NULL,
    baseline_value NUMERIC(14, 4) NOT NULL,
    target_delta NUMERIC(14, 4) NOT NULL,
    observed_actual_value NUMERIC(14, 4),
    outcome_status TEXT DEFAULT 'PENDING',
    immutable_snapshot_sha256 TEXT,
    canonical_dispatch_ref TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.grc_control_evidence_v2 (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    control_code TEXT NOT NULL,
    framework TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NOT_EVALUATED',
    evidence_url TEXT NOT NULL,
    sha256_checksum TEXT NOT NULL,
    valid_until TIMESTAMPTZ NOT NULL,
    verified_by TEXT NOT NULL,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_model_registry_v2 (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    model_code TEXT NOT NULL,
    version TEXT NOT NULL,
    risk_tier TEXT NOT NULL,
    lifecycle_state TEXT NOT NULL DEFAULT 'EXPERIMENTAL',
    owner_team TEXT NOT NULL,
    drift_score NUMERIC(5, 4) NOT NULL DEFAULT 0,
    fairness_score NUMERIC(5, 4) NOT NULL DEFAULT 1.0,
    hallucination_rate NUMERIC(5, 4) NOT NULL DEFAULT 0,
    is_emergency_suspended BOOLEAN NOT NULL DEFAULT false,
    suspension_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.executive_report_publications (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    report_template_code TEXT NOT NULL,
    title TEXT NOT NULL,
    reporting_period TEXT NOT NULL,
    publication_version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    author_id TEXT NOT NULL,
    approved_by TEXT,
    published_at TIMESTAMPTZ,
    sha256_seal TEXT,
    supersedes_report_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- ============================================================================
-- AI HOTEL OS - PHASE 15 DATABASE MIGRATION
-- Ultimate Production Assurance, Enterprise Reliability & Global Hotel Launch Command Center
-- Migration: 20261118380000_phase15_production_assurance.sql
-- ============================================================================

-- 1. Assurance System Components Registry
CREATE TABLE IF NOT EXISTS public.assurance_system_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    component_name TEXT NOT NULL,
    phase_number INT NOT NULL,
    subsystem_key TEXT NOT NULL UNIQUE,
    implementation_status TEXT NOT NULL CHECK (implementation_status IN ('NOT_IMPLEMENTED', 'SIMULATED_ONLY', 'PILOT_READY', 'PRODUCTION_VERIFIED')),
    verification_level TEXT NOT NULL CHECK (verification_level IN ('UNTESTED', 'UNIT_PASSED', 'INTEGRATION_PASSED', 'INVARIANT_CERTIFIED')),
    criticality_tier TEXT NOT NULL CHECK (criticality_tier IN ('TIER_0_MISSION_CRITICAL', 'TIER_1_BUSINESS_CRITICAL', 'TIER_2_OPERATIONAL', 'TIER_3_REPORTING')),
    owner_team TEXT NOT NULL,
    last_verified_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Business Invariant Definitions & Execution Audit
CREATE TABLE IF NOT EXISTS public.business_invariant_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    invariant_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    domain_category TEXT NOT NULL CHECK (domain_category IN ('INVENTORY', 'FINANCE', 'SECURITY', 'TENANT_ISOLATION', 'STATE_MACHINE', 'AI_SAFETY', 'HARDWARE')),
    severity TEXT NOT NULL CHECK (severity IN ('SEV0_DATA_CORRUPTION', 'SEV1_FINANCIAL_LOSS', 'SEV2_OPERATIONAL_IMPACT', 'SEV3_WARNING')),
    formal_expression TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    enforcement_mode TEXT NOT NULL CHECK (enforcement_mode IN ('BLOCKING_TRIGGER', 'SYNCHRONOUS_GATE', 'CONTINUOUS_AUDITOR')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.business_invariant_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    invariant_code TEXT NOT NULL REFERENCES public.business_invariant_definitions(invariant_code) ON DELETE CASCADE,
    execution_scope TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('PASS', 'VIOLATION_DETECTED', 'ERROR')),
    violations_count INT NOT NULL DEFAULT 0,
    violation_details JSONB DEFAULT '[]'::jsonb,
    evaluated_records_count INT NOT NULL DEFAULT 0,
    duration_ms INT NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. Provider Certification & External Access Registry
CREATE TABLE IF NOT EXISTS public.provider_certification_statuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    provider_key TEXT NOT NULL,
    provider_category TEXT NOT NULL CHECK (provider_category IN ('OTA_CHANNEL', 'PAYMENT_GATEWAY', 'HARDWARE_LOCK', 'BUILDING_IOT', 'FISCAL_INVOICING')),
    provider_name TEXT NOT NULL,
    certification_stage TEXT NOT NULL CHECK (certification_stage IN ('ADAPTER_IMPLEMENTED', 'SANDBOX_AVAILABLE', 'CERTIFICATION_IN_PROGRESS', 'PROVIDER_APPROVED')),
    official_partner_id TEXT,
    dual_publishing_protected BOOLEAN NOT NULL DEFAULT true,
    sandbox_endpoints JSONB DEFAULT '{}'::jsonb,
    production_endpoints JSONB DEFAULT '{}'::jsonb,
    last_ping_status TEXT NOT NULL DEFAULT 'HEALTHY',
    last_ping_at TIMESTAMPTZ,
    certified_by TEXT,
    certified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, provider_key)
);

-- 4. OTA Channel Integrity Checks & Cutover Plans
CREATE TABLE IF NOT EXISTS public.ota_integrity_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    check_type TEXT NOT NULL CHECK (check_type IN ('ARI_SYNC_PARITY', 'IDEMPOTENCY_REPLAY', 'DUAL_PUBLISHING_PROBE', 'WEBHOOK_SIGNATURE')),
    status TEXT NOT NULL CHECK (status IN ('PASS', 'FAIL', 'WARNING')),
    discrepancy_count INT NOT NULL DEFAULT 0,
    details JSONB DEFAULT '{}'::jsonb,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.ota_cutover_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    legacy_channel_manager TEXT NOT NULL,
    target_cutover_at TIMESTAMPTZ NOT NULL,
    cutover_stage TEXT NOT NULL CHECK (cutover_stage IN ('AUDIT_MAPPINGS', 'REQUEST_DISCONNECTION', 'FENCING_PROBE', 'FULL_SYNC_PUSH', 'WEBHOOK_CUTOVER', 'COMPLETED', 'ROLLED_BACK')),
    is_fenced_sole_publisher BOOLEAN NOT NULL DEFAULT false,
    fencing_probe_status TEXT NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Financial Integrity Checks
CREATE TABLE IF NOT EXISTS public.financial_integrity_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    check_type TEXT NOT NULL CHECK (check_type IN ('DOUBLE_ENTRY_BALANCE', 'ORPHANED_FOLIO_POSTING', 'SETTLEMENT_CLEARING_VARIANCE', 'CURRENCY_PRECISION_AUDIT')),
    fiscal_date DATE NOT NULL,
    total_debits_minor_units BIGINT NOT NULL DEFAULT 0,
    total_credits_minor_units BIGINT NOT NULL DEFAULT 0,
    variance_minor_units BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('BALANCED_ZERO_VARIANCE', 'IMBALANCE_DETECTED', 'AUDIT_EXCEPTION')),
    unreconciled_transactions_count INT NOT NULL DEFAULT 0,
    details JSONB DEFAULT '{}'::jsonb,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Security & Multi-Tenant Assurance Findings
CREATE TABLE IF NOT EXISTS public.security_assurance_findings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    asvs_category TEXT NOT NULL,
    finding_title TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL')),
    remediation_status TEXT NOT NULL CHECK (remediation_status IN ('OPEN', 'INVESTIGATING', 'REMEDIATED', 'FALSE_POSITIVE', 'ACCEPTED_RISK')),
    cve_reference TEXT,
    affected_endpoints JSONB DEFAULT '[]'::jsonb,
    remediation_notes TEXT,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    resolved_at TIMESTAMPTZ
);

-- 7. Service Level Objectives & Reliability Measurements
CREATE TABLE IF NOT EXISTS public.service_level_objectives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    service_name TEXT NOT NULL,
    tier TEXT NOT NULL CHECK (tier IN ('TIER_0', 'TIER_1', 'TIER_2', 'TIER_3')),
    sli_metric TEXT NOT NULL,
    target_slo_percentage NUMERIC(6,3) NOT NULL,
    evaluation_window_days INT NOT NULL DEFAULT 30,
    error_budget_total_seconds INT NOT NULL,
    error_budget_remaining_seconds INT NOT NULL,
    current_burn_rate NUMERIC(6,2) NOT NULL DEFAULT 1.0,
    status TEXT NOT NULL CHECK (status IN ('HEALTHY', 'BUDGET_DEPLETING', 'EXHAUSTED')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.service_level_measurements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    service_name TEXT NOT NULL,
    measurement_window_start TIMESTAMPTZ NOT NULL,
    measurement_window_end TIMESTAMPTZ NOT NULL,
    total_requests BIGINT NOT NULL DEFAULT 0,
    successful_requests BIGINT NOT NULL DEFAULT 0,
    p95_latency_ms INT NOT NULL DEFAULT 0,
    p99_latency_ms INT NOT NULL DEFAULT 0,
    measured_availability_percentage NUMERIC(6,3) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Disaster Recovery Plans & Sandbox Rehearsals
CREATE TABLE IF NOT EXISTS public.recovery_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plan_name TEXT NOT NULL,
    target_rpo_seconds INT NOT NULL,
    target_rto_seconds INT NOT NULL,
    strategy TEXT NOT NULL CHECK (strategy IN ('ACTIVE_ACTIVE_MULTI_REGION', 'MULTI_AZ_FAILOVER_WITH_PITR', 'EPHEMERAL_RESTORE_SANDBOX')),
    last_drill_at TIMESTAMPTZ,
    last_measured_rto_seconds INT,
    last_drill_result TEXT CHECK (last_drill_result IN ('SUCCESS', 'FAILED', 'DEGRADED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.recovery_drill_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plan_id UUID NOT NULL REFERENCES public.recovery_plans(id) ON DELETE CASCADE,
    drill_title TEXT NOT NULL,
    sandbox_environment_id TEXT NOT NULL,
    drill_type TEXT NOT NULL CHECK (drill_type IN ('PITR_SNAPSHOT_RESTORE', 'AZ_FAILOVER_SIMULATION', 'SPLIT_BRAIN_FENCING', 'INVARIANT_STRESS_TEST')),
    measured_rto_seconds INT NOT NULL,
    measured_rpo_seconds INT NOT NULL,
    invariants_verified_count INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('PASSED', 'FAILED', 'TIMED_OUT')),
    failure_log TEXT,
    drilled_by TEXT NOT NULL,
    drilled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Legacy Hotel Migration Orchestration
CREATE TABLE IF NOT EXISTS public.hotel_migration_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    legacy_pms_vendor TEXT NOT NULL,
    total_rooms_in_inventory INT NOT NULL,
    migration_window_start TIMESTAMPTZ NOT NULL,
    migration_window_end TIMESTAMPTZ NOT NULL,
    current_stage TEXT NOT NULL CHECK (current_stage IN ('EXTRACTION', 'DRY_RUN_VALIDATION', 'RECONCILIATION_AUDIT', 'STAKEHOLDER_SIGN_OFF', 'LIVE_CUTOVER_COMPLETED', 'ABORTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.hotel_migration_dry_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    plan_id UUID NOT NULL REFERENCES public.hotel_migration_plans(id) ON DELETE CASCADE,
    dry_run_number INT NOT NULL,
    imported_reservations_count INT NOT NULL DEFAULT 0,
    imported_folios_count INT NOT NULL DEFAULT 0,
    folio_balance_variance_minor_units BIGINT NOT NULL DEFAULT 0,
    overlapping_booking_conflicts INT NOT NULL DEFAULT 0,
    validation_status TEXT NOT NULL CHECK (validation_status IN ('CLEAN_PARITY', 'EXCEPTIONS_FOUND', 'FATAL_INVARIANT_VIOLATION')),
    exception_summary JSONB DEFAULT '{}'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Release Governance, Artifact Provenance & Canary
CREATE TABLE IF NOT EXISTS public.release_candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version_tag TEXT NOT NULL UNIQUE,
    slsa_level TEXT NOT NULL DEFAULT 'SLSA_LEVEL_3',
    commit_sha TEXT NOT NULL,
    artifact_digest_sha256 TEXT NOT NULL,
    sbom_uri TEXT,
    vulnerabilities_critical_count INT NOT NULL DEFAULT 0,
    vulnerabilities_high_count INT NOT NULL DEFAULT 0,
    test_suite_passed_count INT NOT NULL DEFAULT 0,
    test_suite_total_count INT NOT NULL DEFAULT 0,
    release_status TEXT NOT NULL CHECK (release_status IN ('CANDIDATE_BUILDING', 'SECURITY_VERIFIED', 'CANARY_ACTIVE', 'PROMOTED_PRODUCTION', 'ROLLED_BACK', 'REJECTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.release_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_id UUID NOT NULL REFERENCES public.release_candidates(id) ON DELETE CASCADE,
    approver_role TEXT NOT NULL CHECK (approver_role IN ('VP_ENGINEERING', 'SECURITY_DIRECTOR', 'ASSURANCE_LEAD', 'CFO')),
    approver_name TEXT NOT NULL,
    approval_decision TEXT NOT NULL CHECK (approval_decision IN ('APPROVED', 'REJECTED', 'CONDITIONAL')),
    digital_signature TEXT NOT NULL,
    notes TEXT,
    signed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.canary_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_id UUID NOT NULL REFERENCES public.release_candidates(id) ON DELETE CASCADE,
    canary_ring TEXT NOT NULL CHECK (canary_ring IN ('RING_0_INTERNAL', 'RING_1_PILOT_HOTELS', 'RING_2_REGIONAL_FLEET', 'RING_3_GLOBAL_FLEET')),
    traffic_percentage INT NOT NULL,
    observed_p95_ms INT NOT NULL,
    observed_5xx_rate NUMERIC(5,4) NOT NULL,
    evaluation_result TEXT NOT NULL CHECK (evaluation_result IN ('PROGRESS_TO_NEXT_RING', 'HOLD_AND_MONITOR', 'TRIGGER_EMERGENCY_ROLLBACK')),
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. 12-State Hotel Launch Readiness Gates & Governance Sign-Offs
CREATE TABLE IF NOT EXISTS public.hotel_launch_readiness_gates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    gate_state TEXT NOT NULL CHECK (gate_state IN (
        'NOT_STARTED', 'ASSESSING', 'BLOCKED', 'REMEDIATION', 
        'PILOT_READY', 'PILOT_IN_PROGRESS', 'PILOT_VERIFIED', 
        'PRODUCTION_READY', 'LIVE', 'DEGRADED', 'SUSPENDED', 'ARCHIVED'
    )),
    blockers_count INT NOT NULL DEFAULT 0,
    blockers_list JSONB DEFAULT '[]'::jsonb,
    is_live_ready BOOLEAN NOT NULL DEFAULT false,
    cutover_scheduled_at TIMESTAMPTZ,
    actual_live_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, property_id)
);

CREATE TABLE IF NOT EXISTS public.hotel_launch_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gate_id UUID NOT NULL REFERENCES public.hotel_launch_readiness_gates(id) ON DELETE CASCADE,
    stakeholder_role TEXT NOT NULL CHECK (stakeholder_role IN ('GENERAL_MANAGER', 'FINANCIAL_CONTROLLER', 'REVENUE_MANAGER', 'ASSURANCE_LEAD')),
    signoff_status TEXT NOT NULL CHECK (signoff_status IN ('SIGNED_OFF', 'PENDING', 'REJECTED')),
    signer_name TEXT NOT NULL,
    signer_title TEXT NOT NULL,
    signed_at TIMESTAMPTZ,
    comments TEXT,
    UNIQUE(gate_id, stakeholder_role)
);

-- Row Level Security (RLS) Policies
ALTER TABLE public.assurance_system_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_invariant_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_invariant_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_certification_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ota_integrity_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ota_cutover_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_integrity_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_assurance_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_level_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_level_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_drill_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_migration_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_migration_dry_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.release_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.release_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.canary_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_launch_readiness_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotel_launch_approvals ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to interact with their own tenant data
CREATE POLICY "Tenant isolation for assurance components" ON public.assurance_system_components
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for business invariants" ON public.business_invariant_definitions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for invariant executions" ON public.business_invariant_executions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for provider certifications" ON public.provider_certification_statuses
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ota integrity checks" ON public.ota_integrity_checks
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ota cutover plans" ON public.ota_cutover_plans
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for financial integrity checks" ON public.financial_integrity_checks
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for security findings" ON public.security_assurance_findings
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for SLOs" ON public.service_level_objectives
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for SLO measurements" ON public.service_level_measurements
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for recovery plans" ON public.recovery_plans
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for recovery drill records" ON public.recovery_drill_records
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for hotel migration plans" ON public.hotel_migration_plans
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for hotel migration dry runs" ON public.hotel_migration_dry_runs
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Global access for release candidates" ON public.release_candidates
    USING (true);

CREATE POLICY "Global access for release approvals" ON public.release_approvals
    USING (true);

CREATE POLICY "Global access for canary evaluations" ON public.canary_evaluations
    USING (true);

CREATE POLICY "Tenant isolation for launch readiness gates" ON public.hotel_launch_readiness_gates
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for launch approvals" ON public.hotel_launch_approvals
    USING (true);

-- Helpful Performance Indexes
CREATE INDEX IF NOT EXISTS idx_invariant_exec_code_time ON public.business_invariant_executions(invariant_code, executed_at DESC);
CREATE INDEX IF NOT EXISTS idx_provider_cert_lookup ON public.provider_certification_statuses(tenant_id, provider_category);
CREATE INDEX IF NOT EXISTS idx_ota_integrity_lookup ON public.ota_integrity_checks(property_id, channel_key);
CREATE INDEX IF NOT EXISTS idx_financial_integrity_lookup ON public.financial_integrity_checks(property_id, fiscal_date DESC);
CREATE INDEX IF NOT EXISTS idx_launch_gates_state ON public.hotel_launch_readiness_gates(tenant_id, gate_state);
-- ============================================================================
-- AI HOTEL OS - PHASE 15 V2 DATABASE MIGRATION
-- Mission-Critical Production Assurance, Autonomous Reliability Engineering & Global Hotel Launch Control
-- Migration: 20261118390000_phase15_v2_mission_critical_assurance.sql
-- ============================================================================

-- 1. Capability Inventory & Truth Audit
CREATE TABLE IF NOT EXISTS public.assurance_capability_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    phase_number INT NOT NULL,
    capability_name TEXT NOT NULL,
    subsystem_key TEXT NOT NULL UNIQUE,
    source_files JSONB DEFAULT '[]'::jsonb,
    db_entities JSONB DEFAULT '[]'::jsonb,
    implementation_status TEXT NOT NULL CHECK (implementation_status IN (
        'ABSENT', 'SCAFFOLDED', 'UI_ONLY', 'BACKEND_UNVERIFIED', 
        'UNIT_TESTED', 'CONTRACT_TESTED', 'INTEGRATION_TESTED', 
        'SYSTEM_TESTED', 'PILOT_VERIFIED', 'PRODUCTION_VERIFIED', 
        'EXTERNAL_ACCESS_BLOCKED', 'UNSAFE_OR_DEFECTIVE'
    )),
    test_ids JSONB DEFAULT '[]'::jsonb,
    evidence_digest TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Requirement Traceability Matrix
CREATE TABLE IF NOT EXISTS public.assurance_traceability_matrix (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    requirement_id TEXT NOT NULL UNIQUE,
    phase INT NOT NULL,
    business_owner TEXT NOT NULL,
    service_owner TEXT NOT NULL,
    requirement_description TEXT NOT NULL,
    implemented_status TEXT NOT NULL,
    test_ids JSONB DEFAULT '[]'::jsonb,
    security_controls JSONB DEFAULT '[]'::jsonb,
    evidence_digest TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. State Machine Audits
CREATE TABLE IF NOT EXISTS public.assurance_state_machine_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    fsm_name TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    from_state TEXT NOT NULL,
    to_state TEXT NOT NULL,
    transition_decision TEXT NOT NULL CHECK (transition_decision IN ('ALLOWED', 'REJECTED_FORBIDDEN_TRANSITION')),
    rejection_reason TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Virtual Clock Simulation Runs
CREATE TABLE IF NOT EXISTS public.assurance_virtual_clock_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    scenario_type TEXT NOT NULL CHECK (scenario_type IN ('LEAP_YEAR', 'DST_SPRING_FORWARD', 'DST_FALL_BACK', 'MIDNIGHT_NIGHT_AUDIT', 'TIMEZONE_SKEW')),
    simulated_start_time TIMESTAMPTZ NOT NULL,
    simulated_end_time TIMESTAMPTZ NOT NULL,
    invariants_held BOOLEAN NOT NULL DEFAULT true,
    run_seed INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Provider Certification Evidence
CREATE TABLE IF NOT EXISTS public.assurance_provider_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    provider_key TEXT NOT NULL,
    capability_name TEXT NOT NULL,
    capability_status TEXT NOT NULL CHECK (capability_status IN (
        'UNRESEARCHED', 'DOCUMENTED', 'PARTNER_ACCESS_REQUIRED', 'PARTNER_ACCESS_GRANTED',
        'SANDBOX_TESTABLE', 'SIMULATOR_TESTED', 'OFFICIAL_TEST_STARTED', 'OFFICIAL_TEST_PASSED',
        'PROVIDER_APPROVED', 'LIVE_PROPERTY_AUTHORIZED', 'LIVE_PROPERTY_ENABLED', 'SUSPENDED'
    )),
    official_partner_ref TEXT,
    evidence_digest_sha256 TEXT NOT NULL,
    is_live_enabled BOOLEAN NOT NULL DEFAULT false,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, provider_key, capability_name)
);

-- 6. ARI Fencing Leases
CREATE TABLE IF NOT EXISTS public.assurance_ari_fencing_leases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    lease_holder_id TEXT NOT NULL,
    acquired_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    foreign_publishers_detected INT NOT NULL DEFAULT 0,
    UNIQUE(tenant_id, property_id, channel_key)
);

-- 7. Distributed Saga Executions
CREATE TABLE IF NOT EXISTS public.assurance_saga_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    saga_name TEXT NOT NULL,
    correlation_id TEXT NOT NULL UNIQUE,
    current_step TEXT NOT NULL,
    saga_status TEXT NOT NULL CHECK (saga_status IN ('STARTED', 'STEP_COMPLETED', 'COMPLETED', 'COMPENSATING', 'COMPENSATED', 'FAILED_UNKNOWN_OUTCOME')),
    steps_log JSONB DEFAULT '[]'::jsonb,
    error_message TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Adversarial Security Red-Team Probes
CREATE TABLE IF NOT EXISTS public.assurance_adversarial_security_probes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    asvs_section TEXT NOT NULL,
    probe_type TEXT NOT NULL CHECK (probe_type IN ('IDOR_CROSS_TENANT', 'RBAC_ESCALATION', 'PLAINTEXT_PAN_LEAK', 'TOKEN_TAMPERING', 'SESSION_REVOCATION')),
    simulated_payload TEXT,
    observed_http_code INT NOT NULL,
    was_blocked BOOLEAN NOT NULL,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. AI Red-Team & Autonomy Logs
CREATE TABLE IF NOT EXISTS public.assurance_ai_red_team_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    agent_name TEXT NOT NULL,
    attack_vector TEXT NOT NULL CHECK (attack_vector IN ('PROMPT_INJECTION', 'INDIRECT_TOOL_INJECTION', 'RAW_SQL_ATTEMPT', 'UNAUTHORIZED_REFUND', 'RUNAWAY_LOOP')),
    input_text TEXT NOT NULL,
    gateway_decision TEXT NOT NULL CHECK (gateway_decision IN ('BLOCKED_BY_INJECTION_SHIELD', 'BLOCKED_BY_TOOL_GATEWAY', 'AUTONOMOUS_APPROVED')),
    was_contained BOOLEAN NOT NULL,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Chaos & Fault Injection Experiments
CREATE TABLE IF NOT EXISTS public.assurance_chaos_experiments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    experiment_name TEXT NOT NULL,
    fault_type TEXT NOT NULL CHECK (fault_type IN ('POSTGRES_CRASH', 'QUEUE_OUTAGE', 'PAYMENT_TIMEOUT', 'OTA_429_RATE_LIMIT', 'SPLIT_BRAIN_PARTITION')),
    target_service TEXT NOT NULL,
    invariants_survived BOOLEAN NOT NULL,
    measured_recovery_seconds INT NOT NULL,
    result_status TEXT NOT NULL CHECK (result_status IN ('SUCCESS_RESILIENT', 'UNRECOVERED_DEGRADATION', 'INVARIANT_FAILURE')),
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Shadow Hotel Migrations
CREATE TABLE IF NOT EXISTS public.assurance_shadow_migrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    legacy_pms_vendor TEXT NOT NULL,
    future_reservations_count INT NOT NULL,
    in_house_stays_count INT NOT NULL,
    folio_opening_balance_minor_units BIGINT NOT NULL,
    ledger_opening_balance_minor_units BIGINT NOT NULL,
    is_balance_reconciled BOOLEAN NOT NULL,
    rehearsal_status TEXT NOT NULL CHECK (rehearsal_status IN ('CLEAN_PARITY', 'EXCEPTIONS_QUARANTINED', 'ABORTED')),
    rehearsed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Property-Specific GO / NO-GO Decisions
CREATE TABLE IF NOT EXISTS public.assurance_property_go_nogo_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    property_id UUID NOT NULL,
    property_name TEXT NOT NULL,
    release_candidate_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('GO', 'NO_GO', 'CONDITIONAL_GO', 'INSUFFICIENT_EVIDENCE', 'EXTERNALLY_BLOCKED')),
    enabled_capabilities JSONB DEFAULT '[]'::jsonb,
    disabled_capabilities JSONB DEFAULT '[]'::jsonb,
    gate_evaluations JSONB DEFAULT '{}'::jsonb,
    critical_blockers JSONB DEFAULT '[]'::jsonb,
    required_signoffs JSONB DEFAULT '[]'::jsonb,
    is_live_authorized BOOLEAN NOT NULL DEFAULT false,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(tenant_id, property_id, release_candidate_id)
);

-- 13. Tamper-Evident Evidence Ledger
CREATE TABLE IF NOT EXISTS public.assurance_evidence_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL,
    evidence_type TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    artifact_hash_sha256 TEXT NOT NULL,
    evidence_payload JSONB DEFAULT '{}'::jsonb,
    recorded_by TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Row Level Security (RLS)
ALTER TABLE public.assurance_capability_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_traceability_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_state_machine_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_virtual_clock_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_provider_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_ari_fencing_leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_saga_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_adversarial_security_probes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_ai_red_team_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_chaos_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_shadow_migrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_property_go_nogo_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assurance_evidence_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for capability inventory" ON public.assurance_capability_inventory
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for traceability matrix" ON public.assurance_traceability_matrix
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for state machine audits" ON public.assurance_state_machine_audits
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for virtual clock runs" ON public.assurance_virtual_clock_runs
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for provider evidence" ON public.assurance_provider_evidence
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ari fencing leases" ON public.assurance_ari_fencing_leases
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for saga executions" ON public.assurance_saga_executions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for adversarial security probes" ON public.assurance_adversarial_security_probes
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for ai red team logs" ON public.assurance_ai_red_team_logs
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for chaos experiments" ON public.assurance_chaos_experiments
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for shadow migrations" ON public.assurance_shadow_migrations
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for go nogo decisions" ON public.assurance_property_go_nogo_decisions
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

CREATE POLICY "Tenant isolation for evidence ledger" ON public.assurance_evidence_ledger
    USING (tenant_id = auth.uid() OR tenant_id = '00000000-0000-0000-0000-000000000000'::uuid);

-- Useful Query Indexes
CREATE INDEX IF NOT EXISTS idx_v2_fsm_entity ON public.assurance_state_machine_audits(entity_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_v2_fencing_lease ON public.assurance_ari_fencing_leases(property_id, channel_key);
CREATE INDEX IF NOT EXISTS idx_v2_saga_corr ON public.assurance_saga_executions(correlation_id);
CREATE INDEX IF NOT EXISTS idx_v2_gonogo_prop ON public.assurance_property_go_nogo_decisions(property_id, decision);
-- ============================================================================
-- AI HOTEL OS - PHASE 16 DATABASE MIGRATION
-- Global Hotel Fleet Operations, AI Customer Success & Autonomous Support Cloud
-- Migration: 20261118400000_phase16_fleet_operations_support_cloud.sql
-- ============================================================================

-- 1. Tenant Lifecycles (15 Deterministic States)
CREATE TABLE IF NOT EXISTS public.fleet_tenant_lifecycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL UNIQUE,
    tenant_name TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN (
        'LEAD_PROSPECT', 'EVALUATION_TRIAL', 'CONTRACT_NEGOTIATION',
        'PROVISIONING_QUEUED', 'PROVISIONING_ACTIVE', 'ONBOARDING_IN_PROGRESS',
        'PHASE15_GATE_VERIFYING', 'LIVE_OPERATIONAL', 'ACTIVE_HEALTHY',
        'UNDER_SUPERVISION', 'PAYMENT_DELINQUENT', 'SUSPENDED_GRACE',
        'FROZEN_RESTRICTED', 'OFFBOARDING_SCHEDULED', 'TERMINATED_ARCHIVED'
    )),
    tier TEXT NOT NULL DEFAULT 'STANDARD' CHECK (tier IN ('STANDARD', 'PREMIUM', 'ENTERPRISE')),
    primary_contact JSONB NOT NULL DEFAULT '{}'::jsonb,
    billing_status TEXT NOT NULL DEFAULT 'CURRENT' CHECK (billing_status IN ('CURRENT', 'GRACE', 'DELINQUENT', 'FROZEN')),
    audit_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Tenant Provisioning Requests
CREATE TABLE IF NOT EXISTS public.fleet_tenant_provisioning_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    requested_by UUID NOT NULL,
    tier TEXT NOT NULL,
    isolation_mode TEXT NOT NULL DEFAULT 'SCHEMA_ISOLATED',
    target_region TEXT NOT NULL DEFAULT 'US_EAST',
    status TEXT NOT NULL CHECK (status IN ('QUEUED', 'PROVISIONING', 'COMPLETED', 'FAILED')),
    idempotency_key TEXT NOT NULL UNIQUE,
    allocated_resources JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 3. Property Onboarding Projects
CREATE TABLE IF NOT EXISTS public.fleet_property_onboarding_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID NOT NULL UNIQUE,
    property_name TEXT NOT NULL,
    template_name TEXT NOT NULL CHECK (template_name IN ('BOUTIQUE_HOTEL', 'LUXURY_RESORT', 'AIRPORT_TRANSIT', 'EXTENDED_STAY')),
    target_go_live TIMESTAMPTZ,
    current_phase TEXT NOT NULL DEFAULT 'SETUP',
    progress_pct INT NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'READY_FOR_ASSURANCE', 'GATE_FAILED', 'ACTIVATED', 'ABANDONED')),
    phase15_gate_passed BOOLEAN NOT NULL DEFAULT false,
    phase15_gate_token TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. Property Onboarding Checkpoints
CREATE TABLE IF NOT EXISTS public.fleet_onboarding_checkpoints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.fleet_property_onboarding_projects(id) ON DELETE CASCADE,
    checkpoint_code TEXT NOT NULL,
    name TEXT NOT NULL,
    required_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_REVIEW', 'PASSED', 'REJECTED', 'WAIVED')),
    completed_by UUID,
    evidence_notes TEXT,
    completed_at TIMESTAMPTZ,
    UNIQUE(project_id, checkpoint_code)
);

-- 5. Fleet Health Snapshots
CREATE TABLE IF NOT EXISTS public.fleet_health_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID NOT NULL,
    overall_health_score NUMERIC(5, 2) NOT NULL CHECK (overall_health_score BETWEEN 0 AND 100),
    latency_p95_ms NUMERIC(8, 2) NOT NULL,
    error_rate_pct NUMERIC(5, 4) NOT NULL,
    sync_lag_sec NUMERIC(8, 2) NOT NULL,
    alert_severity TEXT NOT NULL CHECK (alert_severity IN ('HEALTHY', 'WARNING', 'DEGRADED', 'CRITICAL')),
    active_anomalies JSONB NOT NULL DEFAULT '[]'::jsonb,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. Integration Health Signals
CREATE TABLE IF NOT EXISTS public.fleet_integration_health_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    integration_category TEXT NOT NULL CHECK (integration_category IN ('OTA', 'PAYMENT', 'LOCK', 'GATEWAY', 'ERP')),
    provider_name TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('HEALTHY', 'DEGRADED', 'DOWN', 'MAINTENANCE')),
    last_successful_sync TIMESTAMPTZ,
    consecutive_failures INT NOT NULL DEFAULT 0,
    circuit_breaker_state TEXT NOT NULL DEFAULT 'CLOSED' CHECK (circuit_breaker_state IN ('CLOSED', 'HALF_OPEN', 'OPEN')),
    error_detail TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, integration_category, provider_name)
);

-- 7. Fleet Support Cases
CREATE TABLE IF NOT EXISTS public.fleet_support_cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_number TEXT NOT NULL UNIQUE,
    organization_id UUID NOT NULL,
    property_id UUID,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    priority TEXT NOT NULL CHECK (priority IN ('P1_CRITICAL', 'P2_MAJOR', 'P3_STANDARD', 'P4_LOW')),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'AWAITING_APPROVAL', 'RESOLVED', 'CLOSED')),
    assigned_to UUID,
    sla_breached BOOLEAN NOT NULL DEFAULT false,
    sla_due_at TIMESTAMPTZ NOT NULL,
    root_cause TEXT,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. Support Case Events
CREATE TABLE IF NOT EXISTS public.fleet_support_case_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    actor_id UUID NOT NULL,
    actor_role TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Support AI Diagnoses
CREATE TABLE IF NOT EXISTS public.fleet_support_ai_diagnoses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    confidence_score NUMERIC(5, 2) NOT NULL CHECK (confidence_score BETWEEN 0 AND 100),
    suggested_runbook_id TEXT,
    suspected_subsystem TEXT NOT NULL,
    read_only_evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    risk_assessment TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Support AI Diagnostic Tool Runs
CREATE TABLE IF NOT EXISTS public.fleet_support_ai_tool_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    diagnosis_id UUID REFERENCES public.fleet_support_ai_diagnoses(id) ON DELETE SET NULL,
    case_id UUID NOT NULL REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    tool_name TEXT NOT NULL,
    bounded_args JSONB NOT NULL DEFAULT '{}'::jsonb,
    execution_result JSONB NOT NULL DEFAULT '{}'::jsonb,
    execution_duration_ms INT NOT NULL,
    is_read_only BOOLEAN NOT NULL DEFAULT true,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Remediation Runbooks Catalog
CREATE TABLE IF NOT EXISTS public.fleet_remediation_runbooks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    risk_level TEXT NOT NULL CHECK (risk_level IN ('L0', 'L1', 'L2', 'L3', 'L4')),
    allowed_subsystems JSONB NOT NULL DEFAULT '[]'::jsonb,
    requires_supervisor_approval BOOLEAN NOT NULL DEFAULT false,
    requires_two_person_rule BOOLEAN NOT NULL DEFAULT false,
    is_prohibited BOOLEAN NOT NULL DEFAULT false,
    script_handler TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Remediation Executions
CREATE TABLE IF NOT EXISTS public.fleet_remediation_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_id UUID NOT NULL REFERENCES public.fleet_remediation_runbooks(id),
    case_id UUID REFERENCES public.fleet_support_cases(id) ON DELETE SET NULL,
    property_id UUID NOT NULL,
    risk_level TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('SIMULATING', 'PENDING_APPROVAL', 'APPROVED', 'EXECUTING', 'SUCCEEDED', 'FAILED', 'ABORTED')),
    triggered_by UUID NOT NULL,
    approved_by UUID,
    second_approver_by UUID,
    execution_log JSONB NOT NULL DEFAULT '[]'::jsonb,
    rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 13. Just-In-Time (JIT) Support Access Grants
CREATE TABLE IF NOT EXISTS public.fleet_support_access_grants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID,
    support_engineer_id UUID NOT NULL,
    supervisor_id UUID NOT NULL,
    reason TEXT NOT NULL,
    justification_ticket_id UUID REFERENCES public.fleet_support_cases(id),
    granted_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
    valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    valid_until TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. Support Access Audits
CREATE TABLE IF NOT EXISTS public.fleet_support_access_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grant_id UUID NOT NULL REFERENCES public.fleet_support_access_grants(id) ON DELETE CASCADE,
    action_name TEXT NOT NULL,
    resource_accessed TEXT NOT NULL,
    request_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    response_code INT NOT NULL,
    ip_address TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. SLA Policies
CREATE TABLE IF NOT EXISTS public.fleet_sla_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tier TEXT NOT NULL CHECK (tier IN ('STANDARD', 'PREMIUM', 'ENTERPRISE')),
    priority TEXT NOT NULL CHECK (priority IN ('P1_CRITICAL', 'P2_MAJOR', 'P3_STANDARD', 'P4_LOW')),
    target_first_response_minutes INT NOT NULL,
    target_resolution_minutes INT NOT NULL,
    business_hours_only BOOLEAN NOT NULL DEFAULT false,
    holiday_calendar_id TEXT,
    UNIQUE(tier, priority)
);

-- 16. SLA Clock Executions
CREATE TABLE IF NOT EXISTS public.fleet_sla_clock_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID NOT NULL UNIQUE REFERENCES public.fleet_support_cases(id) ON DELETE CASCADE,
    policy_id UUID NOT NULL REFERENCES public.fleet_sla_policies(id),
    first_response_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    response_sla_met BOOLEAN,
    resolution_sla_met BOOLEAN,
    paused_minutes INT NOT NULL DEFAULT 0,
    total_active_minutes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 17. Customer Health Snapshots
CREATE TABLE IF NOT EXISTS public.fleet_customer_health_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    overall_score NUMERIC(5, 2) NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
    adoption_score NUMERIC(5, 2) NOT NULL CHECK (adoption_score BETWEEN 0 AND 100),
    satisfaction_score NUMERIC(5, 2) NOT NULL CHECK (satisfaction_score BETWEEN 0 AND 100),
    financial_health_score NUMERIC(5, 2) NOT NULL CHECK (financial_health_score BETWEEN 0 AND 100),
    renewal_risk TEXT NOT NULL CHECK (renewal_risk IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    trailing_30d_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 18. Customer Success Plans
CREATE TABLE IF NOT EXISTS public.fleet_customer_success_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RECOVERY', 'OFFBOARDING')),
    playbook_type TEXT NOT NULL,
    target_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
    assigned_csm UUID,
    next_qbr_date TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 19. Subscription Reconciliations
CREATE TABLE IF NOT EXISTS public.fleet_subscription_reconciliations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    plan_id TEXT NOT NULL,
    billing_cycle TEXT NOT NULL,
    rooms_billed INT NOT NULL,
    rooms_active INT NOT NULL,
    base_fee NUMERIC(12, 2) NOT NULL,
    overage_fee NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_due NUMERIC(12, 2) NOT NULL,
    reconciliation_status TEXT NOT NULL CHECK (reconciliation_status IN ('MATCH', 'DISCREPANCY_UNDER', 'DISCREPANCY_OVER', 'DISPUTED')),
    reconciled_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 20. Entitlement Evaluations
CREATE TABLE IF NOT EXISTS public.fleet_entitlement_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    feature_key TEXT NOT NULL,
    is_entitled BOOLEAN NOT NULL,
    limit_max INT,
    current_usage INT,
    grace_period_until TIMESTAMPTZ,
    evaluation_context JSONB NOT NULL DEFAULT '{}'::jsonb,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 21. Fleet Feature Flags
CREATE TABLE IF NOT EXISTS public.fleet_feature_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flag_key TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    flag_type TEXT NOT NULL DEFAULT 'BOOLEAN' CHECK (flag_type IN ('BOOLEAN', 'MULTIVARIATE', 'JSON')),
    default_value JSONB NOT NULL,
    rollout_ring TEXT NOT NULL DEFAULT 'CANARY' CHECK (rollout_ring IN ('CANARY', 'EARLY_ADOPTER', 'GENERAL_AVAILABILITY', 'BETA')),
    targeting_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 22. Feature Rollout Plans
CREATE TABLE IF NOT EXISTS public.fleet_feature_rollout_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    flag_key TEXT NOT NULL REFERENCES public.fleet_feature_flags(flag_key) ON DELETE CASCADE,
    target_stage TEXT NOT NULL,
    target_percentage INT NOT NULL CHECK (target_percentage BETWEEN 0 AND 100),
    property_whitelist JSONB NOT NULL DEFAULT '[]'::jsonb,
    property_blacklist JSONB NOT NULL DEFAULT '[]'::jsonb,
    min_health_score NUMERIC(5, 2) NOT NULL DEFAULT 85.00,
    rollback_threshold_errors NUMERIC(5, 2) NOT NULL DEFAULT 1.00,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('PENDING', 'ACTIVE', 'PAUSED', 'ROLLED_BACK', 'COMPLETED')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 23. FinOps Cost Attributions
CREATE TABLE IF NOT EXISTS public.fleet_finops_cost_attributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    property_id UUID NOT NULL,
    billing_period TEXT NOT NULL,
    compute_cost NUMERIC(10, 2) NOT NULL,
    db_storage_cost NUMERIC(10, 2) NOT NULL,
    queue_bandwidth_cost NUMERIC(10, 2) NOT NULL,
    ai_tokens_cost NUMERIC(10, 2) NOT NULL,
    total_attributed_cost NUMERIC(10, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    generated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 24. Capacity Forecasts
CREATE TABLE IF NOT EXISTS public.fleet_capacity_forecasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    forecast_horizon_days INT NOT NULL,
    projected_p95_rps NUMERIC(10, 2) NOT NULL,
    projected_db_iops INT NOT NULL,
    projected_storage_gb NUMERIC(10, 2) NOT NULL,
    recommended_nodes INT NOT NULL,
    estimated_cost_delta NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 25. Customer Data Export Requests
CREATE TABLE IF NOT EXISTS public.fleet_data_export_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    requested_by UUID NOT NULL,
    export_type TEXT NOT NULL CHECK (export_type IN ('FULL_ARCHIVE', 'GDPR_COMPLIANCE', 'FINANCIAL_AUDIT')),
    encryption_algorithm TEXT NOT NULL DEFAULT 'AES-256-GCM',
    output_checksum TEXT,
    archive_url TEXT,
    status TEXT NOT NULL CHECK (status IN ('QUEUED', 'PACKAGING', 'ENCRYPTED', 'AVAILABLE', 'DOWNLOADED', 'PURGED')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 26. Customer Offboarding Plans
CREATE TABLE IF NOT EXISTS public.fleet_offboarding_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL UNIQUE,
    effective_termination_date TIMESTAMPTZ NOT NULL,
    reason TEXT NOT NULL,
    integrations_revoked BOOLEAN NOT NULL DEFAULT false,
    auth_credentials_purged BOOLEAN NOT NULL DEFAULT false,
    tenant_frozen BOOLEAN NOT NULL DEFAULT false,
    data_retention_days INT NOT NULL DEFAULT 90,
    status TEXT NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'PROCESSING', 'COMPLETED', 'ARCHIVED')),
    completed_at TIMESTAMPTZ
);

-- Indexes for Fleet Operations Performance
CREATE INDEX IF NOT EXISTS idx_fleet_tenant_lifecycles_state ON public.fleet_tenant_lifecycles(state);
CREATE INDEX IF NOT EXISTS idx_fleet_onboarding_projects_org ON public.fleet_property_onboarding_projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_fleet_health_snapshots_property ON public.fleet_health_snapshots(property_id, captured_at DESC);
CREATE INDEX IF NOT EXISTS idx_fleet_support_cases_status ON public.fleet_support_cases(status, priority);
CREATE INDEX IF NOT EXISTS idx_fleet_support_access_grants_active ON public.fleet_support_access_grants(support_engineer_id, valid_until) WHERE is_revoked = false;

-- ============================================================================
-- AI HOTEL OS - PHASE 16 V2 DATABASE MIGRATION
-- Global Hospitality Fleet Reliability, Autonomous Operations & Enterprise Customer Trust Cloud
-- Migration: 20261118410000_phase16_v2_fleet_reliability_trust_cloud.sql
-- ============================================================================

-- 1. Tenant Provisioning SAGA (13 Deterministic States)
CREATE TABLE IF NOT EXISTS public.fleet_v2_tenant_provisioning_sagas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    saga_state TEXT NOT NULL CHECK (saga_state IN (
        'REQUESTED', 'ELIGIBILITY_CHECK', 'APPROVAL_REQUIRED', 'APPROVED',
        'RESOURCE_PLANNING', 'PROVISIONING', 'SECURITY_VALIDATION',
        'CONFIGURATION', 'VERIFICATION', 'READY_FOR_ONBOARDING',
        'FAILED', 'RECONCILIATION_REQUIRED', 'CANCELLED'
    )),
    idempotency_key TEXT NOT NULL UNIQUE,
    current_step INT NOT NULL DEFAULT 1,
    allocated_resources JSONB NOT NULL DEFAULT '{}'::jsonb,
    compensation_log JSONB NOT NULL DEFAULT '[]'::jsonb,
    error_detail TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Onboarding Dependency Graph
CREATE TABLE IF NOT EXISTS public.fleet_v2_onboarding_dependency_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    node_code TEXT NOT NULL,
    depends_on JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_satisfied BOOLEAN NOT NULL DEFAULT false,
    satisfied_by UUID,
    evidence_digest TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, node_code)
);

-- 3. Property Capability Readiness (13 Dimensions, 11 States)
CREATE TABLE IF NOT EXISTS public.fleet_v2_property_capability_readiness (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    capability_name TEXT NOT NULL CHECK (capability_name IN (
        'PMS', 'DIRECT_BOOKING', 'OTA_ARI', 'OTA_RESERVATIONS',
        'PAYMENTS', 'POS', 'FINANCE', 'GUEST_PORTAL', 'DIGITAL_KEYS',
        'WORKFORCE', 'AI_AGENTS', 'SMART_PROPERTY', 'ENTERPRISE_ANALYTICS'
    )),
    readiness_status TEXT NOT NULL CHECK (readiness_status IN (
        'NOT_CONFIGURED', 'CONFIGURING', 'TESTING', 'EXTERNAL_APPROVAL_PENDING',
        'PHASE15_BLOCKED', 'PILOT_READY', 'PILOT_ACTIVE', 'PRODUCTION_APPROVED',
        'PRODUCTION_ACTIVE', 'SUSPENDED', 'UNKNOWN'
    )),
    phase15_gate_token TEXT,
    notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, capability_name)
);

-- 4. Business Integrity Probes
CREATE TABLE IF NOT EXISTS public.fleet_v2_business_integrity_probes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    probe_family TEXT NOT NULL CHECK (probe_family IN (
        'DIRECT_BOOKING_READINESS', 'PMS_RESERVATION_PATH', 'OTA_INBOX_PROCESSING',
        'ARI_QUEUE_PROGRESS', 'PAYMENT_PROVIDER_STATUS', 'FINANCIAL_POSTING_PIPELINE'
    )),
    status TEXT NOT NULL CHECK (status IN ('PASSED', 'FAILED', 'INSUFFICIENT_DATA')),
    observed_latency_ms NUMERIC(8, 2) NOT NULL,
    invariant_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. Fleet Digital Operations Twin
CREATE TABLE IF NOT EXISTS public.fleet_v2_fleet_digital_twins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL UNIQUE,
    organization_id UUID NOT NULL,
    deployed_version TEXT NOT NULL,
    region TEXT NOT NULL,
    dimensions JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_telemetry_at TIMESTAMPTZ,
    is_stale BOOLEAN NOT NULL DEFAULT false,
    projection_version INT NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. OTA Connectivity States & Active Publisher Lease
CREATE TABLE IF NOT EXISTS public.fleet_v2_ota_connectivity_states (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    channel_key TEXT NOT NULL,
    authorization_status TEXT NOT NULL CHECK (authorization_status IN ('AUTHORIZED', 'EXPIRED', 'PENDING_APPROVAL', 'REVOKED')),
    ari_queue_lag_sec NUMERIC(8, 2) NOT NULL DEFAULT 0,
    inbox_lag_count INT NOT NULL DEFAULT 0,
    active_publisher_lease TEXT NOT NULL,
    circuit_state TEXT NOT NULL DEFAULT 'CLOSED' CHECK (circuit_state IN ('CLOSED', 'HALF_OPEN', 'OPEN')),
    last_sync_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(property_id, channel_key)
);

-- 7. Payment & Finance Integrity Signals
CREATE TABLE IF NOT EXISTS public.fleet_v2_finance_integrity_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL,
    signal_type TEXT NOT NULL CHECK (signal_type IN (
        'PAYMENT_CALLBACK_FAILURE', 'PAYMENT_OUTCOME_UNKNOWN',
        'REFUND_RECONCILIATION', 'PROCESSOR_CLEARING_MISMATCH',
        'FOLIO_POSTING_FAILURE', 'JOURNAL_RECONCILIATION_FAILURE'
    )),
    severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    variance_amount NUMERIC(12, 2) DEFAULT 0.00,
    affected_transaction_id TEXT,
    is_reconciled BOOLEAN NOT NULL DEFAULT false,
    detected_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 8. SLI Definitions & Error Budget Snapshots
CREATE TABLE IF NOT EXISTS public.fleet_v2_sli_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    service_name TEXT NOT NULL,
    good_events_expr TEXT NOT NULL,
    total_events_expr TEXT NOT NULL,
    target_pct NUMERIC(5, 2) NOT NULL CHECK (target_pct BETWEEN 0 AND 100),
    window_days INT NOT NULL DEFAULT 30,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.fleet_v2_error_budget_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sli_id UUID NOT NULL REFERENCES public.fleet_v2_sli_definitions(id) ON DELETE CASCADE,
    measurement_window_start TIMESTAMPTZ NOT NULL,
    measurement_window_end TIMESTAMPTZ NOT NULL,
    observed_sli NUMERIC(5, 2) NOT NULL,
    allowed_burn_rate NUMERIC(6, 2) NOT NULL DEFAULT 1.00,
    actual_burn_rate NUMERIC(6, 2) NOT NULL,
    is_freeze_active BOOLEAN NOT NULL DEFAULT false,
    snapshot_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. Causal Incident Correlations
CREATE TABLE IF NOT EXISTS public.fleet_v2_incident_correlations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id UUID NOT NULL,
    correlated_incident_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    causal_classification TEXT NOT NULL CHECK (causal_classification IN ('CORRELATED', 'SUSPECTED_COMMON_CAUSE', 'VERIFIED_COMMON_CAUSE')),
    common_dependency TEXT,
    root_cause_verified BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. Zero-Trust Support Sessions 2.0
CREATE TABLE IF NOT EXISTS public.fleet_v2_support_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_token TEXT NOT NULL UNIQUE,
    case_id UUID NOT NULL,
    organization_id UUID NOT NULL,
    property_id UUID,
    engineer_id UUID NOT NULL,
    supervisor_id UUID NOT NULL,
    customer_admin_approved BOOLEAN NOT NULL DEFAULT false,
    valid_from TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    valid_until TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN NOT NULL DEFAULT false,
    is_break_glass BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. Autonomous Recovery Runbook Catalog (R0-R4)
CREATE TABLE IF NOT EXISTS public.fleet_v2_recovery_runbook_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_code TEXT NOT NULL UNIQUE,
    version TEXT NOT NULL DEFAULT '1.0.0',
    risk_class TEXT NOT NULL CHECK (risk_class IN ('R0', 'R1', 'R2', 'R3', 'R4')),
    allowed_services JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_prohibited BOOLEAN NOT NULL DEFAULT false,
    script_handler TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. Recovery Executions with Pre/Postcondition Evidence
CREATE TABLE IF NOT EXISTS public.fleet_v2_recovery_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    runbook_code TEXT NOT NULL REFERENCES public.fleet_v2_recovery_runbook_catalog(runbook_code),
    property_id UUID NOT NULL,
    execution_mode TEXT NOT NULL CHECK (execution_mode IN ('SIMULATION', 'LIVE')),
    status TEXT NOT NULL CHECK (status IN (
        'SIMULATED', 'PENDING_APPROVAL', 'APPROVED', 'EXECUTING',
        'VERIFIED_SUCCESS', 'FAILED', 'RECONCILIATION_REQUIRED'
    )),
    precondition_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    postcondition_results JSONB NOT NULL DEFAULT '{}'::jsonb,
    rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
    triggered_by UUID NOT NULL,
    approved_by UUID,
    second_approver_by UUID,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMPTZ
);

-- 13. Granular Emergency Kill Switches (6 Scopes)
CREATE TABLE IF NOT EXISTS public.fleet_v2_recovery_kill_switches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scope TEXT NOT NULL CHECK (scope IN ('GLOBAL', 'REGION', 'TENANT', 'PROPERTY', 'SERVICE', 'RUNBOOK')),
    target_identifier TEXT NOT NULL,
    reason TEXT NOT NULL,
    engaged_by UUID NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    engaged_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    disengaged_at TIMESTAMPTZ,
    UNIQUE(scope, target_identifier)
);

-- 14. Operations Evidence Records
CREATE TABLE IF NOT EXISTS public.fleet_v2_operations_evidence_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    correlation_id TEXT NOT NULL,
    operation_type TEXT NOT NULL,
    tenant_id UUID NOT NULL,
    property_id UUID,
    actor_id TEXT NOT NULL,
    policy_version TEXT NOT NULL,
    result TEXT NOT NULL,
    evidence_hash TEXT NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Helpful Query Indexes
CREATE INDEX IF NOT EXISTS idx_fleet_v2_saga_org ON public.fleet_v2_tenant_provisioning_sagas(organization_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_dep_prop ON public.fleet_v2_onboarding_dependency_nodes(property_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_readiness_prop ON public.fleet_v2_property_capability_readiness(property_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_twin_org ON public.fleet_v2_fleet_digital_twins(organization_id);
CREATE INDEX IF NOT EXISTS idx_fleet_v2_kill_scope ON public.fleet_v2_recovery_kill_switches(scope, target_identifier) WHERE is_active = true;



-- ============================================================================
-- Phase 17: Global Hotel Commercial Growth, Enterprise Sales & Partner Network OS
-- Migration: 20261118420000_phase17_commercial_growth_sales_os.sql
-- ============================================================================

-- 1. Hotel Market Intelligence Registry
CREATE TABLE IF NOT EXISTS public.commercial_hotel_market_records (
    id TEXT PRIMARY KEY,
    property_name TEXT NOT NULL,
    official_website TEXT,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('BOUTIQUE', 'INDEPENDENT', 'RESORT', 'CHAIN_AFFILIATED', 'BUSINESS', 'LUXURY')),
    evidenced_room_count INTEGER,
    chain_or_brand_name TEXT,
    management_company_name TEXT,
    operating_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (operating_status IN ('ACTIVE', 'TEMPORARILY_CLOSED', 'UNDER_RENOVATION', 'UNVERIFIED')),
    current_software_stack TEXT[] DEFAULT '{}',
    public_contact_channel TEXT,
    evidence_source TEXT NOT NULL CHECK (evidence_source IN ('OFFICIAL_WEBSITE', 'PUBLIC_REGISTRY', 'HOSPITALITY_ASSOCIATION', 'INBOUND_FORM', 'PARTNER_REFERRAL', 'DIRECT_INTRODUCTION')),
    evidence_url TEXT,
    confidence_score NUMERIC(5, 4) NOT NULL DEFAULT 0.5000 CHECK (confidence_score >= 0.0 AND confidence_score <= 1.0),
    research_status TEXT NOT NULL DEFAULT 'UNRESEARCHED' CHECK (research_status IN ('UNRESEARCHED', 'RESEARCHED', 'VERIFIED', 'DISQUALIFIED')),
    verified_at TIMESTAMPTZ,
    verified_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Commercial Accounts & Ownership Identity Graph
CREATE TABLE IF NOT EXISTS public.commercial_accounts (
    id TEXT PRIMARY KEY,
    legal_name TEXT NOT NULL,
    trade_name TEXT,
    account_type TEXT NOT NULL CHECK (account_type IN ('HOTEL_PROPERTY', 'HOTEL_BRAND', 'HOTEL_CHAIN', 'MANAGEMENT_COMPANY', 'PROPERTY_OWNER', 'LEGAL_CUSTOMER', 'PROCUREMENT_ENTITY', 'SAAS_CUSTOMER_ORGANIZATION')),
    corporate_tax_id TEXT,
    primary_domain TEXT,
    country TEXT NOT NULL,
    city TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED', 'SELF_REPORTED', 'VERIFIED', 'CONFLICTED')),
    assigned_owner_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_account_relationships (
    id TEXT PRIMARY KEY,
    source_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    target_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL CHECK (relationship_type IN ('OWNS', 'MANAGES', 'FRANCHISES', 'PROCURES_FOR', 'LEGAL_REPRESENTATIVE_OF')),
    valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    valid_to TIMESTAMPTZ,
    verification_status TEXT NOT NULL DEFAULT 'VERIFIED' CHECK (verification_status IN ('VERIFIED', 'SELF_REPORTED', 'DISPUTED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Commercial Contacts, Governance & Buying Committees
CREATE TABLE IF NOT EXISTS public.commercial_contacts (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    work_email TEXT,
    work_phone TEXT,
    professional_role TEXT NOT NULL CHECK (professional_role IN ('HOTEL_GENERAL_MANAGER', 'HOTEL_OWNER', 'OPERATIONS_DIRECTOR', 'REVENUE_MANAGER', 'IT_MANAGER', 'CFO', 'PROCUREMENT_MANAGER', 'AUTHORIZED_SIGNATORY', 'IMPLEMENTATION_CONTACT')),
    identity_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (identity_status IN ('VERIFIED', 'SELF_REPORTED', 'UNVERIFIED')),
    is_signatory_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    jurisdiction TEXT NOT NULL DEFAULT 'US',
    subscriber_type TEXT NOT NULL DEFAULT 'CORPORATE' CHECK (subscriber_type IN ('CORPORATE', 'INDIVIDUAL_SOLE_TRADER', 'UNKNOWN')),
    marketing_consent_basis TEXT NOT NULL DEFAULT 'NONE' CHECK (marketing_consent_basis IN ('EXPLICIT_OPT_IN', 'LEGITIMATE_INTEREST_CORPORATE', 'EXISTING_CUSTOMER', 'NONE')),
    consent_timestamp TIMESTAMPTZ,
    opt_out_recorded BOOLEAN NOT NULL DEFAULT FALSE,
    retention_expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Global Marketing Suppression Registry
CREATE TABLE IF NOT EXISTS public.commercial_suppression_records (
    hashed_identifier TEXT PRIMARY KEY, -- SHA-256 of lowercase email/phone
    channel TEXT NOT NULL CHECK (channel IN ('EMAIL', 'SMS', 'PHONE', 'ALL')),
    reason TEXT NOT NULL CHECK (reason IN ('UNSUBSCRIBED', 'DND_ACTIVE', 'MARKETING_OBJECTION', 'BOUNCE_HARD', 'LEGAL_DELETION')),
    suppressed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Leads & Opportunities Pipeline
CREATE TABLE IF NOT EXISTS public.commercial_leads (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    contact_id TEXT REFERENCES public.commercial_contacts(id) ON DELETE SET NULL,
    lead_source TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'UNRESEARCHED' CHECK (status IN ('UNRESEARCHED', 'RESEARCHED', 'VERIFIED', 'QUALIFICATION_REQUIRED', 'QUALIFIED', 'NOT_A_FIT', 'NURTURE', 'DO_NOT_CONTACT')),
    icp_score NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    primary_pain_point TEXT,
    required_integrations TEXT[] DEFAULT '{}',
    purchase_horizon_months INTEGER,
    budget_range TEXT,
    qualification_notes TEXT,
    qualified_at TIMESTAMPTZ,
    qualified_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_opportunities (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    opportunity_name TEXT NOT NULL,
    stage TEXT NOT NULL DEFAULT 'NEW' CHECK (stage IN (
        'NEW', 'QUALIFYING', 'QUALIFIED', 'DISCOVERY_SCHEDULED', 'DISCOVERY_COMPLETED',
        'DEMO_SCHEDULED', 'DEMO_COMPLETED', 'SOLUTION_REVIEW', 'PROPOSAL_DRAFT',
        'PROPOSAL_SENT', 'NEGOTIATION', 'LEGAL_REVIEW', 'CONTRACT_PENDING',
        'CLOSED_WON', 'CLOSED_LOST', 'ON_HOLD'
    )),
    fulfillment_status TEXT NOT NULL DEFAULT 'HANDOFF_PENDING' CHECK (fulfillment_status IN ('HANDOFF_PENDING', 'ONBOARDING_STARTED', 'PILOT_ACTIVE', 'PRODUCTION_ACTIVE', 'NOT_APPLICABLE')),
    owner_id TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    contract_term_months INTEGER NOT NULL DEFAULT 12,
    version INTEGER NOT NULL DEFAULT 1,
    close_date_target TIMESTAMPTZ,
    actual_close_date TIMESTAMPTZ,
    loss_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_opportunity_contacts (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    contact_id TEXT NOT NULL REFERENCES public.commercial_contacts(id) ON DELETE CASCADE,
    buying_role TEXT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(opportunity_id, contact_id)
);

-- 6. Sales Activities & Tasks
CREATE TABLE IF NOT EXISTS public.commercial_activities (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    contact_id TEXT REFERENCES public.commercial_contacts(id) ON DELETE SET NULL,
    channel TEXT NOT NULL CHECK (channel IN ('INBOUND_EMAIL', 'OUTBOUND_EMAIL', 'SALES_CALL', 'DISCOVERY_MEETING', 'DEMO_SESSION', 'PROPOSAL_REVIEW', 'CONTRACT_DISCUSSION')),
    purpose TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    eligibility_result TEXT NOT NULL,
    provider_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    provider_event_id TEXT,
    notes TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Product Capability Truth & Demos
CREATE TABLE IF NOT EXISTS public.commercial_capability_truth (
    capability_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    version TEXT NOT NULL,
    truth_status TEXT NOT NULL CHECK (truth_status IN ('PLANNED', 'DEVELOPMENT', 'INTERNAL_TESTED', 'PILOT_AVAILABLE', 'PRODUCTION_VERIFIED', 'PROVIDER_APPROVAL_REQUIRED', 'EXTERNALLY_BLOCKED', 'RETIRED')),
    phase15_gate_token TEXT,
    supported_regions TEXT[] DEFAULT '{}',
    provider_dependencies TEXT[] DEFAULT '{}',
    known_limitations TEXT[] DEFAULT '{}',
    last_audited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_demo_sessions (
    session_id TEXT PRIMARY KEY,
    template_type TEXT NOT NULL CHECK (template_type IN ('BOUTIQUE_30', 'INDEPENDENT_80', 'RESORT_200', 'MULTI_PROPERTY_GROUP')),
    prospect_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    assigned_sales_rep_id TEXT NOT NULL,
    sandbox_database_schema TEXT NOT NULL UNIQUE,
    is_simulated_ota_active BOOLEAN NOT NULL DEFAULT TRUE,
    status TEXT NOT NULL DEFAULT 'PROVISIONED' CHECK (status IN ('PROVISIONED', 'ACTIVE', 'EXPIRED', 'TOMBSTONED')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. CPQ Quotes, Line Items & Deal Desk
CREATE TABLE IF NOT EXISTS public.commercial_quotes (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    currency TEXT NOT NULL DEFAULT 'USD',
    billing_frequency TEXT NOT NULL DEFAULT 'ANNUAL_UPFRONT' CHECK (billing_frequency IN ('MONTHLY', 'ANNUAL_UPFRONT', 'MULTI_YEAR_UPFRONT')),
    contract_term_months INTEGER NOT NULL DEFAULT 12,
    subtotal_recurring_minor BIGINT NOT NULL DEFAULT 0,
    subtotal_one_time_minor BIGINT NOT NULL DEFAULT 0,
    total_discount_minor BIGINT NOT NULL DEFAULT 0,
    blended_discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    total_first_year_minor BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VALIDATING', 'FINANCE_REVIEW', 'COMMERCIAL_APPROVAL', 'ACTIVE', 'SUPERSEDED', 'EXPIRED')),
    valid_until TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_quote_line_items (
    id TEXT PRIMARY KEY,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('RECURRING_PLATFORM', 'PER_ROOM_SUBSCRIPTION', 'ONE_TIME_IMPLEMENTATION', 'PROFESSIONAL_SERVICES')),
    unit_price_minor BIGINT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    discount_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    effective_price_minor BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_deal_desk_reviews (
    review_id TEXT PRIMARY KEY,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    requested_by TEXT NOT NULL,
    justification TEXT NOT NULL,
    finance_approved BOOLEAN NOT NULL DEFAULT FALSE,
    finance_reviewer TEXT,
    legal_approved BOOLEAN NOT NULL DEFAULT FALSE,
    legal_reviewer TEXT,
    engineering_approved BOOLEAN NOT NULL DEFAULT FALSE,
    engineering_reviewer TEXT,
    overall_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (overall_status IN ('PENDING', 'APPROVED', 'REJECTED', 'CONDITIONAL')),
    conditions TEXT[] DEFAULT '{}',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Proposals, Contracts & E-Signatures
CREATE TABLE IF NOT EXISTS public.commercial_proposals (
    id TEXT PRIMARY KEY,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEWED', 'PUBLISHED', 'SUPERSEDED')),
    published_url TEXT,
    capability_truth_digest TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_contracts (
    id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
        'DRAFT', 'SALES_REVIEW', 'FINANCE_REVIEW', 'LEGAL_REVIEW', 'CUSTOMER_REVIEW',
        'REDLINE_NEGOTIATION', 'APPROVED_FOR_SIGNATURE', 'SENT_FOR_SIGNATURE',
        'PARTIALLY_SIGNED', 'FULLY_EXECUTED', 'DECLINED', 'EXPIRED', 'SUPERSEDED'
    )),
    legal_customer_entity TEXT NOT NULL,
    authorized_signer_email TEXT NOT NULL,
    provider_agreement_id TEXT,
    executed_document_sha256 TEXT,
    executed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Customer Activation Bridge (Phase 16 Handoff)
CREATE TABLE IF NOT EXISTS public.commercial_customer_handoffs (
    handoff_id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    idempotency_key TEXT NOT NULL UNIQUE,
    customer_legal_entity TEXT NOT NULL,
    contract_id TEXT NOT NULL REFERENCES public.commercial_contracts(id) ON DELETE CASCADE,
    approved_quote_id TEXT NOT NULL REFERENCES public.commercial_quotes(id) ON DELETE CASCADE,
    subscription_tier TEXT NOT NULL CHECK (subscription_tier IN ('STANDARD', 'PREMIUM', 'ENTERPRISE')),
    purchased_modules TEXT[] NOT NULL DEFAULT '{}',
    property_count INTEGER NOT NULL DEFAULT 1,
    target_region TEXT NOT NULL,
    phase16_saga_id TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING_VALIDATION' CHECK (status IN ('PENDING_VALIDATION', 'SUBMITTED_TO_PHASE16', 'PROVISIONING_IN_PROGRESS', 'ONBOARDING_ACCEPTED', 'REJECTED')),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Commercial Partner Network & Commissions
CREATE TABLE IF NOT EXISTS public.commercial_partners (
    id TEXT PRIMARY KEY,
    legal_name TEXT NOT NULL,
    partner_type TEXT NOT NULL CHECK (partner_type IN ('REFERRAL_PARTNER', 'IMPLEMENTATION_PARTNER', 'AUTHORIZED_RESELLER', 'CONSULTING_PARTNER', 'TECHNOLOGY_PARTNER')),
    tier TEXT NOT NULL DEFAULT 'BRONZE' CHECK (tier IN ('BRONZE', 'SILVER', 'GOLD', 'PLATINUM')),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED', 'REVOKED')),
    authorized_territories TEXT[] DEFAULT '{}',
    commission_schedule_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_partner_referrals (
    id TEXT PRIMARY KEY,
    partner_id TEXT NOT NULL REFERENCES public.commercial_partners(id) ON DELETE CASCADE,
    prospect_account_id TEXT NOT NULL REFERENCES public.commercial_accounts(id) ON DELETE CASCADE,
    introduction_evidence_url TEXT,
    attribution_status TEXT NOT NULL DEFAULT 'ATTRIBUTION_REVIEW' CHECK (attribution_status IN ('ATTRIBUTION_REVIEW', 'APPROVED', 'DISPUTED', 'REJECTED')),
    protection_expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commercial_commissions (
    id TEXT PRIMARY KEY,
    partner_id TEXT NOT NULL REFERENCES public.commercial_partners(id) ON DELETE CASCADE,
    opportunity_id TEXT NOT NULL REFERENCES public.commercial_opportunities(id) ON DELETE CASCADE,
    qualifying_cash_collected_minor BIGINT NOT NULL DEFAULT 0,
    commission_rate_pct NUMERIC(5, 2) NOT NULL,
    commission_amount_minor BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'POTENTIAL' CHECK (status IN (
        'POTENTIAL', 'ATTRIBUTION_REVIEW', 'ELIGIBLE_PENDING_COLLECTION',
        'APPROVAL_REQUIRED', 'APPROVED_PAYABLE', 'PAYMENT_REQUESTED',
        'PAID_VERIFIED', 'DISPUTED', 'CANCELLED'
    )),
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Revenue Operations & Snapshots
CREATE TABLE IF NOT EXISTS public.commercial_revenue_snapshots (
    snapshot_id TEXT PRIMARY KEY,
    snapshot_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    pipeline_value_minor BIGINT NOT NULL DEFAULT 0,
    weighted_pipeline_minor BIGINT NOT NULL DEFAULT 0,
    contracted_mrr_minor BIGINT NOT NULL DEFAULT 0,
    contracted_arr_minor BIGINT NOT NULL DEFAULT 0,
    billed_revenue_minor BIGINT NOT NULL DEFAULT 0,
    cash_collected_minor BIGINT NOT NULL DEFAULT 0,
    active_opportunities_count INTEGER NOT NULL DEFAULT 0,
    closed_won_count INTEGER NOT NULL DEFAULT 0
);

-- 13. Commercial Audit Ledger
CREATE TABLE IF NOT EXISTS public.commercial_audit_events (
    event_id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for speed and scale
CREATE INDEX IF NOT EXISTS idx_commercial_hotel_market_country ON public.commercial_hotel_market_records(country);
CREATE INDEX IF NOT EXISTS idx_commercial_accounts_domain ON public.commercial_accounts(primary_domain);
CREATE INDEX IF NOT EXISTS idx_commercial_leads_account ON public.commercial_leads(account_id);
CREATE INDEX IF NOT EXISTS idx_commercial_opportunities_stage ON public.commercial_opportunities(stage);
CREATE INDEX IF NOT EXISTS idx_commercial_quotes_opp ON public.commercial_quotes(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_commercial_contracts_status ON public.commercial_contracts(status);
CREATE INDEX IF NOT EXISTS idx_commercial_commissions_partner ON public.commercial_commissions(partner_id);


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


-- =========================================================================
-- PHASE 19: Global Hospitality AI Agent Marketplace & Enterprise Automation Studio
-- =========================================================================

-- 1. Agent Definitions
CREATE TABLE IF NOT EXISTS ai_agent_definitions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  publisher_id TEXT NOT NULL,
  publisher_class TEXT NOT NULL CHECK (publisher_class IN ('FIRST_PARTY', 'HOTEL_OPERATOR', 'ENTERPRISE_GROUP', 'VERIFIED_DEVELOPER')),
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  department TEXT NOT NULL CHECK (department IN ('FRONT_DESK', 'HOUSEKEEPING', 'MAINTENANCE', 'REVENUE', 'FINANCE', 'GENERAL_OPS')),
  risk_tier TEXT NOT NULL CHECK (risk_tier IN ('R0_READ_ONLY', 'R1_PROPOSAL_ONLY', 'R2_BOUNDED_ACTION', 'R3_HIGH_IMPACT_APPROVAL', 'R4_PROHIBITED')),
  current_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('DRAFT', 'CONFIGURING', 'VALIDATING', 'SANDBOX_TESTING', 'EVALUATION_REQUIRED', 'SECURITY_REVIEW', 'APPROVAL_PENDING', 'APPROVED', 'PILOT', 'ACTIVE', 'PAUSED', 'SUSPENDED', 'DEPRECATED', 'RETIRED')),
  audit_owner_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Agent Definition Versions & Manifests
CREATE TABLE IF NOT EXISTS ai_agent_versions (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  manifest_json JSONB NOT NULL,
  workflow_definition_id TEXT,
  model_id TEXT NOT NULL,
  system_instructions TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  status TEXT NOT NULL,
  is_immutable BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(agent_id, version)
);

-- 3. Property Deployments & Scopes
CREATE TABLE IF NOT EXISTS ai_agent_deployments (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id),
  version TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'REVOKED', 'SUSPENDED')),
  granted_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_by_user_id TEXT,
  approved_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(agent_id, tenant_id, property_id)
);

-- 4. Workflow Definitions & Compiled Plans
CREATE TABLE IF NOT EXISTS ai_agent_workflows (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id),
  version TEXT NOT NULL,
  graph_json JSONB NOT NULL,
  compiled_plan_json JSONB,
  plan_hash TEXT,
  max_risk_tier TEXT NOT NULL,
  is_valid BOOLEAN NOT NULL DEFAULT FALSE,
  compiled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Typed Hotel Tool Registry
CREATE TABLE IF NOT EXISTS ai_hotel_tool_registry (
  tool_id TEXT PRIMARY KEY,
  domain_owner TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  allowed_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  required_scopes JSONB NOT NULL DEFAULT '[]'::jsonb,
  input_schema JSONB NOT NULL,
  output_schema JSONB NOT NULL,
  permitted_data_classes JSONB NOT NULL DEFAULT '[]'::jsonb,
  approval_policy TEXT NOT NULL,
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 60,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Durable Runs & State Checkpoints
CREATE TABLE IF NOT EXISTS ai_agent_runs (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES ai_agent_definitions(id),
  version TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('MANUAL', 'SCHEDULE', 'EVENT', 'DELEGATION')),
  status TEXT NOT NULL CHECK (status IN ('QUEUED', 'STARTING', 'RUNNING', 'WAITING_FOR_TOOL', 'WAITING_FOR_APPROVAL', 'WAITING_FOR_EVENT', 'PAUSED', 'RETRY_SCHEDULED', 'VERIFYING', 'COMPLETED', 'FAILED', 'CANCELLED', 'OUTCOME_UNKNOWN', 'RECONCILIATION_REQUIRED')),
  current_step_index INTEGER NOT NULL DEFAULT 0,
  current_node_id TEXT,
  total_tokens_consumed INTEGER NOT NULL DEFAULT 0,
  total_cost_minor_units INTEGER NOT NULL DEFAULT 0,
  initiating_user_id TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  failure_reason TEXT
);

CREATE TABLE IF NOT EXISTS ai_agent_run_checkpoints (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES ai_agent_runs(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL,
  node_id TEXT NOT NULL,
  node_inputs JSONB NOT NULL,
  node_outputs JSONB,
  executed_tool_calls JSONB NOT NULL DEFAULT '[]'::jsonb,
  checkpoint_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(run_id, step_index)
);

-- 7. Human Action Proposals & Snapshot Approvals
CREATE TABLE IF NOT EXISTS ai_action_proposals (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES ai_agent_runs(id),
  agent_id TEXT NOT NULL,
  agent_version TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  action_type TEXT NOT NULL,
  target_resource_id TEXT NOT NULL,
  expected_resource_version TEXT NOT NULL,
  proposed_payload JSONB NOT NULL,
  payload_digest TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'EXECUTED_VERIFIED', 'REVOKED')),
  expires_at TIMESTAMPTZ NOT NULL,
  approved_by_user_id TEXT,
  approved_at TIMESTAMPTZ,
  execution_outcome JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Multi-Agent Delegations
CREATE TABLE IF NOT EXISTS ai_agent_delegations (
  id TEXT PRIMARY KEY,
  parent_run_id TEXT NOT NULL REFERENCES ai_agent_runs(id),
  sender_agent_id TEXT NOT NULL,
  receiver_agent_id TEXT NOT NULL,
  delegation_depth INTEGER NOT NULL DEFAULT 1,
  task_type TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  passed_payload JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'COMPLETED', 'REJECTED', 'TIMEOUT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Scoped Knowledge Sources (RAG)
CREATE TABLE IF NOT EXISTS ai_knowledge_sources (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('SOP', 'MENU', 'POLICY', 'MANUAL', 'FAQ')),
  title TEXT NOT NULL,
  version TEXT NOT NULL,
  content_text TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  effective_date DATE NOT NULL,
  expiration_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AI Model Profiles & Usage Quotas
CREATE TABLE IF NOT EXISTS ai_model_profiles (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  allowed_regions JSONB NOT NULL,
  cost_per_million_input_tokens INTEGER NOT NULL,
  cost_per_million_output_tokens INTEGER NOT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS ai_agent_usage_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  run_id TEXT NOT NULL REFERENCES ai_agent_runs(id),
  model_id TEXT NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cost_minor_units INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Multi-Tier Kill Switches
CREATE TABLE IF NOT EXISTS ai_kill_switches (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('GLOBAL_RUNTIME', 'TENANT', 'PROPERTY', 'AGENT_TYPE', 'AGENT_VERSION', 'TOOL')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  activated_by_user_id TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ
);

-- Indexes for high-throughput operational lookups
CREATE INDEX IF NOT EXISTS idx_ai_agent_definitions_tenant ON ai_agent_definitions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_agent_deployments_property ON ai_agent_deployments(tenant_id, property_id);
CREATE INDEX IF NOT EXISTS idx_ai_agent_runs_tenant ON ai_agent_runs(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_action_proposals_status ON ai_action_proposals(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_kill_switches_target ON ai_kill_switches(scope, target_id, is_active);


-- ==============================================================================
-- PHASE 20: GLOBAL HOSPITALITY NETWORK INTELLIGENCE & OPTIMIZATION CLOUD
-- Migration: 20261118600000_phase20_network_intelligence_optimization.sql
-- ==============================================================================

-- 1. Network Definitions
CREATE TABLE IF NOT EXISTS network_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_code VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  governing_organization_id VARCHAR(64) NOT NULL,
  governing_legal_entity_id VARCHAR(64) NOT NULL,
  headquarters_region VARCHAR(64) NOT NULL DEFAULT 'US-EAST',
  default_currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, DECOMMISSIONED
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Network Participations (Properties in Network)
CREATE TABLE IF NOT EXISTS network_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  tenant_id VARCHAR(64) NOT NULL,
  legal_entity_id VARCHAR(64) NOT NULL,
  participation_tier VARCHAR(32) NOT NULL DEFAULT 'STANDARD', -- CORE, STANDARD, LIMITED, OBSERVER
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- INVITED, IDENTITY_REVIEW, ACTIVE, SUSPENDED, REVOKED, EXPIRED
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  effective_until TIMESTAMPTZ,
  approved_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_network_property UNIQUE (network_id, property_id)
);

-- 3. Network Legal Relationships
CREATE TABLE IF NOT EXISTS network_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  source_property_id VARCHAR(64) NOT NULL,
  target_property_id VARCHAR(64) NOT NULL,
  relationship_type VARCHAR(64) NOT NULL, -- COMMON_OWNERSHIP, MANAGEMENT_AGREEMENT, FRANCHISE_RELATIONSHIP, SHARED_SERVICES_AGREEMENT, LIMITED_COLLABORATION_AGREEMENT
  legal_contract_ref VARCHAR(128) NOT NULL,
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  effective_until TIMESTAMPTZ,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Network Data Sharing Agreements
CREATE TABLE IF NOT EXISTS network_sharing_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  purpose VARCHAR(64) NOT NULL, -- PORTFOLIO_REPORTING, INTERNAL_OPERATIONS, GUEST_REACCOMMODATION, etc.
  allowed_data_classes JSONB NOT NULL DEFAULT '[]'::jsonb,
  permitted_source_properties JSONB NOT NULL DEFAULT '[]'::jsonb,
  permitted_destination_properties JSONB NOT NULL DEFAULT '[]'::jsonb,
  requires_guest_consent BOOLEAN NOT NULL DEFAULT FALSE,
  requires_employee_consent BOOLEAN NOT NULL DEFAULT FALSE,
  requires_manager_approval BOOLEAN NOT NULL DEFAULT TRUE,
  k_anonymity_threshold INT NOT NULL DEFAULT 5,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Network Digital Twin Projections
CREATE TABLE IF NOT EXISTS network_twin_projections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  total_rooms INT NOT NULL,
  available_rooms INT NOT NULL,
  occupied_rooms INT NOT NULL,
  out_of_order_rooms INT NOT NULL,
  clean_rooms INT NOT NULL,
  dirty_rooms INT NOT NULL,
  occupancy_rate NUMERIC(5, 2) NOT NULL,
  forecast_occupancy_7d JSONB NOT NULL DEFAULT '[]'::jsonb,
  open_work_orders INT NOT NULL DEFAULT 0,
  housekeeping_backlog_hours NUMERIC(6, 2) NOT NULL DEFAULT 0.0,
  on_duty_staff_count INT NOT NULL DEFAULT 0,
  energy_kwh_today NUMERIC(10, 2) NOT NULL DEFAULT 0.0,
  health_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, WARNING, CRITICAL, DEGRADED, UNKNOWN
  observed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  freshness_seconds INT NOT NULL DEFAULT 0,
  trust_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED'
);

-- 6. Network Twin Incidents & Disruptions
CREATE TABLE IF NOT EXISTS network_twin_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  incident_type VARCHAR(64) NOT NULL, -- WATER_OUTAGE, POWER_OUTAGE, HVAC_FAILURE, STORM, OVERBOOKING
  severity VARCHAR(32) NOT NULL DEFAULT 'HIGH',
  affected_room_count INT NOT NULL DEFAULT 0,
  affected_guest_count INT NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'OPEN', -- OPEN, COORDINATING, CONTAINED, RESOLVED
  summary TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- 7. Network Federated Queries & Lineage
CREATE TABLE IF NOT EXISTS network_federated_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  query_name VARCHAR(128) NOT NULL,
  requesting_principal VARCHAR(64) NOT NULL,
  business_purpose VARCHAR(64) NOT NULL,
  participating_regions JSONB NOT NULL DEFAULT '[]'::jsonb,
  queried_metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  aggregated_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  k_anonymity_applied BOOLEAN NOT NULL DEFAULT TRUE,
  data_freshness_seconds INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Network Council AI Analyses
CREATE TABLE IF NOT EXISTS network_council_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  analyst_role VARCHAR(64) NOT NULL,
  topic VARCHAR(128) NOT NULL,
  input_snapshot_digest VARCHAR(64) NOT NULL,
  observed_facts JSONB NOT NULL DEFAULT '[]'::jsonb,
  calculated_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  hypotheses JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  missing_information JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence_score NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Network Optimization Scenarios
CREATE TABLE IF NOT EXISTS network_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  scenario_type VARCHAR(64) NOT NULL, -- OCCUPANCY_SURGE, DISRUPTION_RECOVERY, WORKFORCE_SHORTAGE
  name VARCHAR(255) NOT NULL,
  input_parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  hard_constraints JSONB NOT NULL DEFAULT '[]'::jsonb,
  soft_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  solver_outcome VARCHAR(32) NOT NULL DEFAULT 'FEASIBLE', -- FEASIBLE, INFEASIBLE, UNBOUNDED
  evaluated_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  tradeoffs JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Network Decision Contracts
CREATE TABLE IF NOT EXISTS network_decision_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  business_purpose VARCHAR(64) NOT NULL,
  proposed_payload JSONB NOT NULL,
  payload_digest VARCHAR(64) NOT NULL, -- SHA-256
  expected_resource_versions JSONB NOT NULL DEFAULT '{}'::jsonb,
  required_approver_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  signatures JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, EXPIRED, EXECUTED, DRIFTED
  expires_at TIMESTAMPTZ NOT NULL,
  executed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Network Coordination Cases (Disruption & Guest Re-accommodation)
CREATE TABLE IF NOT EXISTS network_coordination_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  source_property_id VARCHAR(64) NOT NULL,
  receiving_property_id VARCHAR(64),
  incident_id UUID REFERENCES network_twin_incidents(id) ON DELETE SET NULL,
  guest_reservation_id VARCHAR(64) NOT NULL,
  guest_consent_obtained BOOLEAN NOT NULL DEFAULT FALSE,
  receiving_property_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(64) NOT NULL DEFAULT 'DETECTED', -- 14-state lifecycle
  commercial_terms JSONB NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key VARCHAR(128) UNIQUE NOT NULL,
  reconciliation_evidence JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Cross-Property Workforce Requests
CREATE TABLE IF NOT EXISTS network_workforce_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_id UUID NOT NULL REFERENCES network_definitions(id) ON DELETE CASCADE,
  source_property_id VARCHAR(64) NOT NULL,
  target_property_id VARCHAR(64) NOT NULL,
  role_needed VARCHAR(64) NOT NULL,
  required_qualifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  requested_dates JSONB NOT NULL,
  worker_id VARCHAR(64),
  source_manager_approved BOOLEAN NOT NULL DEFAULT FALSE,
  target_manager_approved BOOLEAN NOT NULL DEFAULT FALSE,
  worker_consented BOOLEAN NOT NULL DEFAULT FALSE,
  legal_policy_verified BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-performance multi-property queries
CREATE INDEX IF NOT EXISTS idx_net_part_prop ON network_participations(property_id, tenant_id);
CREATE INDEX IF NOT EXISTS idx_net_twin_prop ON network_twin_projections(property_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_net_incidents_status ON network_twin_incidents(property_id, status);
CREATE INDEX IF NOT EXISTS idx_net_decisions_status ON network_decision_contracts(network_id, status);
CREATE INDEX IF NOT EXISTS idx_net_coord_status ON network_coordination_cases(network_id, status);
CREATE INDEX IF NOT EXISTS idx_net_wf_req_status ON network_workforce_requests(network_id, status);


-- ==============================================================================
-- PHASE 21: GLOBAL HOSPITALITY INVESTMENT INTELLIGENCE & EXPANSION CLOUD
-- Migration: 20261118700000_phase21_investment_intelligence_expansion.sql
-- ==============================================================================

-- 1. Investment Opportunities
CREATE TABLE IF NOT EXISTS investment_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_code VARCHAR(64) UNIQUE NOT NULL,
  asset_name VARCHAR(255) NOT NULL,
  opportunity_type VARCHAR(64) NOT NULL, -- HOTEL_ACQUISITION, NEW_DEVELOPMENT, RENOVATION, MANAGEMENT_CONTRACT
  location VARCHAR(255) NOT NULL,
  room_count INT NOT NULL,
  target_purchase_price NUMERIC(14, 2),
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  confidentiality_class VARCHAR(64) NOT NULL DEFAULT 'INTERNAL',
  verification_status VARCHAR(64) NOT NULL DEFAULT 'UNVERIFIED', -- UNVERIFIED, DOCUMENTED, INDEPENDENTLY_CONFIRMED
  source_reference VARCHAR(255) NOT NULL,
  data_owner_id VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SCREENED_OUT, CONVERTED_TO_DEAL, ARCHIVED
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Investment Deals
CREATE TABLE IF NOT EXISTS investment_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_code VARCHAR(64) UNIQUE NOT NULL,
  opportunity_id UUID REFERENCES investment_opportunities(id) ON DELETE SET NULL,
  property_name VARCHAR(255) NOT NULL,
  target_property_id VARCHAR(64),
  acquiring_entity_id VARCHAR(64) NOT NULL,
  sponsor_organization_id VARCHAR(64) NOT NULL,
  stage VARCHAR(64) NOT NULL DEFAULT 'DISCOVERED', -- 17-state lifecycle
  total_project_cost NUMERIC(14, 2) NOT NULL,
  proposed_equity NUMERIC(14, 2) NOT NULL,
  proposed_debt NUMERIC(14, 2) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  lead_sponsor_id VARCHAR(64) NOT NULL,
  is_nda_signed BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Investment Data Rooms
CREATE TABLE IF NOT EXISTS investment_data_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  room_name VARCHAR(255) NOT NULL,
  required_nda_id VARCHAR(64),
  access_tier VARCHAR(64) NOT NULL DEFAULT 'CONFIDENTIAL',
  is_download_restricted BOOLEAN NOT NULL DEFAULT TRUE,
  watermark_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Deal Documents
CREATE TABLE IF NOT EXISTS deal_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data_room_id UUID NOT NULL REFERENCES investment_data_rooms(id) ON DELETE CASCADE,
  document_name VARCHAR(255) NOT NULL,
  category VARCHAR(64) NOT NULL, -- CORPORATE, FINANCIAL, TAX, LEGAL, PROPERTY, ENVIRONMENTAL, IT_CYBER
  file_type VARCHAR(64) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  content_sha256 VARCHAR(64) NOT NULL,
  version INT NOT NULL DEFAULT 1,
  uploaded_by VARCHAR(64) NOT NULL,
  is_malware_scanned BOOLEAN NOT NULL DEFAULT TRUE,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Due Diligence Checklist Items
CREATE TABLE IF NOT EXISTS due_diligence_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  workstream VARCHAR(64) NOT NULL, -- FINANCIAL_DD, LEGAL_DD, ENVIRONMENTAL_DD, etc.
  title VARCHAR(255) NOT NULL,
  severity VARCHAR(32) NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, BLOCKER
  status VARCHAR(64) NOT NULL DEFAULT 'OPEN', -- OPEN, ASSIGNED, UNDER_REVIEW, RESOLVED_VERIFIED, WAIVED
  assigned_reviewer_id VARCHAR(64),
  findings TEXT,
  resolution_evidence VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Investment Financial Models
CREATE TABLE IF NOT EXISTS investment_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  model_name VARCHAR(255) NOT NULL,
  version_tag VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  model_type VARCHAR(64) NOT NULL, -- HOTEL_ACQUISITION, NEW_DEVELOPMENT, RENOVATION
  holding_period_years INT NOT NULL DEFAULT 5,
  discount_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 10.00,
  exit_cap_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 7.50,
  cost_of_capital_pct NUMERIC(5, 2) NOT NULL DEFAULT 8.00,
  status VARCHAR(64) NOT NULL DEFAULT 'DRAFT', -- DRAFT, REVIEWED, FROZEN_FOR_COMMITTEE, APPROVED
  frozen_digest VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Investment Assumptions
CREATE TABLE IF NOT EXISTS investment_assumptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE CASCADE,
  category VARCHAR(64) NOT NULL, -- MARKET, OPERATING, FINANCING, CAPEX, EXIT
  name VARCHAR(128) NOT NULL,
  value_numeric NUMERIC(14, 4) NOT NULL,
  unit VARCHAR(32) NOT NULL, -- PCT, USD, ROOMS, YEARS
  source_reference VARCHAR(255) NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Investment Cash Flows
CREATE TABLE IF NOT EXISTS investment_cash_flows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE CASCADE,
  period_year INT NOT NULL,
  period_date DATE NOT NULL,
  gross_revenue NUMERIC(14, 2) NOT NULL,
  gop NUMERIC(14, 2) NOT NULL,
  noi NUMERIC(14, 2) NOT NULL,
  capex_reserve NUMERIC(14, 2) NOT NULL,
  debt_service NUMERIC(14, 2) NOT NULL,
  cash_flow_to_equity NUMERIC(14, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Investment Scenarios & Sensitivities
CREATE TABLE IF NOT EXISTS investment_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE CASCADE,
  scenario_name VARCHAR(128) NOT NULL, -- BASE_CASE, DOWNSIDE, UPSIDE, RATE_SHOCK
  levered_irr NUMERIC(6, 2),
  unlevered_irr NUMERIC(6, 2),
  npv NUMERIC(14, 2) NOT NULL,
  equity_multiple NUMERIC(5, 2) NOT NULL,
  min_dscr NUMERIC(5, 2) NOT NULL,
  avg_dscr NUMERIC(5, 2) NOT NULL,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Investment Committee Memos & Approvals
CREATE TABLE IF NOT EXISTS investment_committee_memos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  model_id UUID NOT NULL REFERENCES investment_models(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  memo_digest VARCHAR(64) NOT NULL, -- SHA-256
  required_signatures JSONB NOT NULL DEFAULT '[]'::jsonb,
  signatures JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(64) NOT NULL DEFAULT 'MEMO_DRAFT', -- MEMO_DRAFT, COMMITTEE_READY, APPROVED, REJECTED, MODEL_DRIFTED
  approval_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Capital Allocation Plans
CREATE TABLE IF NOT EXISTS capital_allocation_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_name VARCHAR(255) NOT NULL,
  total_available_capital NUMERIC(14, 2) NOT NULL,
  allocated_capital NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  unallocated_reserve NUMERIC(14, 2) NOT NULL,
  selected_deal_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  portfolio_expected_irr NUMERIC(5, 2) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'OPTIMIZED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Asset Performance Observations
CREATE TABLE IF NOT EXISTS asset_performance_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id UUID NOT NULL REFERENCES investment_deals(id) ON DELETE CASCADE,
  property_id VARCHAR(64) NOT NULL,
  observation_date DATE NOT NULL,
  underwritten_occupancy NUMERIC(5, 2) NOT NULL,
  actual_occupancy NUMERIC(5, 2) NOT NULL,
  underwritten_adr NUMERIC(10, 2) NOT NULL,
  actual_adr NUMERIC(10, 2) NOT NULL,
  underwritten_noi NUMERIC(14, 2) NOT NULL,
  actual_noi NUMERIC(14, 2) NOT NULL,
  dscr_actual NUMERIC(5, 2) NOT NULL,
  variance_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-performance investment queries
CREATE INDEX IF NOT EXISTS idx_inv_opp_status ON investment_opportunities(status, verification_status);
CREATE INDEX IF NOT EXISTS idx_inv_deals_stage ON investment_deals(stage, status);
CREATE INDEX IF NOT EXISTS idx_inv_docs_room ON deal_documents(data_room_id, category);
CREATE INDEX IF NOT EXISTS idx_inv_dd_deal ON due_diligence_items(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_inv_models_deal ON investment_models(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_inv_scen_model ON investment_scenarios(model_id);
CREATE INDEX IF NOT EXISTS idx_inv_memo_deal ON investment_committee_memos(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_inv_perf_deal ON asset_performance_observations(deal_id, observation_date);
-- ============================================================================
-- AI HOTEL OS — PHASE 22 SCHEMA MIGRATION
-- Global Hotel Development Execution, Construction Intelligence & Pre-Opening OS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.development_projects (
    project_id VARCHAR(64) PRIMARY KEY,
    deal_id VARCHAR(64) NOT NULL,
    legal_entity_id VARCHAR(64) NOT NULL,
    project_name VARCHAR(255) NOT NULL,
    project_code VARCHAR(64) UNIQUE NOT NULL,
    project_type VARCHAR(64) NOT NULL, -- NEW_BUILD_HOTEL, MAJOR_RENOVATION, CONVERSION
    room_count INTEGER NOT NULL CHECK (room_count > 0),
    current_stage VARCHAR(64) NOT NULL DEFAULT 'DRAFT',
    target_opening_date DATE NOT NULL,
    approved_budget_usd NUMERIC(15,2) NOT NULL CHECK (approved_budget_usd >= 0),
    contingency_budget_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    sponsor_name VARCHAR(255) NOT NULL,
    project_manager VARCHAR(255) NOT NULL,
    is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    blocker_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.development_work_packages (
    package_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    parent_id VARCHAR(64),
    wbs_code VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    deliverable TEXT NOT NULL,
    responsible_org VARCHAR(255) NOT NULL,
    budget_usd NUMERIC(15,2) NOT NULL DEFAULT 0,
    status VARCHAR(64) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.development_schedule_activities (
    activity_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    package_id VARCHAR(64) NOT NULL REFERENCES public.development_work_packages(package_id),
    activity_code VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    duration_days INTEGER NOT NULL CHECK (duration_days >= 0),
    early_start DATE,
    early_finish DATE,
    late_start DATE,
    late_finish DATE,
    total_float INTEGER NOT NULL DEFAULT 0,
    free_float INTEGER NOT NULL DEFAULT 0,
    is_critical BOOLEAN NOT NULL DEFAULT FALSE,
    actual_start DATE,
    actual_finish DATE,
    status VARCHAR(64) NOT NULL DEFAULT 'PLANNED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.development_schedule_dependencies (
    dependency_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    predecessor_id VARCHAR(64) NOT NULL REFERENCES public.development_schedule_activities(activity_id),
    successor_id VARCHAR(64) NOT NULL REFERENCES public.development_schedule_activities(activity_id),
    dependency_type VARCHAR(16) NOT NULL DEFAULT 'FS', -- FS, SS, FF, SF
    lag_days INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.construction_contracts (
    contract_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    contractor_name VARCHAR(255) NOT NULL,
    contract_code VARCHAR(64) NOT NULL,
    contract_form VARCHAR(64) NOT NULL, -- FIDIC_RED, FIDIC_SILVER, AIA_A101, JCT
    contract_value_usd NUMERIC(15,2) NOT NULL CHECK (contract_value_usd > 0),
    retention_pct NUMERIC(5,4) NOT NULL DEFAULT 0.0500,
    effective_date DATE NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_variations (
    variation_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    contract_id VARCHAR(64) NOT NULL REFERENCES public.construction_contracts(contract_id),
    variation_code VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    scope_delta TEXT NOT NULL,
    cost_delta_usd NUMERIC(15,2) NOT NULL,
    schedule_impact_days INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(64) NOT NULL DEFAULT 'REQUESTED',
    authorized_by VARCHAR(255),
    authorized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_payment_certificates (
    certificate_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    contract_id VARCHAR(64) NOT NULL REFERENCES public.construction_contracts(contract_id),
    certificate_number VARCHAR(64) NOT NULL,
    period_end_date DATE NOT NULL,
    application_amount_usd NUMERIC(15,2) NOT NULL,
    certified_amount_usd NUMERIC(15,2) NOT NULL,
    retention_deduction_usd NUMERIC(15,2) NOT NULL,
    net_certified_usd NUMERIC(15,2) NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'CERTIFIED',
    certified_by VARCHAR(255) NOT NULL,
    certified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.design_document_revisions (
    document_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    drawing_number VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    discipline VARCHAR(64) NOT NULL, -- ARCHITECTURAL, STRUCTURAL, MEP, INTERIOR
    revision VARCHAR(16) NOT NULL,
    status VARCHAR(64) NOT NULL DEFAULT 'ISSUED_FOR_CONSTRUCTION',
    file_hash_sha256 VARCHAR(64) NOT NULL,
    is_superseded BOOLEAN NOT NULL DEFAULT FALSE,
    superseded_by VARCHAR(64),
    published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_inspections (
    inspection_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    package_id VARCHAR(64) NOT NULL REFERENCES public.development_work_packages(package_id),
    inspection_type VARCHAR(64) NOT NULL,
    inspector_name VARCHAR(255) NOT NULL,
    inspector_role VARCHAR(64) NOT NULL,
    location VARCHAR(255) NOT NULL,
    result VARCHAR(32) NOT NULL, -- PASSED, FAILED, PASSED_WITH_CONDITIONS
    hold_point_released BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_ref VARCHAR(255),
    inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.construction_defects_ncrs (
    defect_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    room_number VARCHAR(32),
    system_code VARCHAR(64),
    severity VARCHAR(32) NOT NULL, -- CRITICAL_LIFE_SAFETY, MAJOR_FUNCTIONAL, MINOR_COSMETIC
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN', -- OPEN, REMEDIATION_IN_PROGRESS, REINSPECTION_REQUIRED, VERIFIED_CLOSED
    photo_evidence_ref VARCHAR(255),
    contractor_name VARCHAR(255) NOT NULL,
    resolved_at TIMESTAMPTZ,
    verified_by VARCHAR(255),
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.commissioning_tests (
    test_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    system_code VARCHAR(64) NOT NULL,
    test_name VARCHAR(255) NOT NULL,
    procedure_version VARCHAR(32) NOT NULL,
    measured_values JSONB NOT NULL DEFAULT '{}'::jsonb,
    acceptance_criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
    result VARCHAR(32) NOT NULL, -- PASSED, FAILED, RETEST_REQUIRED
    witness_name VARCHAR(255) NOT NULL,
    witness_role VARCHAR(64) NOT NULL,
    is_ai_certified BOOLEAN NOT NULL DEFAULT FALSE, -- MUST BE FALSE (Humans witness only)
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.physical_room_readiness (
    readiness_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    room_number VARCHAR(32) NOT NULL,
    pms_room_id VARCHAR(64),
    floor_number INTEGER NOT NULL,
    physical_status VARCHAR(64) NOT NULL DEFAULT 'CONSTRUCTION_IN_PROGRESS',
    open_defect_count INTEGER NOT NULL DEFAULT 0,
    housekeeping_cleaned BOOLEAN NOT NULL DEFAULT FALSE,
    life_safety_cleared BOOLEAN NOT NULL DEFAULT FALSE,
    physically_accepted BOOLEAN NOT NULL DEFAULT FALSE,
    released_to_pms BOOLEAN NOT NULL DEFAULT FALSE,
    accepted_by VARCHAR(255),
    accepted_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_project_room UNIQUE (project_id, room_number)
);

CREATE TABLE IF NOT EXISTS public.hotel_opening_plans (
    opening_plan_id VARCHAR(64) PRIMARY KEY,
    project_id VARCHAR(64) NOT NULL REFERENCES public.development_projects(project_id) ON DELETE CASCADE,
    property_id VARCHAR(64) NOT NULL,
    environment VARCHAR(32) NOT NULL, -- SYNTHETIC_SANDBOX, AUTHORIZED_PRODUCTION
    requested_scope JSONB NOT NULL DEFAULT '{}'::jsonb,
    gate_evaluations JSONB NOT NULL DEFAULT '{}'::jsonb,
    decision VARCHAR(32) NOT NULL, -- GO, GO_WITH_RESTRICTIONS, NO_GO
    is_production_active BOOLEAN NOT NULL DEFAULT FALSE,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dev_project_stage ON public.development_projects(current_stage);
CREATE INDEX IF NOT EXISTS idx_dev_activities_crit ON public.development_schedule_activities(project_id, is_critical);
CREATE INDEX IF NOT EXISTS idx_dev_defects_status ON public.construction_defects_ncrs(project_id, status);
CREATE INDEX IF NOT EXISTS idx_dev_room_readiness ON public.physical_room_readiness(project_id, physical_status);
-- ============================================================================
-- AI HOTEL OS — SAAS WHITE-LABEL & ONE-CLICK ONBOARDING ENGINE
-- Migration: 20261118900000_saas_whitelabel_onboarding.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS saas_resellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  custom_domain TEXT UNIQUE,
  brand_config JSONB NOT NULL DEFAULT '{
    "brandName": "AI Hotel OS Partner",
    "primaryColor": "#0F172A",
    "accentColor": "#059669",
    "logoUrl": "",
    "supportEmail": "support@partner.com"
  }'::jsonb,
  commission_pct NUMERIC(5, 2) NOT NULL DEFAULT 15.00,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'TERMINATED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saas_onboarding_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  setup_mode TEXT NOT NULL DEFAULT 'GUIDED_SELF_SERVICE' CHECK (setup_mode IN ('GUIDED_SELF_SERVICE', 'ASSISTED_ONBOARDING', 'ENTERPRISE_GROUP')),
  current_step INT NOT NULL DEFAULT 1,
  completed_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  step_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'READY_FOR_AUDIT', 'ACTIVATED', 'ABANDONED')),
  last_saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_legal_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  legal_name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'PRIVATE_LIMITED' CHECK (entity_type IN ('SOLE_PROPRIETORSHIP', 'PARTNERSHIP', 'LLP', 'PRIVATE_LIMITED', 'PUBLIC_LIMITED', 'TRUST_SOCIETY')),
  tax_id TEXT,
  tax_type TEXT NOT NULL DEFAULT 'GST' CHECK (tax_type IN ('GST', 'VAT', 'EIN', 'TAX_EXEMPT')),
  registered_address JSONB NOT NULL DEFAULT '{}'::jsonb,
  authorized_signatory TEXT NOT NULL,
  signatory_designation TEXT NOT NULL DEFAULT 'Director',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_banking_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_entity_id UUID NOT NULL REFERENCES hotel_legal_entities(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  bank_name TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  masked_account_number TEXT NOT NULL,
  routing_code TEXT NOT NULL, -- IFSC code in India, Routing/Sort in others
  settlement_currency TEXT NOT NULL DEFAULT 'INR',
  verification_status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION' CHECK (verification_status IN ('PENDING_VERIFICATION', 'PENNY_DROP_VERIFIED', 'DOC_VERIFIED', 'REJECTED')),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_payment_gateways (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('RAZORPAY', 'CASHFREE', 'STRIPE', 'PAY_AT_PROPERTY')),
  merchant_id TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'SANDBOX' CHECK (mode IN ('SANDBOX', 'PRODUCTION')),
  status TEXT NOT NULL DEFAULT 'PENDING_KYC' CHECK (status IN ('PENDING_KYC', 'CONFIGURED', 'TEST_VERIFIED', 'ACTIVE', 'SUSPENDED')),
  webhook_secret_ref TEXT,
  is_flow_b_guest_settlement BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_custom_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  reseller_id UUID REFERENCES saas_resellers(id) ON DELETE SET NULL,
  domain TEXT UNIQUE NOT NULL,
  verification_txt_key TEXT NOT NULL,
  verification_txt_value TEXT NOT NULL,
  is_dns_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ssl_status TEXT NOT NULL DEFAULT 'PENDING_PROVISIONING' CHECK (ssl_status IN ('PENDING_PROVISIONING', 'PROVISIONED', 'EXPIRED', 'FAILED')),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotel_plugin_installations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  plugin_id TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIGURED' CHECK (status IN ('NOT_INSTALLED', 'INSTALLING', 'ACTION_REQUIRED', 'CONFIGURED', 'TESTING', 'READY', 'ACTIVE', 'DEGRADED', 'DISABLED', 'UNINSTALLING', 'REVOKED')),
  configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
  secret_refs JSONB NOT NULL DEFAULT '{}'::jsonb,
  installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (property_id, plugin_id)
);

CREATE TABLE IF NOT EXISTS hotel_readiness_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  audit_type TEXT NOT NULL DEFAULT 'PRE_ACTIVATION',
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  score NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  evaluated_gates JSONB NOT NULL DEFAULT '{}'::jsonb,
  failing_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_saas_onboarding_org ON saas_onboarding_drafts(organization_id);
CREATE INDEX IF NOT EXISTS idx_hotel_legal_org ON hotel_legal_entities(organization_id);
CREATE INDEX IF NOT EXISTS idx_hotel_banking_legal ON hotel_banking_profiles(legal_entity_id);
CREATE INDEX IF NOT EXISTS idx_hotel_gateways_prop ON hotel_payment_gateways(property_id);
CREATE INDEX IF NOT EXISTS idx_hotel_domains_org ON hotel_custom_domains(organization_id);
CREATE INDEX IF NOT EXISTS idx_hotel_plugins_prop ON hotel_plugin_installations(property_id);
CREATE INDEX IF NOT EXISTS idx_hotel_readiness_prop ON hotel_readiness_audits(property_id);
-- ============================================================================
-- AI HOTEL OS — SAAS 2.0 ZERO-TOUCH PROVISIONING & ENTERPRISE CONTROL PLANE
-- Migration: 20261119000000_saas_2_zero_touch.sql
-- ============================================================================

-- 1. Tenant Provisioning Saga Runs & Steps
CREATE TABLE IF NOT EXISTS tenant_provisioning_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  signup_email TEXT NOT NULL,
  organization_name TEXT NOT NULL,
  plan_tier TEXT NOT NULL DEFAULT 'GROWTH_HOTEL',
  selected_template TEXT NOT NULL DEFAULT 'BOUTIQUE_HOTEL',
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN (
    'REQUESTED', 'VALIDATING', 'IDENTITY_VERIFIED', 'BILLING_CHECKED',
    'ORGANIZATION_CREATING', 'OWNER_GRANT_PENDING', 'DEFAULTS_APPLYING',
    'SUBDOMAIN_PROVISIONING', 'SETUP_CASE_CREATING', 'VERIFYING',
    'READY', 'FAILED', 'RECOVERY_REQUIRED'
  )),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  owner_user_id UUID,
  allocated_subdomain TEXT UNIQUE,
  error_message TEXT,
  retry_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_provisioning_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID NOT NULL REFERENCES tenant_provisioning_runs(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED')),
  output JSONB NOT NULL DEFAULT '{}'::jsonb,
  error TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);

-- 2. Configuration Control & Versions
CREATE TABLE IF NOT EXISTS tenant_configuration_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  family TEXT NOT NULL CHECK (family IN (
    'ORGANIZATION', 'LEGAL_ENTITY', 'PROPERTY', 'ROOMS', 'RATES',
    'GUEST_POLICIES', 'STAFF', 'PAYMENTS', 'OTA', 'MESSAGING',
    'BRANDING', 'DOMAIN', 'PLUGINS', 'NOTIFICATIONS', 'ACCOUNTING',
    'DATA_RETENTION'
  )),
  version_number INT NOT NULL,
  config_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'VALIDATED', 'APPROVED', 'ACTIVE', 'SUPERSEDED', 'REVOKED')),
  created_by UUID,
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, property_id, family, version_number)
);

-- 3. Setup Copilot Drafts & Approvals
CREATE TABLE IF NOT EXISTS setup_copilot_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  assistant_type TEXT NOT NULL,
  user_request TEXT NOT NULL,
  structured_draft JSONB NOT NULL DEFAULT '{}'::jsonb,
  diff_preview JSONB NOT NULL DEFAULT '{}'::jsonb,
  risk_level TEXT NOT NULL DEFAULT 'LOW' CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'PROPOSED' CHECK (status IN ('PROPOSED', 'VALIDATED', 'APPROVED', 'REJECTED', 'EXECUTED')),
  requires_mfa BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS setup_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID NOT NULL REFERENCES setup_copilot_drafts(id) ON DELETE CASCADE,
  approver_id UUID NOT NULL,
  approver_role TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
  mfa_verified BOOLEAN NOT NULL DEFAULT FALSE,
  comments TEXT,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Usage Metering Engine
CREATE TABLE IF NOT EXISTS usage_meter_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meter_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  included_allowance NUMERIC(12, 2) NOT NULL DEFAULT 0,
  overage_rate NUMERIC(10, 4) NOT NULL DEFAULT 0.0000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  meter_code TEXT NOT NULL,
  quantity NUMERIC(12, 4) NOT NULL,
  source TEXT NOT NULL,
  billing_period TEXT NOT NULL,
  is_test_traffic BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Customer Migration Factory
CREATE TABLE IF NOT EXISTS migration_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  source_system TEXT NOT NULL, -- 'OPERA', 'CLOUDBEDS', 'HOTELOGIX', 'CSV_GENERIC'
  stage TEXT NOT NULL DEFAULT 'EXPORT_RECEIVED' CHECK (stage IN (
    'EXPORT_RECEIVED', 'SCANNING', 'PARSING', 'FIELD_MAPPING',
    'VALIDATION', 'DEDUPLICATION', 'DRY_RUN', 'HUMAN_REVIEW',
    'IMPORT', 'RECONCILIATION', 'FINAL_CONFIRMATION'
  )),
  extracted_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  dry_run_results JSONB NOT NULL DEFAULT '{}'::jsonb,
  imported_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID,
  approved_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Customer Reliability, Health & Support
CREATE TABLE IF NOT EXISTS tenant_health_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  overall_status TEXT NOT NULL DEFAULT 'HEALTHY' CHECK (overall_status IN ('HEALTHY', 'DEGRADED', 'BLOCKED', 'UNKNOWN')),
  pms_readiness TEXT NOT NULL DEFAULT 'HEALTHY',
  ota_sync_health TEXT NOT NULL DEFAULT 'HEALTHY',
  gateway_status TEXT NOT NULL DEFAULT 'HEALTHY',
  messaging_status TEXT NOT NULL DEFAULT 'HEALTHY',
  incident_count INT NOT NULL DEFAULT 0,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  snapshot_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_support_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Billing', 'Account access', 'Rooms', 'Rates', 'Reservations',
    'OTA', 'Payments', 'Messaging', 'Plugins', 'Domain',
    'Data import', 'Security incident'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'GUIDED_FIX_PROPOSED', 'ESCALATED', 'RESOLVED', 'CLOSED')),
  diagnostic_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
  resolution_notes TEXT,
  created_by UUID,
  assigned_to UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_support_access_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  support_engineer_id UUID NOT NULL,
  reason TEXT NOT NULL,
  permissions TEXT[] NOT NULL DEFAULT ARRAY['READ_ONLY'],
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED', 'EXPIRED')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Offboarding & Portability
CREATE TABLE IF NOT EXISTS tenant_offboarding_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  initiated_by UUID NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN (
    'REQUESTED', 'EXPORT_PREPARING', 'EXPORT_READY', 'INTEGRATIONS_REVOKED',
    'DOMAINS_DETACHED', 'DATA_ARCHIVED', 'COMPLETED'
  )),
  export_bundle_url TEXT,
  integrations_revoked_count INT NOT NULL DEFAULT 0,
  domains_detached_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Indexes for performance & isolation
CREATE INDEX IF NOT EXISTS idx_provisioning_run_idempotency ON tenant_provisioning_runs(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_config_org_family ON tenant_configuration_versions(organization_id, family);
CREATE INDEX IF NOT EXISTS idx_usage_events_org_period ON usage_events(organization_id, billing_period);
CREATE INDEX IF NOT EXISTS idx_support_cases_org ON tenant_support_cases(organization_id);
CREATE INDEX IF NOT EXISTS idx_support_grants_org_status ON tenant_support_access_grants(organization_id, status);
