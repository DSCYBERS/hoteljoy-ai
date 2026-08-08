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
  draft: "Setup incomplete",
  pending_approval: "Awaiting partner approval",
  connected: "Connected",
  paused: "Paused",
  error: "Error",
  disconnected: "Disconnected",
};

export const STATUS_TONE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  pending_approval: "bg-amber-500/15 text-amber-600",
  connected: "bg-emerald-500/15 text-emerald-600",
  paused: "bg-sky-500/15 text-sky-600",
  error: "bg-destructive/15 text-destructive",
  disconnected: "bg-muted text-muted-foreground",
};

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
