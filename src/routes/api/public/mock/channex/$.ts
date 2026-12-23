import { createFileRoute } from "@tanstack/react-router";

/**
 * Local stand-in for a Channex-compatible channel manager API.
 * It exists so the real `channel-manager` connector can be exercised end to end
 * (auth header, JSON:API shapes, availability/restriction pushes, booking pull)
 * before production credentials are issued. Point the connection's base URL at
 * <site>/api/public/mock/channex and use API key "mock-key".
 *
 * Read-only + in-memory: it stores nothing in the database.
 */

const API_KEY = "mock-key";

type Cell = { rate?: number; min_stay_arrival?: number; max_stay?: number };
const state = {
  availability: new Map<string, number>(), // `${roomTypeId}|${date}` -> units
  restrictions: new Map<string, Cell>(), // `${ratePlanId}|${date}` -> cell
};

const PROPERTIES = [{ id: "mock-prop-1", title: "Mock Property (your hotel)" }];
const ROOM_TYPES = [
  { id: "mock-rt-deluxe", title: "Deluxe Room" },
  { id: "mock-rt-suite", title: "Suite" },
  { id: "mock-rt-standard", title: "Standard Room" },
];
const RATE_PLANS = [
  { id: "mock-rp-bar", title: "Best Available Rate" },
  { id: "mock-rp-bb", title: "Room + Breakfast" },
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
function list(items: { id: string; title: string }[], type: string) {
  return json({ data: items.map((i) => ({ id: i.id, type, attributes: { id: i.id, title: i.title } })) });
}
function day(offset: number) {
  return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
}
function eachDate(from: string, to: string) {
  const out: string[] = [];
  for (let t = Date.parse(from + "T00:00:00Z"); t <= Date.parse(to + "T00:00:00Z"); t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

function bookings() {
  const inOffset = 3 + (new Date().getUTCDate() % 12);
  return [
    {
      id: "mock-bk-1",
      type: "booking",
      attributes: {
        unique_id: `MOCK-${day(0).replace(/-/g, "")}-1`,
        ota_reservation_code: "MOCKOTA-1",
        status: "new",
        ota_name: "Booking.com (via channel manager)",
        arrival_date: day(inOffset),
        departure_date: day(inOffset + 2),
        currency: "INR",
        amount: 9400,
        customer: { name: "Aarav", surname: "Sharma", mail: "aarav.mock@example.com", phone: "+919812345678" },
        rooms: [{ room_type_id: "mock-rt-deluxe", occupancy: { adults: 2, children: 0 }, amount: 9400 }],
      },
    },
  ];
}

const handler = async ({ request, params }: { request: Request; params: Record<string, string> }) => {
  if (process.env.NODE_ENV === "production") {
    return json({ errors: { title: "Mock channel-manager API is disabled in production." } }, 404);
  }
  if (request.headers.get("user-api-key") !== API_KEY) {
    return json({ errors: { title: "Invalid API key" } }, 401);
  }
  const path = "/" + String(params["_splat"] ?? "").replace(/^\/+/, "");

  if (request.method === "GET") {
    if (path.startsWith("/properties")) return list(PROPERTIES, "property");
    if (path.startsWith("/room_types")) return list(ROOM_TYPES, "room_type");
    if (path.startsWith("/rate_plans")) return list(RATE_PLANS, "rate_plan");
    if (path.startsWith("/bookings")) return json({ data: bookings() });
    if (path.startsWith("/restrictions")) {
      const out: Record<string, Record<string, Cell>> = {};
      for (const [key, cell] of state.restrictions) {
        const [plan, date] = key.split("|") as [string, string];
        (out[plan] ??= {})[date] = cell;
      }
      return json({ data: out });
    }
    if (path.startsWith("/availability")) {
      const out: Record<string, Record<string, number>> = {};
      for (const [key, units] of state.availability) {
        const [rt, date] = key.split("|") as [string, string];
        (out[rt] ??= {})[date] = units;
      }
      return json({ data: out });
    }
  }

  if (request.method === "POST") {
    const body = (await request.json().catch(() => ({}))) as { values?: any[] };
    const values = Array.isArray(body.values) ? body.values : [];
    if (!values.length) return json({ errors: { title: "values must be a non-empty array" } }, 422);

    if (path.startsWith("/availability")) {
      for (const v of values) {
        if (!v?.room_type_id || !v?.date_from || !v?.date_to) return json({ errors: { title: "room_type_id, date_from and date_to are required" } }, 422);
        for (const d of eachDate(v.date_from, v.date_to)) state.availability.set(`${v.room_type_id}|${d}`, Number(v.availability ?? 0));
      }
      return json({ meta: { message: "Availability updated" } });
    }
    if (path.startsWith("/restrictions")) {
      for (const v of values) {
        if (!v?.rate_plan_id || !v?.date_from || !v?.date_to) return json({ errors: { title: "rate_plan_id, date_from and date_to are required" } }, 422);
        for (const d of eachDate(v.date_from, v.date_to)) {
          state.restrictions.set(`${v.rate_plan_id}|${d}`, {
            ...(v.rate != null ? { rate: Number(v.rate) } : {}),
            ...(v.min_stay_arrival != null ? { min_stay_arrival: Number(v.min_stay_arrival) } : {}),
            ...(v.max_stay != null ? { max_stay: Number(v.max_stay) } : {}),
          });
        }
      }
      return json({ meta: { message: "Rates and restrictions updated" } });
    }
  }

  return json({ errors: { title: `Unsupported ${request.method} ${path}` } }, 404);
};

export const Route = createFileRoute("/api/public/mock/channex/$")({
  server: { handlers: { GET: handler, POST: handler, PUT: handler } },
});
