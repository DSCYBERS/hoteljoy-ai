// Server-only connector framework. Every OTA partner is a plugin implementing
// OtaConnector. Adding a certified partner = drop one file into ./plugins
// (named *.plugin.ts, exporting `connector`) — no core code changes required.
import { ConnectorError } from "./connector-types";
import type {
  ConnectorContext,
  ExternalRef,
  InboundBooking,
  InventoryPush,
  OtaConnector,
  PublicRate,
  RatePush,
} from "./connector-types";
import { pluginConnectors } from "./plugins";

export { ConnectorError };
export type { ConnectorContext, ExternalRef, InboundBooking, InventoryPush, OtaConnector, PublicRate, RatePush };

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
  async fetchPublicRates(_ctx, published) {
    // Storefront simulator: ~1 in 8 dates drifts out of parity.
    return published.map<PublicRate>((p) => {
      const drift = Math.random();
      const factor = drift < 0.08 ? 0.9 : drift > 0.94 ? 1.07 : 1;
      return { external_room_code: p.external_room_code, for_date: p.for_date, price: Math.round(p.price * factor) };
    });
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
  async fetchPublicRates(ctx, published) {
    const from = published.reduce((m, p) => (p.for_date < m ? p.for_date : m), published[0]?.for_date ?? "");
    const to = published.reduce((m, p) => (p.for_date > m ? p.for_date : m), published[0]?.for_date ?? "");
    const d = await restCall(ctx, `/properties/${ctx.externalPropertyId}/public-rates?from=${from}&to=${to}`);
    return (d?.rates ?? []).map((r: any) => ({
      external_room_code: String(r.external_room_code ?? r.room_code),
      for_date: String(r.for_date ?? r.date),
      price: Number(r.price ?? 0),
    })) as PublicRate[];
  },
};

// ---------------------------------------------------------------- registry
const REGISTRY: Record<string, OtaConnector> = {
  sandbox: sandboxConnector,
  "manual-import": manualConnector,
  "travel-agency": manualConnector,
  "hotels-com": manualConnector,
  // Auto-discovered plugin partners win over the built-ins above.
  ...pluginConnectors,
};

export function getConnector(slug: string): OtaConnector {
  return REGISTRY[slug] ?? genericRestConnector;
}

export function registeredConnectorSlugs() {
  return Object.keys(REGISTRY);
}
