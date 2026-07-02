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
  'super_admin', 'hotel_owner', 'general_manager', 'receptionist',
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
    WHEN 'general_manager'  THEN 60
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