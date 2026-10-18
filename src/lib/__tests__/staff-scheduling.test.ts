// Staff scheduling — pure logic unit tests (Phase 6).
// Run with: node --experimental-strip-types src/lib/__tests__/staff-scheduling.test.ts

import assert from "node:assert";
import {
  isValidTime,
  isTimeAfter,
  shiftsOverlap,
  isValidAttendanceStatus,
  isValidScheduleStatus,
} from "../staff-scheduling.functions.ts";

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

// ---- isValidTime ----
t("valid HH:MM times pass", () => {
  assert.ok(isValidTime("09:00"));
  assert.ok(isValidTime("23:59"));
  assert.ok(isValidTime("00:00"));
});
t("invalid times fail", () => {
  assert.ok(!isValidTime("25:00"));
  assert.ok(!isValidTime("09:60"));
  assert.ok(!isValidTime("9:00"));
  assert.ok(!isValidTime(""));
});

// ---- isTimeAfter ----
t("lexicographic time comparison works", () => {
  assert.ok(isTimeAfter("17:00", "09:00"));
  assert.ok(!isTimeAfter("09:00", "17:00"));
  assert.ok(!isTimeAfter("10:00", "10:00"));
});

// ---- shiftsOverlap ----
t("non-overlapping shifts return false", () => {
  assert.ok(!shiftsOverlap("09:00", "12:00", "12:00", "17:00"));
  assert.ok(!shiftsOverlap("12:00", "17:00", "09:00", "12:00"));
  assert.ok(!shiftsOverlap("09:00", "10:00", "11:00", "12:00"));
});
t("overlapping shifts return true", () => {
  assert.ok(shiftsOverlap("09:00", "12:00", "10:00", "11:00"));
  assert.ok(shiftsOverlap("09:00", "12:00", "11:00", "13:00"));
  assert.ok(shiftsOverlap("09:00", "12:00", "08:00", "10:00"));
  assert.ok(shiftsOverlap("09:00", "12:00", "08:00", "13:00"));
  assert.ok(shiftsOverlap("09:00", "12:00", "09:00", "12:00"));
});

// ---- status validators ----
t("valid schedule statuses", () => {
  assert.ok(isValidScheduleStatus("scheduled"));
  assert.ok(isValidScheduleStatus("worked"));
  assert.ok(isValidScheduleStatus("absent"));
  assert.ok(!isValidScheduleStatus("unknown"));
});
t("valid attendance statuses", () => {
  assert.ok(isValidAttendanceStatus("present"));
  assert.ok(isValidAttendanceStatus("late"));
  assert.ok(isValidAttendanceStatus("absent"));
  assert.ok(isValidAttendanceStatus("partial"));
  assert.ok(isValidAttendanceStatus("missed_clock_out"));
  assert.ok(!isValidAttendanceStatus("unknown"));
});

console.log(`\n${passed} test(s) passed`);
