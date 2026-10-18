// HotelJoy AI — deterministic pricing / revenue unit tests.
// Run with: npx tsx src/lib/__tests__/revenue.test.ts
// These functions are pure and require no database.

import assert from "node:assert";
import { recommendPrice, nightsBetween, isoDay, applyRules } from "../revenue.server";

let passed = 0;
function t(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`ok - ${name}`);
  } catch (e) {
    console.error(`FAIL - ${name}: ${(e as Error).message}`);
    process.exitCode = 1;
  }
}

// ---- recommendPrice ----
t("holds price at base when occupancy on target", () => {
  const r = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 70,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 30,
    paceDelta: 0,
  });
  assert.strictEqual(r.price, 10000);
});

t("raises price when occupancy above target", () => {
  const r = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 90,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 30,
    paceDelta: 0,
  });
  assert.ok(r.price > 10000, `expected price above base, got ${r.price}`);
});

t("lowers price when occupancy well below target", () => {
  const r = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 40,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 30,
    paceDelta: 0,
  });
  assert.ok(r.price < 10000, `expected price below base, got ${r.price}`);
});

t("clamps to min price floor", () => {
  const r = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 10,
    targetOccupancy: 70,
    aggressiveness: 3,
    minPrice: 7000,
    maxPrice: 20000,
    daysOut: 30,
    paceDelta: 0,
  });
  assert.strictEqual(r.price, 7000);
});

t("clamps to max price ceiling", () => {
  const r = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 100,
    targetOccupancy: 70,
    aggressiveness: 3,
    minPrice: 0,
    maxPrice: 15000,
    daysOut: 30,
    paceDelta: 0,
  });
  assert.strictEqual(r.price, 15000);
});

t("last-minute softening lowers price when behind target", () => {
  const onTarget = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 50,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 30,
    paceDelta: 0,
  });
  const lastMin = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 50,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 3,
    paceDelta: 0,
  });
  assert.ok(
    lastMin.price <= onTarget.price,
    "last-minute should not raise price when behind target",
  );
});

t("positive booking pace raises price", () => {
  const up = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 70,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 30,
    paceDelta: 10,
  });
  const down = recommendPrice({
    base: 10000,
    current: 10000,
    occupancyPct: 70,
    targetOccupancy: 70,
    aggressiveness: 1,
    minPrice: 0,
    maxPrice: 0,
    daysOut: 30,
    paceDelta: -10,
  });
  assert.ok(up.price >= down.price, "positive pace should not price below negative pace");
});

// ---- nightsBetween ----
t("nightsBetween computes inclusive-exclusive nights", () => {
  assert.strictEqual(nightsBetween("2026-10-01", "2026-10-03"), 2);
  assert.strictEqual(nightsBetween("2026-10-01", "2026-10-01"), 0);
});

// ---- isoDay ----
t("isoDay returns YYYY-MM-DD", () => {
  const d = isoDay(0);
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(d), `invalid iso day: ${d}`);
});

// ---- applyRules ----
t("applyRules returns base price when no rules apply", () => {
  const r = applyRules(10000, "2026-10-01", 4, 5, "rt-1", null, []);
  assert.strictEqual(r.price, 10000);
});

t("applyRules percent adjustment", () => {
  const r = applyRules(10000, "2026-10-01", 4, 5, "rt-1", null, [
    {
      kind: "promotional",
      adjustment_type: "percent",
      adjustment_value: 20,
      min_stay: null,
      max_stay: null,
      stop_sell: false,
      priority: 10,
      room_type_id: null,
      connection_id: null,
      start_date: null,
      end_date: null,
      days_of_week: [],
      min_advance_days: null,
      max_advance_days: null,
      fixed_price: null,
    } as any,
  ]);
  assert.strictEqual(r.price, 12000);
});

t("applyRules fixed price overrides", () => {
  const r = applyRules(10000, "2026-10-01", 4, 5, "rt-1", null, [
    {
      kind: "promotional",
      adjustment_type: "amount",
      adjustment_value: 0,
      min_stay: null,
      max_stay: null,
      stop_sell: false,
      priority: 10,
      room_type_id: null,
      connection_id: null,
      start_date: null,
      end_date: null,
      days_of_week: [],
      min_advance_days: null,
      max_advance_days: null,
      fixed_price: 15000,
    } as any,
  ]);
  assert.strictEqual(r.price, 15000);
});

t("applyRules stop_sell", () => {
  const r = applyRules(10000, "2026-10-01", 4, 5, "rt-1", null, [
    {
      kind: "promotional",
      adjustment_type: "amount",
      adjustment_value: 0,
      min_stay: null,
      max_stay: null,
      stop_sell: true,
      priority: 10,
      room_type_id: null,
      connection_id: null,
      start_date: null,
      end_date: null,
      days_of_week: [],
      min_advance_days: null,
      max_advance_days: null,
      fixed_price: null,
    } as any,
  ]);
  assert.strictEqual(r.stop_sell, true);
});

t("applyRules day-of-week filter", () => {
  const mon = applyRules(10000, "2026-10-05", 1, 5, "rt-1", null, [
    {
      kind: "promotional",
      adjustment_type: "percent",
      adjustment_value: 10,
      min_stay: null,
      max_stay: null,
      stop_sell: false,
      priority: 10,
      room_type_id: null,
      connection_id: null,
      start_date: null,
      end_date: null,
      days_of_week: [2],
      min_advance_days: null,
      max_advance_days: null,
      fixed_price: null,
    } as any,
  ]);
  assert.strictEqual(mon.price, 10000, "rule for Tuesday should not apply on Monday");
});

console.log(`\n${passed} test(s) passed`);
