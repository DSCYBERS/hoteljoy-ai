// Staff scheduling & time attendance (Phase 6).
// Production-hardened: authorization scoping, overlap prevention, double-clock guards,
// idempotency, and audit logging on every mutation.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { ROLE_RANK, ROLE_LABEL } from "./roles";

const MIN_ROLE = ROLE_RANK.general_manager;

async function requireManager(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r: any) => r.role as string);
  const max = roles.reduce((m: number, r: string) => Math.max(m, ROLE_RANK[r as keyof typeof ROLE_RANK] ?? 0), 0);
  if (max < MIN_ROLE) throw new Error("Forbidden");
  return max;
}

async function getMaxRole(supabase: any, userId: string): Promise<number> {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r: any) => r.role as string);
  return roles.reduce((m: number, r: string) => Math.max(m, ROLE_RANK[r as keyof typeof ROLE_RANK] ?? 0), 0);
}

const uuid = z.string().uuid();
const statusEnum = z.enum(["scheduled", "worked", "absent", "cancelled", "late"]);
const attendanceStatusEnum = z.enum(["present", "late", "absent", "partial", "missed_clock_out"]);

// Validate ISO time HH:MM
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Invalid time (HH:MM)");

// Pure helpers (testable without a database).
export function isValidTime(value: string) {
  return hhmm.safeParse(value).success;
}

export function isTimeAfter(a: string, b: string) {
  return a > b; // HH:MM lexicographic == chronological
}

export function shiftsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
) {
  return aStart < bEnd && aEnd > bStart;
}

export function isValidAttendanceStatus(value: string) {
  return attendanceStatusEnum.safeParse(value).success;
}

export function isValidScheduleStatus(value: string) {
  return statusEnum.safeParse(value).success;
}

export const listSchedules = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      staffId: uuid.optional(),
      from: z.string().datetime().or(z.string().date()).optional(),
      to: z.string().datetime().or(z.string().date()).optional(),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const maxRank = await getMaxRole(supabase, userId);
    const isManager = maxRank >= MIN_ROLE;

    let q = (supabase as any)
      .from("staff_schedules")
      .select("*, staff:staff_id(full_name, email)")
      .order("shift_date", { ascending: true });

    // Non-managers only see their own schedules.
    if (!isManager) q = q.eq("staff_id", userId);
    else if (data.staffId) q = q.eq("staff_id", data.staffId);

    if (data.from) q = q.gte("shift_date", data.from);
    if (data.to) q = q.lte("shift_date", data.to);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const upsertSchedule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      staffId: uuid,
      shiftDate: z.string().datetime().or(z.string().date()),
      startTime: hhmm,
      endTime: hhmm,
      status: statusEnum.default("scheduled"),
      notes: z.string().optional().nullable(),
    }).refine((d) => d.endTime > d.startTime, {
      message: "End time must be after start time",
      path: ["endTime"],
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const maxRank = await getMaxRole(supabase, userId);
    const isManager = maxRank >= MIN_ROLE;
    if (!isManager) throw new Error("Forbidden");

    const shiftDate = data.shiftDate.split("T")[0];

    // Prevent overlapping shifts for the same staff on the same date.
    const { data: existing } = await (supabase as any)
      .from("staff_schedules")
      .select("id, start_time, end_time")
      .eq("staff_id", data.staffId)
      .eq("shift_date", shiftDate);
    const startMin = data.startTime;
    const endMin = data.endTime;
    for (const e of existing ?? []) {
      if (shiftsOverlap(startMin, endMin, e.start_time, e.end_time)) {
        throw new Error("Shift overlaps with an existing shift for this staff member on this date.");
      }
    }

    const { error } = await (supabase as any).from("staff_schedules").upsert({
      staff_id: data.staffId,
      shift_date: shiftDate,
      start_time: data.startTime,
      end_time: data.endTime,
      status: data.status,
      notes: data.notes ?? null,
      updated_by: userId,
    }, { onConflict: "staff_id, shift_date" });
    if (error) throw error;
    await writeAudit(supabase, userId, "schedule.upsert", "staff_schedule", data.staffId, {
      date: shiftDate, startTime: data.startTime, endTime: data.endTime, status: data.status,
    });
    return { ok: true };
  });

export const deleteSchedule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireManager(supabase, userId);
    const { error } = await (supabase as any).from("staff_schedules").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "schedule.delete", "staff_schedule", data.id, {});
    return { ok: true };
  });

