-- AI Hotel OS — Complete Role Permissions & Tighten Legacy USING (true) RLS Policies
-- Safe, additive & idempotent migration.

-- 1. Seed baseline operational permissions for accountant, restaurant_staff, and maintenance roles
INSERT INTO public.role_permissions (role, permission_id)
SELECT 'accountant', p.id FROM public.permissions p
WHERE p.key IN ('rooms.view', 'guests.view', 'reservations.view', 'audit.view')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'restaurant_staff', p.id FROM public.permissions p
WHERE p.key IN ('rooms.view', 'guests.view', 'reservations.view')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'maintenance', p.id FROM public.permissions p
WHERE p.key IN ('rooms.view')
ON CONFLICT DO NOTHING;

-- 2. Replace unguarded USING (true) policies on operational/assurance tables with role/tenant guards
DO $$
BEGIN
  IF to_regclass('public.release_candidates') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Global access for release candidates" ON public.release_candidates;
    CREATE POLICY "Manager+ access for release candidates" ON public.release_candidates
      FOR ALL TO authenticated
      USING (public.has_min_role(auth.uid(), 'manager'))
      WITH CHECK (public.has_min_role(auth.uid(), 'manager'));
  END IF;

  IF to_regclass('public.release_approvals') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Global access for release approvals" ON public.release_approvals;
    CREATE POLICY "Manager+ access for release approvals" ON public.release_approvals
      FOR ALL TO authenticated
      USING (public.has_min_role(auth.uid(), 'manager'))
      WITH CHECK (public.has_min_role(auth.uid(), 'manager'));
  END IF;

  IF to_regclass('public.canary_evaluations') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Global access for canary evaluations" ON public.canary_evaluations;
    CREATE POLICY "Manager+ access for canary evaluations" ON public.canary_evaluations
      FOR ALL TO authenticated
      USING (public.has_min_role(auth.uid(), 'manager'))
      WITH CHECK (public.has_min_role(auth.uid(), 'manager'));
  END IF;

  IF to_regclass('public.hotel_launch_approvals') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Tenant isolation for launch approvals" ON public.hotel_launch_approvals;
    CREATE POLICY "Tenant isolation for launch approvals" ON public.hotel_launch_approvals
      FOR ALL TO authenticated
      USING (tenant_id = auth.uid() OR public.has_min_role(auth.uid(), 'hotel_owner'))
      WITH CHECK (tenant_id = auth.uid() OR public.has_min_role(auth.uid(), 'hotel_owner'));
  END IF;
END $$;
