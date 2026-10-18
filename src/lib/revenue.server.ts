/** Pure revenue-management math shared by the dashboard, the engine and the UI. */
export type PricePlanInput = {
  base: number;
  current: number;
  occupancyPct: number;
  targetOccupancy: number;
  aggressiveness: number;
  minPrice: number;
  maxPrice: number;
  daysOut: number;
  paceDelta: number;
};

export function recommendPrice(i: PricePlanInput) {
  const gap = i.occupancyPct - i.targetOccupancy;
  let factor = 1 + (gap / 100) * 0.6 * Math.max(0.2, i.aggressiveness);
  if (i.daysOut <= 7 && gap < -10) factor -= 0.05 * Math.max(0.2, i.aggressiveness);
  if (i.paceDelta > 0) factor += Math.min(0.08, i.paceDelta * 0.02);
  if (i.paceDelta < 0) factor -= Math.min(0.08, Math.abs(i.paceDelta) * 0.015);
  const floor = i.minPrice > 0 ? i.minPrice : Math.round(i.base * 0.7);
  const ceil = i.maxPrice > 0 ? i.maxPrice : Math.round(i.base * 1.8);
  const raw = Math.round(i.base * factor);
  const price = Math.max(floor, Math.min(ceil, raw));
  const reasons: string[] = [];
  if (gap > 10) reasons.push(`Occupancy ${Math.round(i.occupancyPct)}% is ${Math.round(gap)} pts above target — room to push rate up`);
  else if (gap < -10) reasons.push(`Occupancy ${Math.round(i.occupancyPct)}% is ${Math.round(-gap)} pts below target — discount to stimulate demand`);
  else reasons.push(`Occupancy ${Math.round(i.occupancyPct)}% is close to the ${i.targetOccupancy}% target — hold rate`);
  if (i.daysOut <= 7 && gap < -10) reasons.push("inside the 7-day window, so unsold nights are perishable");
  if (i.paceDelta > 0) reasons.push(`booking pace up ${i.paceDelta} vs last week`);
  if (i.paceDelta < 0) reasons.push(`booking pace down ${Math.abs(i.paceDelta)} vs last week`);
  if (price !== raw) reasons.push(price === floor ? "clamped to your price floor" : "clamped to your price ceiling");
  return { price, delta: price - i.current, reason: reasons.join("; ") + "." };
}

export function isoDay(offset: number) {
  return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
}

export function nightsBetween(a: string, b: string) {
  return Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));
}

export function channelOf(r: { source?: string | null; booking_type?: string | null }) {
  if (r.source === "direct_web") return "Direct website";
  if (r.source === "ota") return "OTA channel";
  if (r.booking_type === "corporate") return "Corporate";
  if (r.source === "walk_in") return "Walk-in";
  if (r.source === "phone") return "Phone";
  return "Front desk";
}

export async function applyPrice(db: any, userId: string, roomTypeId: string, forDate: string, price: number, mode: string) {
  const name = `Revenue engine ${forDate}`;
  const { data: existing } = await db
    .from("ota_rate_rules")
    .select("id")
    .eq("kind", "promotional")
    .eq("room_type_id", roomTypeId)
    .eq("start_date", forDate)
    .eq("end_date", forDate)
    .maybeSingle();
  const payload = {
    name,
    kind: "promotional",
    room_type_id: roomTypeId,
    connection_id: null,
    start_date: forDate,
    end_date: forDate,
    days_of_week: [],
    adjustment_type: "amount",
    adjustment_value: 0,
    fixed_price: price,
    priority: 90,
    active: true,
    created_by: userId,
  };
  if (existing?.id) await db.from("ota_rate_rules").update(payload).eq("id", existing.id);
  else await db.from("ota_rate_rules").insert(payload);
  return mode;
}

export async function pushRates(db: any, userId: string) {
  const { enqueueJob, processDueJobs } = await import("./ota/sync.server");
  const { data: conns } = await db.from("ota_connections").select("id, sync_settings").eq("status", "connected");
  for (const c of conns ?? []) {
    if ((c.sync_settings as any)?.push_rates === false) continue;
    await enqueueJob(db, c.id, "push_rates", {}, userId);
  }
  await processDueJobs(db, 20);
}

export function applyRules(
  base: number,
  iso: string,
  dow: number,
  advanceDays: number,
  roomTypeId: string | null,
  connectionId: string | null,
  rules: any[],
) {
  let price = base;
  let min_stay: number | null = null;
  let max_stay: number | null = null;
  let stop_sell = false;
  const applicable = rules
    .filter((r) => {
      if (r.room_type_id && r.room_type_id !== roomTypeId) return false;
      if (r.connection_id && r.connection_id !== connectionId) return false;
      if (r.start_date && iso < r.start_date) return false;
      if (r.end_date && iso > r.end_date) return false;
      if ((r.days_of_week ?? []).length > 0 && !r.days_of_week.includes(dow)) return false;
      if (r.min_advance_days != null && advanceDays < r.min_advance_days) return false;
      if (r.max_advance_days != null && advanceDays > r.max_advance_days) return false;
      return true;
    })
    .sort((a, b) => a.priority - b.priority);
  for (const r of applicable) {
    if (r.fixed_price != null) price = Number(r.fixed_price);
    else if (r.adjustment_type === "percent") price = price * (1 + Number(r.adjustment_value) / 100);
    else price = price + Number(r.adjustment_value);
    if (r.min_stay != null) min_stay = r.min_stay;
    if (r.max_stay != null) max_stay = r.max_stay;
    if (r.stop_sell) stop_sell = true;
  }
  return { price: Math.max(0, Math.round(price)), min_stay, max_stay, stop_sell, appliedCount: applicable.length };
}
