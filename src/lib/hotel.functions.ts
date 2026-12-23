import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { assertStaffRole } from "./staff-role-auth.server";

// ---- ROOMS ----
export const listRooms = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("rooms").select("*, room_types(name, base_price, capacity)").order("number");
    if (error) throw error;
    return data ?? [];
  });

export const upsertRoom = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      id: z.string().uuid().optional(),
      number: z.string().min(1).max(20),
      room_type_id: z.string().uuid().nullable().optional(),
      floor: z.number().int().min(0).max(200).nullable().optional(),
      status: z.enum(["available", "occupied", "cleaning", "maintenance", "out_of_service"]).default("available"),
      notes: z.string().max(500).nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const payload = { ...data };
    let out;
    if (data.id) {
      const { data: r, error } = await supabase.from("rooms").update(payload).eq("id", data.id).select().single();
      if (error) throw error; out = r;
    } else {
      const { data: r, error } = await supabase.from("rooms").insert(payload).select().single();
      if (error) throw error; out = r;
    }
    await writeAudit(supabase, userId, data.id ? "room.update" : "room.create", "room", out.id, { number: out.number });
    return out;
  });

export const listRoomTypes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("room_types").select("*").order("base_price");
    if (error) throw error;
    return data ?? [];
  });

export const upsertRoomType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(1, "Room type name is required").max(80),
        base_price: z.number().min(0, "Base price cannot be negative").max(10_000_000),
        capacity: z.number().int().min(1, "Capacity must be at least 1").max(20).default(2),
        description: z.string().trim().max(400).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ["super_admin", "hotel_owner", "general_manager"],
      "Only managers, owners, or super admins can manage room types.",
    );
    const { supabase, userId } = context;
    const fields = {
      name: data.name,
      base_price: data.base_price,
      capacity: data.capacity,
      description: data.description === "" ? null : (data.description ?? null),
    };

    let out;
    if (data.id) {
      const { data: rt, error } = await supabase
        .from("room_types")
        .update(fields)
        .eq("id", data.id)
        .select()
        .single();
      if (error) {
        if (error.code === "23505") throw new Error("A room type with that name already exists.");
        throw error;
      }
      out = rt;
    } else {
      const { data: rt, error } = await supabase
        .from("room_types")
        .insert(fields)
        .select()
        .single();
      if (error) {
        if (error.code === "23505") throw new Error("A room type with that name already exists.");
        throw error;
      }
      out = rt;
    }

    await writeAudit(
      supabase,
      userId,
      data.id ? "room_type.update" : "room_type.create",
      "room_type",
      out.id,
      { name: out.name, base_price: out.base_price },
    );
    return out;
  });

export const deleteRoomType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ["super_admin", "hotel_owner", "general_manager"],
      "Only managers, owners, or super admins can delete room types.",
    );
    const { supabase, userId } = context;
    const { error } = await supabase.from("room_types").delete().eq("id", data.id);
    if (error) {
      if (error.code === "23503") {
        throw new Error("Reassign or remove rooms using this room type before deleting it.");
      }
      throw error;
    }
    await writeAudit(supabase, userId, "room_type.delete", "room_type", data.id, {});
    return { ok: true };
  });

// ---- GUESTS ----
export const listGuests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("guests").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

export const upsertGuest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      id: z.string().uuid().optional(),
      full_name: z.string().trim().min(1).max(120),
      email: z.string().email().max(255).optional().or(z.literal("")),
      phone: z.string().max(40).optional().or(z.literal("")),
      nationality: z.string().max(80).optional().or(z.literal("")),
      id_document: z.string().max(80).optional().or(z.literal("")),
      notes: z.string().max(500).optional().or(z.literal("")),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const payload: any = { ...data };
    for (const k of ["email", "phone", "nationality", "id_document", "notes"]) {
      if (payload[k] === "") payload[k] = null;
    }
    let out;
    if (data.id) {
      const { data: r, error } = await supabase.from("guests").update(payload).eq("id", data.id).select().single();
      if (error) throw error; out = r;
    } else {
      delete payload.id;
      const { data: r, error } = await supabase.from("guests").insert(payload).select().single();
      if (error) throw error; out = r;
    }
    await writeAudit(supabase, userId, data.id ? "guest.update" : "guest.create", "guest", out.id, { name: out.full_name });
    return out;
  });

// ---- RESERVATIONS ----
export const listReservations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("reservations")
      .select("*, guests(full_name, email), rooms(number)")
      .order("check_in", { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

export const upsertReservation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      id: z.string().uuid().optional(),
      guest_id: z.string().uuid(),
      room_id: z.string().uuid().nullable().optional(),
      check_in: z.string(),
      check_out: z.string(),
      status: z.enum(["pending", "confirmed", "checked_in", "checked_out", "cancelled", "no_show"]).default("pending"),
      total: z.number().min(0).default(0),
      notes: z.string().max(500).optional().or(z.literal("")),
      booking_type: z.enum(["individual", "corporate"]).default("individual"),
      company_id: z.string().uuid().nullable().optional(),
      employee_id: z.string().trim().max(60).optional().nullable(),
      employee_name: z.string().trim().max(200).optional().nullable(),
      department: z.string().trim().max(120).optional().nullable(),
      cost_center: z.string().trim().max(120).optional().nullable(),
      po_number: z.string().trim().max(120).optional().nullable(),
      billing_instructions: z.string().trim().max(1000).optional().nullable(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (new Date(data.check_out) <= new Date(data.check_in)) throw new Error("Check-out must be after check-in.");
    
    // Sanitize payload to columns present in canonical reservations table
    const baseFields = {
      guest_id: data.guest_id,
      room_id: data.room_id || null,
      check_in: data.check_in,
      check_out: data.check_out,
      status: data.status,
      total: data.total,
      notes: data.notes === "" ? null : (data.notes ?? null),
    };

    let out;
    if (data.id) {
      const { data: r, error } = await supabase.from("reservations").update(baseFields).eq("id", data.id).select().single();
      if (error) throw error; out = r;
    } else {
      const insertPayload = userId ? { ...baseFields, created_by: userId } : baseFields;
      const { data: r, error } = await supabase.from("reservations").insert(insertPayload).select().single();
      if (error) throw error; out = r;
    }
    await writeAudit(supabase, userId, data.id ? "reservation.update" : "reservation.create", "reservation", out.id, { status: out.status });
    if (["checked_out", "cancelled", "no_show"].includes(String(out.status))) {
      try {
        const { neonSql } = await import("./neon-db.server");
        await neonSql`
          update public.guest_access_sessions set is_active = false
          where reservation_id = ${out.id}::uuid and is_active = true
        `;
      } catch {
        // Non-blocking session cleanup
      }
    }
    return out;
  });


// ---- DASHBOARD STATS ----
export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const today = new Date().toISOString().slice(0, 10);
    const [staff, rooms, guests, todayRes, recentAudit] = await Promise.all([
      context.supabase.from("profiles").select("*", { count: "exact", head: true }),
      context.supabase.from("rooms").select("*", { count: "exact", head: true }),
      context.supabase.from("guests").select("*", { count: "exact", head: true }),
      context.supabase.from("reservations").select("*", { count: "exact", head: true }).lte("check_in", today).gte("check_out", today),
      context.supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(6),
    ]);
    return {
      staffCount: staff.count ?? 0,
      roomsCount: rooms.count ?? 0,
      guestsCount: guests.count ?? 0,
      todayReservations: todayRes.count ?? 0,
      recentAudit: recentAudit.data ?? [],
    };
  });
