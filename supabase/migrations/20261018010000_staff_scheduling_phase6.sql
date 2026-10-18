-- =========== PHASE 6: STAFF SCHEDULING & ATTENDANCE ===========
-- Shift rosters, time-off, and clock-in/out time attendance tracking

-- =========== STAFF SCHEDULES ===========
CREATE TABLE IF NOT EXISTS public.staff_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID,
  shift_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  role public.app_role NOT NULL DEFAULT 'staff'::public.app_role,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','worked','absent','cancelled','late')),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(staff_id, shift_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_schedules TO authenticated;
GRANT ALL ON public.staff_schedules TO service_role;
ALTER TABLE public.staff_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff_schedules_read_own_or_manager" ON public.staff_schedules FOR SELECT TO authenticated
  USING (staff_id = auth.uid() OR public.has_min_role(auth.uid(), 'manager'));
CREATE POLICY "staff_schedules_manage_manager" ON public.staff_schedules FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_min_role(auth.uid(), 'manager'));
CREATE INDEX idx_staff_schedules_staff_date ON public.staff_schedules(staff_id, shift_date);
CREATE INDEX idx_staff_schedules_date ON public.staff_schedules(shift_date);
CREATE TRIGGER t_staff_schedules_updated BEFORE UPDATE ON public.staff_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========== STAFF TIME ATTENDANCE ===========
CREATE TABLE IF NOT EXISTS public.staff_time_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES public.staff_schedules(id) ON DELETE SET NULL,
  property_id UUID,
  clock_in TIMESTAMPTZ,
  clock_out TIMESTAMPTZ,
  break_minutes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'present'
    CHECK (status IN ('present','late','absent','partial','missed_clock_out')),
  work_hours NUMERIC(5,2) GENERATED ALWAYS AS (
    CASE WHEN clock_in IS NOT NULL AND clock_out IS NOT NULL
      THEN ROUND(((EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600) - (break_minutes / 60.0))::numeric, 2)
      ELSE 0
    END
  ) STORED,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_time_attendance TO authenticated;
GRANT ALL ON public.staff_time_attendance TO service_role;
ALTER TABLE public.staff_time_attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff_time_attendance_read_own_or_manager" ON public.staff_time_attendance FOR SELECT TO authenticated
  USING (staff_id = auth.uid() OR public.has_min_role(auth.uid(), 'manager'));
CREATE POLICY "staff_time_attendance_manage_manager" ON public.staff_time_attendance FOR ALL TO authenticated
  USING (public.has_min_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_min_role(auth.uid(), 'manager'));
CREATE INDEX idx_staff_attendance_staff_date ON public.staff_time_attendance(staff_id, clock_in);
CREATE TRIGGER t_staff_attendance_updated BEFORE UPDATE ON public.staff_time_attendance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
