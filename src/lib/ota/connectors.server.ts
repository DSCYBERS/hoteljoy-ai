// Server-only connector framework. Every OTA partner is a plugin implementing
// OtaConnector. Adding a certified partner = add a file here + register it below.
// No core code changes are required.

export type InboundBooking = {
  external_booking_id: string;
  external_status: "new" | "modified" | "cancelled";
  guest_name: string;
  guest_email?: string | null;
  guest_phone?: string | null;
  check_in: string;
  check_out: string;
  rooms_count?: number;
  adults?: number;
  children?: number;
  external_room_code?: string | null;
  gross_amount: number;
  currency?: string;
  raw?: Record<string, unknown>;
};

export type ConnectorContext = {
  connectionId: string;
  credentials: Record<string, string>;
  externalPropertyId: string | null;
  commissionPct: number;
  /** External booking ids already stored, used by simulators to modify/cancel. */
  knownBookingIds: string[];
};

export type InventoryPush = {
  external_room_code: string;
  for_date: string;
  available: number;
  stop_sell: boolean;
  closed_to_arrival: boolean;
};

export type RatePush = {
  external_room_code: string;
  external_rate_plan_code: string;
  for_date: string;
  price: number;
  min_stay?: number | null;
  max_stay?: number | null;
};

export type ExternalRef = { code: string; name: string };

export interface OtaConnector {
  slug: string;
  validate(ctx: ConnectorContext): Promise<{ ok: boolean; message: string }>;
  fetchProperties(ctx: ConnectorContext): Promise<ExternalRef[]>;
  fetchRooms(ctx: ConnectorContext): Promise<ExternalRef[]>;
  fetchRatePlans(ctx: ConnectorContext): Promise<ExternalRef[]>;
  pullReservations(ctx: ConnectorContext): Promise<InboundBooking[]>;
  pushInventory(ctx: ConnectorContext, items: InventoryPush[]): Promise<{ accepted: number }>;
  pushRates(ctx: ConnectorContext, items: RatePush[]): Promise<{ accepted: number }>;
}

export class ConnectorError extends Error {
  code: string;
  retryable: boolean;
  constructor(code: string, message: string, retryable = true) {
    super(message);
    this.code = code;
    this.retryable = retryable;
  }
}

// ---------------------------------------------------------------- sandbox
const FIRST = ["Aarav", "Diya", "Rohan", "Meera", "Kabir", "Ananya", "Vikram", "Isha", "Arjun", "Neha", "Liam", "Sofia"];
const LAST = ["Sharma", "Iyer", "Kapoor", "Nair", "Bose", "Reddy", "Mehta", "Khan", "Silva", "Novak"];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}
function addDays(base: Date, n: number) {
  return new Date(base.getTime() + n * 86400000).toISOString().slice(0, 10);
}

export const sandboxConnector: OtaConnector = {
  slug: "sandbox",
  async validate() {
    return { ok: true, message: "Sandbox channel reachable. No credentials required." };
  },
  async fetchProperties() {
    return [{ code: "SBX-PROP-1", name: "Sandbox Property (your hotel)" }];
  },
  async fetchRooms() {
    return [
      { code: "SBX-DLX", name: "Deluxe Room" },
      { code: "SBX-STE", name: "Suite" },
      { code: "SBX-STD", name: "Standard Room" },
    ];
  },
  async fetchRatePlans() {
    return [
      { code: "SBX-BAR", name: "Best Available Rate" },
      { code: "SBX-BB", name: "Room + Breakfast" },
      { code: "SBX-NR", name: "Non-refundable" },
    ];
  },
  async pullReservations(ctx) {
    // Realistic failure so retry/backoff and alerting are exercised.
    if (Math.random() < 0.08) {
      throw new ConnectorError("SBX_502", "Partner returned HTTP 502 (upstream temporarily unavailable).", true);
    }
    const out: InboundBooking[] = [];
    const today = new Date();
    const newCount = Math.random() < 0.35 ? 0 : 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < newCount; i++) {
      const inOffset = 1 + Math.floor(Math.random() * 30);
      const nights = 1 + Math.floor(Math.random() * 4);
      const nightly = 2800 + Math.floor(Math.random() * 6000);
      out.push({
        external_booking_id: `SBX-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 9999)}`,
        external_status: "new",
        guest_name: `${pick(FIRST)} ${pick(LAST)}`,
        guest_email: `guest${Math.floor(Math.random() * 99999)}@example.com`,
        guest_phone: `+9198${Math.floor(10000000 + Math.random() * 89999999)}`,
        check_in: addDays(today, inOffset),
        check_out: addDays(today, inOffset + nights),
        rooms_count: 1,
        adults: 1 + Math.floor(Math.random() * 2),
        children: Math.random() < 0.2 ? 1 : 0,
        external_room_code: pick(["SBX-DLX", "SBX-STE", "SBX-STD"]),
        gross_amount: nightly * nights,
        currency: "INR",
        raw: { source: "sandbox", nights, nightly },
      });
    }
    // Occasionally modify or cancel something we already have.
    if (ctx.knownBookingIds.length > 0 && Math.random() < 0.3) {
      const id = pick(ctx.knownBookingIds);
      const cancel = Math.random() < 0.45;
      const inOffset = 2 + Math.floor(Math.random() * 20);
      out.push({
        external_booking_id: id,
        external_status: cancel ? "cancelled" : "modified",
        guest_name: "(existing guest)",
        check_in: addDays(today, inOffset),
        check_out: addDays(today, inOffset + 2),
        gross_amount: cancel ? 0 : 3200 + Math.floor(Math.random() * 7000),
        raw: { source: "sandbox", change: cancel ? "cancellation" : "modification" },
      });
    }
    return out;
  },
  async pushInventory(_ctx, items) {
    if (Math.random() < 0.05) throw new ConnectorError("SBX_429", "Rate limit exceeded — retry scheduled.", true);
    return { accepted: items.length };
  },
  async pushRates(_ctx, items) {
    if (Math.random() < 0.05) throw new ConnectorError("SBX_429", "Rate limit exceeded — retry scheduled.", true);
    return { accepted: items.length };
  },
};