export const listAttendance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      staffId: uuid.optional(),
      from: z.string().datetime().or(z.string().date()).optional(),
      to: z.string().datetime().or(z.string().date()).optional(),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const maxRank = await getMaxRole(supabase, userId);
    const isManager = maxRank >= MIN_ROLE;

    let q = (supabase as any)
      .from("staff_time_attendance")
      .select("*, staff:staff_id(full_name, email)")
      .order("clock_in", { ascending: true });

    // Non-managers only see their own attendance.
    if (!isManager) q = q.eq("staff_id", userId);
    else if (data.staffId) q = q.eq("staff_id", data.staffId);

    if (data.from) q = q.gte("clock_in", data.from);
    if (data.to) q = q.lte("clock_in", data.to);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const clockIn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      staffId: uuid.optional(),
      note: z.string().optional().nullable(),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const maxRank = await getMaxRole(supabase, userId);
    const isManager = maxRank >= MIN_ROLE;
    const staffId = data.staffId ?? userId;

    // Staff can only clock themselves in; managers can clock anyone in.
    if (staffId !== userId && !isManager) throw new Error("Forbidden");

    // Idempotency: prevent a second clock-in while an open (unclocked) record exists today.
    const today = new Date().toISOString().slice(0, 10);
    const { data: open } = await (supabase as any)
      .from("staff_time_attendance")
      .select("id, clock_in, clock_out")
      .eq("staff_id", staffId)
      .gte("clock_in", `${today}T00:00:00.000Z`)
      .lt("clock_in", `${today}T23:59:59.999Z`)
      .is("clock_out", null)
      .order("clock_in", { ascending: false })
      .limit(1);
    if ((open ?? []).length > 0) {
      throw new Error("Already clocked in today with an open shift. Clock out first.");
    }

    const now = new Date().toISOString();
    const { error } = await (supabase as any).from("staff_time_attendance").insert({
      staff_id: staffId,
      clock_in: now,
      status: "present",
      notes: data.note ?? null,
      created_by: userId,
    });
    if (error) throw error;
    await writeAudit(supabase, userId, "attendance.clock_in", "staff_attendance", staffId, { clock_in: now });
    return { ok: true };
  });

export const clockOut = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      attendanceId: uuid,
      note: z.string().optional().nullable(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const maxRank = await getMaxRole(supabase, userId);
    const isManager = maxRank >= MIN_ROLE;

    // Fetch the record to verify ownership/access before clocking out.
    const { data: record } = await (supabase as any)
      .from("staff_time_attendance")
      .select("id, staff_id, clock_in, clock_out")
      .eq("id", data.attendanceId)
      .maybeSingle();
    if (!record) throw new Error("Attendance record not found.");

    if (record.staff_id !== userId && !isManager) throw new Error("Forbidden");
    if (record.clock_out) throw new Error("Already clocked out for this record.");
    if (!record.clock_in) throw new Error("Cannot clock out without a clock-in time.");

    const now = new Date().toISOString();
    const { error } = await (supabase as any).from("staff_time_attendance")
      .update({ clock_out: now, notes: data.note ?? null })
      .eq("id", data.attendanceId);
    if (error) throw error;
    await writeAudit(supabase, userId, "attendance.clock_out", "staff_attendance", data.attendanceId, { clock_out: now });
    return { ok: true };
  });

export const upsertAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid.optional(),
      staffId: uuid,
      clockIn: z.string().datetime().optional(),
      clockOut: z.string().datetime().optional(),
      breakMinutes: z.number().int().min(0).max(1440).default(0),
      status: attendanceStatusEnum.default("present"),
      notes: z.string().optional().nullable(),
    }).refine((d) => {
      if (d.clockIn && d.clockOut && new Date(d.clockOut) <= new Date(d.clockIn)) {
        return false;
      }
      return true;
    }, {
      message: "Clock out must be after clock in",
      path: ["clockOut"],
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireManager(supabase, userId);

    if (data.id) {
      const { error } = await (supabase as any).from("staff_time_attendance").update({
        clock_in: data.clockIn ?? null,
        clock_out: data.clockOut ?? null,
        break_minutes: data.breakMinutes,
        status: data.status,
        notes: data.notes ?? null,
        updated_by: userId,
      }).eq("id", data.id);
      if (error) throw error;
    } else {
      const { error } = await (supabase as any).from("staff_time_attendance").insert({
        staff_id: data.staffId,
        clock_in: data.clockIn ?? null,
        clock_out: data.clockOut ?? null,
        break_minutes: data.breakMinutes,
        status: data.status,
        notes: data.notes ?? null,
        created_by: userId,
      });
      if (error) throw error;
    }
    await writeAudit(supabase, userId, "attendance.upsert", "staff_attendance", data.id ?? data.staffId, {
      clockIn: data.clockIn, clockOut: data.clockOut, status: data.status,
    });
    return { ok: true };
  });
