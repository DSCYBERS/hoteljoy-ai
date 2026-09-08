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