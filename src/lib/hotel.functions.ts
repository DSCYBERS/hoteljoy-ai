import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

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
  .inputValidator((d) =>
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
  .inputValidator((d) =>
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
  .inputValidator((d) =>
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
    const payload: any = { ...data, notes: data.notes === "" ? null : data.notes };
    if (!data.id) payload.created_by = userId;

    // Corporate credit-limit soft check at booking time
    if (data.booking_type === "corporate" && data.company_id && data.total > 0) {
      const { data: co } = await supabase.from("companies").select("name,credit_limit").eq("id", data.company_id).single();
      const limit = Number(co?.credit_limit ?? 0);
      if (limit > 0) {
        const { data: invs } = await supabase.from("invoices").select("total,status").eq("company_id", data.company_id);
        const outstanding = (invs ?? []).filter((i: any) => i.status !== "void" && i.status !== "paid")
          .reduce((s: number, i: any) => s + Number(i.total ?? 0), 0);
        if (outstanding + data.total > limit) {
          await supabase.from("notifications").insert({
            user_id: userId, type: "credit.warning",
            title: `Credit limit alert · ${co?.name}`,
            body: `Booking of ₹${data.total.toFixed(2)} would push outstanding above credit limit of ₹${limit.toFixed(2)}.`,
            entity_type: "company", entity_id: data.company_id,
          } as never);
        }
      }
    }

    let out;
    if (data.id) {
      const { data: r, error } = await supabase.from("reservations").update(payload).eq("id", data.id).select().single();
      if (error) throw error; out = r;
    } else {
      delete payload.id;
      const { data: r, error } = await supabase.from("reservations").insert(payload).select().single();
      if (error) throw error; out = r;
    }
    await writeAudit(supabase, userId, data.id ? "reservation.update" : "reservation.create", "reservation", out.id, { status: out.status, booking_type: out.booking_type });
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
