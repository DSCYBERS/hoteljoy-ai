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
  const gap = i.occupancyPct - i.targetOccupancy; // >0 = selling faster than target
  let factor = 1 + (gap / 100) * 0.6 * Math.max(0.2, i.aggressiveness);

  // Last-minute softening when demand is clearly behind target.
  if (i.daysOut <= 7 && gap < -10) factor -= 0.05 * Math.max(0.2, i.aggressiveness);
  // Booking pace momentum.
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
