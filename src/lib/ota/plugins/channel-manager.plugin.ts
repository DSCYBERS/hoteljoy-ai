// Real, live channel-manager connector (Channex-compatible JSON:API).
// One connection here distributes rates + availability to every OTA the channel
// manager is wired to, and pulls their bookings back in.
//
// Credentials (collected by the connect wizard, auth_method = api_key):
//   base_url : e.g. https://staging.channex.io/api/v1  (or the local mock:
//              <site>/api/public/mock/channex)
//   api_key  : the channel manager "user API key"
//
// Everything below performs genuine HTTP calls — no simulation.
import { ConnectorError, type OtaConnector } from "../connector-types";
import type { ConnectorContext, ExternalRef, InboundBooking, InventoryPush, PublicRate, RatePush } from "../connector-types";

type JsonApiItem = { id: string; type?: string; attributes?: Record<string, any> };
type JsonApiList = { data?: JsonApiItem[]; errors?: any };

function base(ctx: ConnectorContext) {
  const url = ctx.credentials["base_url"];
  if (!url) throw new ConnectorError("NO_BASE_URL", "No channel manager API URL saved for this connection.", false);
  return url.replace(/\/+$/, "");
}

function headers(ctx: ConnectorContext) {
  const key = ctx.credentials["api_key"];
  if (!key) throw new ConnectorError("NO_API_KEY", "No channel manager API key saved for this connection.", false);
  return { "Content-Type": "application/json", Accept: "application/json", "user-api-key": key };
}

async function call<T = JsonApiList>(ctx: ConnectorContext, path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${base(ctx)}${path}`, { ...init, headers: headers(ctx) });
  } catch (e) {
    throw new ConnectorError("NETWORK", `Could not reach the channel manager: ${(e as Error).message}`, true);
  }
  const text = await res.text();
  if (res.status === 401 || res.status === 403) {
    throw new ConnectorError("AUTH", `The channel manager rejected the API key (HTTP ${res.status}). Update the credentials for this connection.`, false);
  }
  if (res.status === 404) throw new ConnectorError("NOT_FOUND", `Endpoint or property not found (HTTP 404) at ${path}.`, false);
  if (res.status === 422) throw new ConnectorError("INVALID", `The channel manager refused the data: ${text.slice(0, 400)}`, false);
  if (res.status === 429) throw new ConnectorError("RATE_LIMIT", "Channel manager rate limit reached — retry scheduled.", true);
  if (!res.ok) throw new ConnectorError(`HTTP_${res.status}`, `Channel manager returned HTTP ${res.status}: ${text.slice(0, 300)}`, res.status >= 500);
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ConnectorError("BAD_JSON", "Channel manager returned a response that was not valid JSON.", true);
  }
}

function propertyId(ctx: ConnectorContext) {
  if (!ctx.externalPropertyId) {
    throw new ConnectorError("NO_PROPERTY", "No channel manager property selected yet — finish the property step of the wizard.", false);
  }
  return ctx.externalPropertyId;
}

function refs(list: JsonApiList, ...nameKeys: string[]): ExternalRef[] {
  return (list.data ?? []).map((d) => {
    const a = d.attributes ?? {};
    const name = nameKeys.map((k) => a[k]).find((v) => typeof v === "string" && v) ?? d.id;
    return { code: String(a["id"] ?? d.id), name: String(name) };
  });
}

/** Collapse per-date pushes into the contiguous ranges the API expects. */
function ranges<T extends { for_date: string }>(items: T[], keyOf: (i: T) => string, valueOf: (i: T) => string) {
  const groups = new Map<string, T[]>();
  for (const i of items) {
    const k = `${keyOf(i)}|${valueOf(i)}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(i);
  }
  const out: { items: T[]; from: string; to: string }[] = [];
  for (const rows of groups.values()) {
    rows.sort((a, b) => a.for_date.localeCompare(b.for_date));
    let start = 0;
    for (let i = 1; i <= rows.length; i++) {
      const prev = new Date(rows[i - 1]!.for_date + "T00:00:00Z").getTime();
      const cur = i < rows.length ? new Date(rows[i]!.for_date + "T00:00:00Z").getTime() : -1;
      if (cur !== prev + 86400000) {
        out.push({ items: rows.slice(start, i), from: rows[start]!.for_date, to: rows[i - 1]!.for_date });
        start = i;
      }
    }
  }
  return out;
}

function statusOf(raw: string | undefined): InboundBooking["external_status"] {
  const s = (raw ?? "new").toLowerCase();
  if (s.includes("cancel")) return "cancelled";
  if (s.includes("modif")) return "modified";
  return "new";
}

