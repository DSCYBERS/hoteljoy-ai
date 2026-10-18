/** Pure helpers for the market-intelligence (city events) module. */

export type DemandLevel = "low" | "moderate" | "high" | "extreme";

export const EVENT_CATEGORIES = [
  "concert",
  "sports",
  "conference",
  "exhibition",
  "festival",
  "wedding_season",
  "religious",
  "political",
  "public_holiday",
  "other",
] as const;

export function demandLevelFromScore(score: number): DemandLevel {
  if (score >= 85) return "extreme";
  if (score >= 65) return "high";
  if (score >= 40) return "moderate";
  return "low";
}

/** Suggested rate multiplier derived from impact score and forward occupancy. */
export function multiplierFor(score: number, onBooksOccupancyPct: number) {
  // Impact drives the ceiling; already-tight occupancy justifies pushing further.
  const base = 1 + (Math.max(0, Math.min(100, score)) / 100) * 0.45; // up to +45%
  const tightness = onBooksOccupancyPct >= 80 ? 0.15 : onBooksOccupancyPct >= 60 ? 0.08 : 0;
  return Number(Math.min(2.0, base + tightness).toFixed(2));
}

export function datesInRange(start: string, end: string, cap = 45) {
  const out: string[] = [];
  const s = new Date(`${start}T00:00:00Z`).getTime();
  const e = new Date(`${end}T00:00:00Z`).getTime();
  for (let t = s; t <= e && out.length < cap; t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out.length ? out : [start];
}

/** Extract the first JSON array/object from a model response. */
export function parseJsonLoose<T>(text: string): T | null {
  const cleaned = text
    .replace(/```json/gi, "```")
    .split("```")
    .join("\n");
  const first = cleaned.search(/[[{]/);
  if (first < 0) return null;
  for (let end = cleaned.length; end > first; end--) {
    const slice = cleaned.slice(first, end);
    try {
      return JSON.parse(slice) as T;
    } catch {
      /* keep shrinking */
    }
  }
  return null;
}
