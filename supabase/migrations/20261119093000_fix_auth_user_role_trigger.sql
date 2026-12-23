-- Repair production drift left by the app_role enum migration. The live
-- trigger still referenced the removed owner/staff enum values, causing every
-- Auth user creation to fail with HTTP 500.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  first_super_admin boolean;
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  SELECT NOT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE role = 'super_admin'::public.app_role
  ) INTO first_super_admin;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (
    NEW.id,
    CASE
      WHEN first_super_admin THEN 'super_admin'::public.app_role
      ELSE 'housekeeping'::public.app_role
    END
  )
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.audit_logs (
    actor_id,
    actor_email,
    action,
    entity_type,
    entity_id,
    metadata
  )
  VALUES (
    NEW.id,
    NEW.email,
    'user.signup',
    'user',
    NEW.id::text,
    jsonb_build_object('first_super_admin', first_super_admin)
  );

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
