// Plugin-isolation proof: a complete OTA partner implemented in a single file.
// It is discovered by src/lib/ota/plugins/index.ts and needs no core edits.
import { ConnectorError, type OtaConnector, type InboundBooking, type PublicRate } from "../connector-types";

const ROOMS = [
  { code: "DEMO-CLASSIC", name: "Demo Classic" },
  { code: "DEMO-PREMIUM", name: "Demo Premium" },
];
const PLANS = [
  { code: "DEMO-BAR", name: "Demo Best Available Rate" },
  { code: "DEMO-ADV", name: "Demo Advance Purchase" },
];

function day(offset: number) {
  return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
}

/** Deterministic pseudo-random so parity results are stable per date. */
function seeded(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = (h ^ key.charCodeAt(i)) * 16777619;
  return Math.abs(h % 1000) / 1000;
}

export const connector: OtaConnector = {
  slug: "demo-partner",

  async validate() {
    return { ok: true, message: "Demo Partner reachable (plugin connector, no credentials needed)." };
  },
  async fetchProperties() {
    return [{ code: "DEMO-PROP", name: "Demo Partner listing (your hotel)" }];
  },
  async fetchRooms() {
    return ROOMS;
  },
  async fetchRatePlans() {
    return PLANS;
  },
  async pullReservations(ctx) {
    const out: InboundBooking[] = [];
    if (seeded(`${ctx.connectionId}-${day(0)}-book`) < 0.5) {
      const inOffset = 2 + Math.floor(Math.random() * 20);
      const nights = 1 + Math.floor(Math.random() * 3);
      const nightly = 3200 + Math.floor(Math.random() * 4000);
      out.push({
        external_booking_id: `DEMO-${Date.now().toString(36).toUpperCase()}`,
        external_status: "new",
        guest_name: "Demo Traveller",
        guest_email: `demo${Math.floor(Math.random() * 99999)}@example.com`,
        check_in: day(inOffset),
        check_out: day(inOffset + nights),
        rooms_count: 1,
        adults: 2,
        children: 0,
        external_room_code: ROOMS[Math.floor(Math.random() * ROOMS.length)]!.code,
        gross_amount: nightly * nights,
        currency: "INR",
        raw: { source: "demo-partner-plugin", nights, nightly },
      });
    }
    return out;
  },
  async pushInventory(_ctx, items) {
    if (items.length > 5000) throw new ConnectorError("PAYLOAD", "Demo Partner accepts at most 5000 rows per push.", false);
    return { accepted: items.length };
  },
  async pushRates(_ctx, items) {
    return { accepted: items.length };
  },
  async fetchPublicRates(ctx, published) {
    // Simulates the storefront: usually parity-correct, occasionally undercut.
    return published.map<PublicRate>((p) => {
      const r = seeded(`${ctx.connectionId}-${p.external_room_code}-${p.for_date}`);
      const factor = r < 0.12 ? 0.92 : r > 0.94 ? 1.06 : 1;
      return { external_room_code: p.external_room_code, for_date: p.for_date, price: Math.round(p.price * factor) };
    });
  },
};
