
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
