// Staff scheduling & time attendance (Phase 6).
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { ROLE_RANK } from "./roles";

const MIN_ROLE = ROLE_RANK.general_manager;

async function requireManager(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r: any) => r.role as string);
  const max = roles.reduce((m: number, r: string) => Math.max(m, ROLE_RANK[r as keyof typeof ROLE_RANK] ?? 0), 0);
  if (max < MIN_ROLE) throw new Error("Forbidden");
  return max;
}

const uuid = z.string().uuid();
const statusEnum = z.enum(["scheduled", "worked", "absent", "cancelled", "late"]);

export const listSchedules = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      staffId: uuid.optional(),
      from: z.string().optional(),
      to: z.string().optional(),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = (supabase as any)
      .from("staff_schedules")
      .select("*, staff:staff_id(full_name, email)")
      .order("shift_date", { ascending: true });
    if (data.staffId) q = q.eq("staff_id", data.staffId);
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
      startTime: z.string(),
      endTime: z.string(),
      status: statusEnum.default("scheduled"),
      notes: z.string().optional().nullable(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireManager(supabase, userId);
    const { error } = await (supabase as any).from("staff_schedules").upsert({
      staff_id: data.staffId,
      shift_date: data.shiftDate.split("T")[0],
      start_time: data.startTime,
      end_time: data.endTime,
      status: data.status,
      notes: data.notes ?? null,
      updated_by: userId,
    }, { onConflict: "staff_id, shift_date" });
    if (error) throw error;
    await writeAudit(supabase, userId, "schedule.upsert", "staff_schedule", data.staffId, {
      date: data.shiftDate, startTime: data.startTime, endTime: data.endTime, status: data.status,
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
      from: z.string().optional(),
      to: z.string().optional(),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = (supabase as any)
      .from("staff_time_attendance")
      .select("*, staff:staff_id(full_name, email)")
      .order("clock_in", { ascending: true });
    if (data.staffId) q = q.eq("staff_id", data.staffId);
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
    const staffId = data.staffId ?? userId;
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
      status: z.enum(["present", "late", "absent", "partial", "missed_clock_out"]).default("present"),
      notes: z.string().optional().nullable(),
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
