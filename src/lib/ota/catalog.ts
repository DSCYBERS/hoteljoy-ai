// Browser-safe OTA catalog helpers — labels, capability metadata, formatting.

export const CAPABILITIES = [
  "pull_reservations",
  "push_inventory",
  "push_rates",
  "push_restrictions",
  "cancellations",
  "modifications",
  "content",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const CAPABILITY_LABEL: Record<Capability, string> = {
  pull_reservations: "Import bookings",
  push_inventory: "Push availability",
  push_rates: "Push rates",
  push_restrictions: "Push restrictions",
  cancellations: "Cancellations",
  modifications: "Modifications",
  content: "Content & photos",
};

export const CATEGORY_LABEL: Record<string, string> = {
  ota: "Online travel agency",
  regional_ota: "Regional OTA",
  travel_agency: "Travel agency / TMC",
  wholesaler: "Wholesaler / bedbank",
  gds: "Global distribution system",
  metasearch: "Metasearch",
  direct: "Direct",
  sandbox: "Sandbox",
  manual: "Manual import",
};

export const AUTH_LABEL: Record<string, string> = {
  none: "No credentials needed",
  api_key: "API key",
  basic: "Username & password",
  oauth2: "OAuth 2.0",
  xml_credentials: "Certified XML credentials",
  manual: "No API — file import",
};

export const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  awaiting_partner_approval: "Awaiting partner approval",
  pending_approval: "Awaiting partner approval",
  awaiting_credentials: "Awaiting credentials",
  authentication_configured: "Authentication configured",
  authentication_verified: "Authentication verified",
  property_mapping_pending: "Property mapping pending",
  room_mapping_pending: "Room mapping pending",
  rate_mapping_pending: "Rate mapping pending",
  tax_configuration_pending: "Tax configuration pending",
  test_sync_pending: "Test sync pending",
  ready_for_activation: "Ready for activation",
  active: "Active",
  connected: "Connected",
  degraded: "Degraded",
  suspended: "Suspended",
  paused: "Paused",
  disconnected: "Disconnected",
  failed: "Failed",
  error: "Failed",
};

export const STATUS_TONE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  awaiting_partner_approval: "bg-amber-500/15 text-amber-600",
  pending_approval: "bg-amber-500/15 text-amber-600",
  awaiting_credentials: "bg-amber-500/15 text-amber-600",
  authentication_configured: "bg-sky-500/15 text-sky-600",
  authentication_verified: "bg-emerald-500/15 text-emerald-600",
  property_mapping_pending: "bg-muted text-muted-foreground",
  room_mapping_pending: "bg-muted text-muted-foreground",
  rate_mapping_pending: "bg-muted text-muted-foreground",
  tax_configuration_pending: "bg-muted text-muted-foreground",
  test_sync_pending: "bg-sky-500/15 text-sky-600",
  ready_for_activation: "bg-emerald-500/15 text-emerald-600",
  active: "bg-emerald-500/15 text-emerald-600",
  connected: "bg-emerald-500/15 text-emerald-600",
  degraded: "bg-amber-500/15 text-amber-600",
  suspended: "bg-sky-500/15 text-sky-600",
  paused: "bg-sky-500/15 text-sky-600",
  disconnected: "bg-muted text-muted-foreground",
  failed: "bg-destructive/15 text-destructive",
  error: "bg-destructive/15 text-destructive",
};

export const RFC4122_UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && RFC4122_UUID_RE.test(value.trim());
}

export const HEALTH_TONE: Record<string, string> = {
  unknown: "bg-muted text-muted-foreground",
  healthy: "bg-emerald-500/15 text-emerald-600",
  degraded: "bg-amber-500/15 text-amber-600",
  down: "bg-destructive/15 text-destructive",
};

export const JOB_KIND_LABEL: Record<string, string> = {
  pull_reservations: "Import bookings",
  push_inventory: "Push availability",
  push_rates: "Push rates",
  validate_credentials: "Validate credentials",
  refresh_token: "Refresh token",
  test_sync: "Test synchronisation",
  check_rate_parity: "Rate parity check",
};

export const RULE_KIND_LABEL: Record<string, string> = {
  base: "Base price",
  seasonal: "Seasonal",
  weekend: "Weekend",
  holiday: "Holiday",
  event: "Event",
  corporate: "Corporate",
  promotional: "Promotional",
  last_minute: "Last minute",
};

