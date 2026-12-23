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