// ---------------------------------------------------------------- manual
export const manualConnector: OtaConnector = {
  slug: "manual-import",
  async validate() {
    return { ok: true, message: "Manual channel ready. Use “Import bookings” to paste a JSON or CSV export." };
  },
  async fetchProperties() {
    return [{ code: "MANUAL", name: "Manual channel" }];
  },
  async fetchRooms() {
    return [];
  },
  async fetchRatePlans() {
    return [];
  },
  async pullReservations() {
    return []; // bookings arrive through the import endpoint
  },
  async pushInventory() {
    throw new ConnectorError("UNSUPPORTED", "This partner has no API — availability must be updated on their extranet.", false);
  },
  async pushRates() {
    throw new ConnectorError("UNSUPPORTED", "This partner has no API — rates must be updated on their extranet.", false);
  },
};

// ---------------------------------------------------------------- generic REST
// Used by regional OTAs and by certified partners once credentials are issued.
// It performs real HTTP calls against the base URL supplied in the wizard.
function restBase(ctx: ConnectorContext) {
  const base = ctx.credentials["base_url"];
  if (!base) throw new ConnectorError("NO_BASE_URL", "No API base URL configured for this partner.", false);
  return base.replace(/\/$/, "");
}
function restHeaders(ctx: ConnectorContext) {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (ctx.credentials["api_key"]) h["Authorization"] = `Bearer ${ctx.credentials["api_key"]}`;
  if (ctx.credentials["username"] && ctx.credentials["password"]) {
    h["Authorization"] = `Basic ${Buffer.from(`${ctx.credentials["username"]}:${ctx.credentials["password"]}`).toString("base64")}`;
  }
  return h;
}
async function restCall(ctx: ConnectorContext, path: string, init?: RequestInit) {
  const res = await fetch(`${restBase(ctx)}${path}`, { ...init, headers: restHeaders(ctx) });
  if (res.status === 401 || res.status === 403) {
    throw new ConnectorError("AUTH", `Partner rejected the credentials (HTTP ${res.status}). Refresh them in the connection settings.`, false);
  }
  if (res.status === 429) throw new ConnectorError("RATE_LIMIT", "Partner rate limit hit — retry scheduled.", true);
  if (!res.ok) throw new ConnectorError(`HTTP_${res.status}`, `Partner returned HTTP ${res.status}.`, res.status >= 500);
  return (await res.json()) as any;
}

export const genericRestConnector: OtaConnector = {
  slug: "generic-rest",
  async validate(ctx) {
    await restCall(ctx, "/ping");
    return { ok: true, message: "Credentials accepted by the partner." };
  },
  async fetchProperties(ctx) {
    const d = await restCall(ctx, "/properties");
    return (d?.properties ?? []).map((p: any) => ({ code: String(p.id), name: String(p.name) }));
  },
  async fetchRooms(ctx) {
    const d = await restCall(ctx, `/properties/${ctx.externalPropertyId}/rooms`);
    return (d?.rooms ?? []).map((p: any) => ({ code: String(p.code), name: String(p.name) }));
  },
  async fetchRatePlans(ctx) {
    const d = await restCall(ctx, `/properties/${ctx.externalPropertyId}/rate-plans`);
    return (d?.rate_plans ?? []).map((p: any) => ({ code: String(p.code), name: String(p.name) }));
  },
  async pullReservations(ctx) {
    const d = await restCall(ctx, `/properties/${ctx.externalPropertyId}/reservations?since=24h`);
    return (d?.reservations ?? []) as InboundBooking[];
  },
  async pushInventory(ctx, items) {
    await restCall(ctx, `/properties/${ctx.externalPropertyId}/inventory`, { method: "POST", body: JSON.stringify({ items }) });
    return { accepted: items.length };
  },
  async pushRates(ctx, items) {
    await restCall(ctx, `/properties/${ctx.externalPropertyId}/rates`, { method: "POST", body: JSON.stringify({ items }) });
    return { accepted: items.length };
  },
};

// ---------------------------------------------------------------- registry
const REGISTRY: Record<string, OtaConnector> = {
  sandbox: sandboxConnector,
  "manual-import": manualConnector,
  "travel-agency": manualConnector,
  "hotels-com": manualConnector,
};

export function getConnector(slug: string): OtaConnector {
  return REGISTRY[slug] ?? genericRestConnector;
}