export const connector: OtaConnector = {
  slug: "channel-manager",

  async validate(ctx) {
    const list = await call(ctx, "/properties");
    const count = (list.data ?? []).length;
    return {
      ok: true,
      message: count
        ? `Connected. The channel manager returned ${count} propert${count === 1 ? "y" : "ies"} for this API key.`
        : "API key accepted, but no properties are attached to it yet — add your hotel in the channel manager first.",
    };
  },

  async fetchProperties(ctx) {
    return refs(await call(ctx, "/properties"), "title", "name");
  },

  async fetchRooms(ctx) {
    return refs(await call(ctx, `/room_types?filter[property_id]=${encodeURIComponent(propertyId(ctx))}`), "title", "name");
  },

  async fetchRatePlans(ctx) {
    return refs(await call(ctx, `/rate_plans?filter[property_id]=${encodeURIComponent(propertyId(ctx))}`), "title", "name");
  },

  async pullReservations(ctx) {
    const since = new Date(Date.now() - 2 * 86400000).toISOString();
    const list = await call(
      ctx,
      `/bookings?filter[property_id]=${encodeURIComponent(propertyId(ctx))}&filter[modified_at][gte]=${encodeURIComponent(since)}&order[inserted_at]=desc&pagination[limit]=100`,
    );
    const out: InboundBooking[] = [];
    for (const row of list.data ?? []) {
      const a = row.attributes ?? {};
      const room = (a["rooms"] ?? [])[0] ?? {};
      const cust = a["customer"] ?? {};
      const id = String(a["unique_id"] ?? a["ota_reservation_code"] ?? row.id);
      if (!id) continue;
      const name = [cust["name"], cust["surname"]].filter(Boolean).join(" ").trim();
      out.push({
        external_booking_id: id,
        external_status: statusOf(a["status"]),
        guest_name: name || "OTA guest",
        guest_email: cust["mail"] ?? cust["email"] ?? null,
        guest_phone: cust["phone"] ?? null,
        check_in: String(a["arrival_date"] ?? room["checkin_date"] ?? "").slice(0, 10),
        check_out: String(a["departure_date"] ?? room["checkout_date"] ?? "").slice(0, 10),
        rooms_count: Number(a["rooms"]?.length ?? 1) || 1,
        adults: Number(room["occupancy"]?.adults ?? a["occupancy"]?.adults ?? 2) || 2,
        children: Number(room["occupancy"]?.children ?? a["occupancy"]?.children ?? 0) || 0,
        external_room_code: room["room_type_id"] ? String(room["room_type_id"]) : null,
        gross_amount: Number(a["amount"] ?? room["amount"] ?? 0),
        currency: String(a["currency"] ?? "INR"),
        raw: { source: "channel-manager", ota_name: a["ota_name"] ?? null, id: row.id },
      });
    }
    return out.filter((b) => b.check_in && b.check_out);
  },

  async pushInventory(ctx, items: InventoryPush[]) {
    if (!items.length) return { accepted: 0 };
    const pid = propertyId(ctx);
    const values = ranges(items, (i) => i.external_room_code, (i) => `${i.available}|${i.stop_sell}|${i.closed_to_arrival}`).map((g) => {
      const first = g.items[0]!;
      return {
        property_id: pid,
        room_type_id: first.external_room_code,
        date_from: g.from,
        date_to: g.to,
        availability: Math.max(0, Number(first.stop_sell ? 0 : first.available)),
      };
    });
    await call(ctx, "/availability", { method: "POST", body: JSON.stringify({ values }) });
    return { accepted: items.length };
  },

  async pushRates(ctx, items: RatePush[]) {
    if (!items.length) return { accepted: 0 };
    const pid = propertyId(ctx);
    const values = ranges(
      items,
      (i) => `${i.external_room_code}::${i.external_rate_plan_code}`,
      (i) => `${i.price}|${i.min_stay ?? ""}|${i.max_stay ?? ""}`,
    ).map((g) => {
      const first = g.items[0]!;
      const v: Record<string, unknown> = {
        property_id: pid,
        rate_plan_id: first.external_rate_plan_code,
        room_type_id: first.external_room_code,
        date_from: g.from,
        date_to: g.to,
        rate: Math.round(Number(first.price)),
      };
      if (first.min_stay) v["min_stay_arrival"] = first.min_stay;
      if (first.max_stay) v["max_stay"] = first.max_stay;
      return v;
    });
    await call(ctx, "/restrictions", { method: "POST", body: JSON.stringify({ values }) });
    return { accepted: items.length };
  },

  /** Reads back what the channel manager is actually distributing — feeds the parity monitor. */
  async fetchPublicRates(ctx, published) {
    if (!published.length) return [];
    const dates = published.map((p) => p.for_date).sort();
    const from = dates[0]!;
    const to = dates[dates.length - 1]!;
    const res = await call<{ data?: Record<string, any> }>(
      ctx,
      `/restrictions?filter[property_id]=${encodeURIComponent(propertyId(ctx))}&filter[date][gte]=${from}&filter[date][lte]=${to}&filter[restrictions]=rate`,
    );
    // Channex shape: data[rate_plan_id][date] = { rate: n }
    const byPlanDate = res.data ?? {};
    const out: PublicRate[] = [];
    for (const p of published) {
      const plan = byPlanDate[p.external_rate_plan_code] ?? {};
      const cell = plan[p.for_date];
      const price = Number(cell?.rate ?? cell ?? NaN);
      if (Number.isFinite(price)) out.push({ external_room_code: p.external_room_code, for_date: p.for_date, price });
    }
    return out;
  },
};