export const WIZARD_STEPS = [
  { key: "provider", label: "Provider" },
  { key: "auth", label: "Authentication" },
  { key: "validate", label: "Validation" },
  { key: "property", label: "Property" },
  { key: "rooms", label: "Room mapping" },
  { key: "rates", label: "Rate plans" },
  { key: "tax", label: "Tax" },
  { key: "sync", label: "Sync settings" },
  { key: "test", label: "Test sync" },
  { key: "activate", label: "Activate" },
] as const;

export function inr(n: number | null | undefined) {
  return "₹" + Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function capsOf(capabilities: unknown): Capability[] {
  const c = (capabilities ?? {}) as Record<string, boolean>;
  return CAPABILITIES.filter((k) => c[k]);
}

export const DEFAULT_OTA_PROVIDERS = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "booking-com",
    name: "Booking.com",
    category: "ota",
    logo_text: "BK",
    website: "https://admin.booking.com",
    description: "Official Booking.com Connectivity Hub integration for live availability, rates, and reservations.",
    auth_method: "basic",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: true,
    self_service: true,
    default_commission_pct: 15,
    sort_order: 1,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "expedia",
    name: "Expedia Group",
    category: "ota",
    logo_text: "EX",
    website: "https://www.expediapartnercentral.com",
    description: "Expedia Partner Central and Lodging Supply APIs for multi-brand distribution (Expedia, Hotels.com, Vrbo).",
    auth_method: "basic",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: true,
    self_service: true,
    default_commission_pct: 18,
    sort_order: 2,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "agoda",
    name: "Agoda",
    category: "ota",
    logo_text: "AG",
    website: "https://ycs.agoda.com",
    description: "Agoda YCS Channel Manager connectivity for Asian and global travelers.",
    auth_method: "api_key",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: true,
    self_service: true,
    default_commission_pct: 16,
    sort_order: 3,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    slug: "airbnb",
    name: "Airbnb",
    category: "ota",
    logo_text: "AB",
    website: "https://www.airbnb.com",
    description: "Airbnb vacation rental, villa, and boutique hotel distribution with two-way iCal sync.",
    auth_method: "oauth2",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: false,
    self_service: true,
    default_commission_pct: 14,
    sort_order: 4,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    slug: "makemytrip",
    name: "MakeMyTrip / Goibibo",
    category: "regional_ota",
    logo_text: "MMT",
    website: "https://hotelinbuzz.makemytrip.com",
    description: "Go-MMT direct hotel connectivity across India's largest domestic OTA network.",
    auth_method: "api_key",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: false,
    self_service: true,
    default_commission_pct: 18,
    sort_order: 5,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    slug: "trip-com",
    name: "Trip.com",
    category: "ota",
    logo_text: "TC",
    website: "https://ebooking.trip.com",
    description: "Trip.com & Ctrip Global Partner connectivity reaching international and Chinese guests.",
    auth_method: "api_key",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: true,
    self_service: true,
    default_commission_pct: 15,
    sort_order: 6,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111107",
    slug: "google-hotel",
    name: "Google Hotel Center",
    category: "metasearch",
    logo_text: "GH",
    website: "https://hotelcenter.google.com",
    description: "Direct pricing feed and Free Booking Links (0% commission) on Google Maps & Search.",
    auth_method: "api_key",
    capabilities: { push_inventory: true, push_rates: true },
    requires_certification: false,
    self_service: true,
    default_commission_pct: 0,
    sort_order: 7,
    is_live: true,
  },
  {
    id: "11111111-1111-4111-8111-111111111108",
    slug: "sandbox",
    name: "AI Hotel OS Sandbox",
    category: "sandbox",
    logo_text: "SBX",
    website: "https://hoteljoy.ai",
    description: "Built-in end-to-end distribution simulator for testing ARI push, booking ingestion, and retry recovery.",
    auth_method: "none",
    capabilities: { pull_reservations: true, push_inventory: true, push_rates: true, cancellations: true, modifications: true },
    requires_certification: false,
    self_service: true,
    default_commission_pct: 10,
    sort_order: 8,
    is_live: true,
  },
];

