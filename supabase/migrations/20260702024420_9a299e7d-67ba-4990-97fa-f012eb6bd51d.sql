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