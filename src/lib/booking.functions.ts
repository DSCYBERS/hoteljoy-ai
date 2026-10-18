import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

const searchSchema = z.object({
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  check_out: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.number().int().min(1).max(10).default(2),
});

export type AvailabilityRow = {
  room_type_id: string;
  name: string;
  description: string | null;
  capacity: number;
  base_price: number;
  nightly_price: number;
  nights: number;
  total: number;
  available: number;
};

/** Publishable-key client for the public booking engine (no session, RLS as anon). */
async function publicClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input: any, init: any) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** PUBLIC: live availability + nightly price for the direct booking engine. */
export const searchAvailability = createServerFn({ method: "GET" })
  .inputValidator((d) => searchSchema.parse(d))
  .handler(async ({ data }) => {
    const db = await publicClient();
    const { data: rows, error } = await db.rpc("public_availability", {
      _check_in: data.check_in,
      _check_out: data.check_out,
      _guests: data.guests,
    } as never);
    if (error) throw new Error(error.message);
    return (rows ?? []) as AvailabilityRow[];
  });

/** PUBLIC: create a direct-website reservation (holds channel inventory). */
export const createDirectBooking = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        full_name: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(255),
        phone: z.string().trim().max(40).optional().or(z.literal("")),
        room_type_id: z.string().uuid(),
        notes: z.string().trim().max(500).optional().or(z.literal("")),
        adults: z.number().int().min(1).max(10).default(2),
        children: z.number().int().min(0).max(10).default(0),
      })
      .merge(searchSchema.omit({ guests: true }))
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await publicClient();
    const { data: out, error } = await db.rpc("create_direct_booking", {
      _full_name: data.full_name,
      _email: data.email,
      _phone: data.phone || null,
      _room_type_id: data.room_type_id,
      _check_in: data.check_in,
      _check_out: data.check_out,
      _adults: data.adults,
      _children: data.children,
      _notes: data.notes || null,
    } as never);
    if (error) throw new Error(error.message);

    // Overbooking protection: shrink availability on every connected channel now.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { fanoutInventory, processDueJobs } = await import("./ota/sync.server");
      await fanoutInventory(supabaseAdmin as never, null);
      await processDueJobs(supabaseAdmin as never, 10);
    } catch {
      /* the reservation is already safe in the PMS; the cron drain will retry the push */
    }
    return out as {
      ok: boolean;
      reference: string;
      nights: number;
      total: number;
      nightly: number;
    };
  });

/** STAFF: same availability engine, plus the actual free room numbers to assign. */
export const staffAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => searchSchema.parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const { data: types, error } = await db.rpc("public_availability", {
      _check_in: data.check_in,
      _check_out: data.check_out,
      _guests: data.guests,
    } as never);
    if (error) throw new Error(error.message);

    const [{ data: rooms }, { data: overlapping }] = await Promise.all([
      db
        .from("rooms")
        .select("id, number, room_type_id, status, price, room_types(name)")
        .order("number"),
      db
        .from("reservations")
        .select("room_id, check_in, check_out, status")
        .lt("check_in", data.check_out)
        .gt("check_out", data.check_in)
        .in("status", ["pending", "confirmed", "checked_in"]),
    ]);
    const taken = new Set((overlapping ?? []).map((r: any) => r.room_id).filter(Boolean));
    const freeRooms = (rooms ?? [])
      .filter((r: any) => r.status !== "out_of_service" && !taken.has(r.id))
      .map((r: any) => ({
        id: r.id,
        number: r.number,
        room_type_id: r.room_type_id,
        room_type: r.room_types?.name ?? null,
        price: r.price == null ? null : Number(r.price),
      }));
    return { types: (types ?? []) as AvailabilityRow[], freeRooms };
  });

/** STAFF: book from the desk using the shared engine (assigns a room, holds inventory). */
export const createDeskBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        guest_id: z.string().uuid(),
        room_type_id: z.string().uuid(),
        room_id: z.string().uuid().nullable().optional(),
        total: z.number().min(0),
        adults: z.number().int().min(1).max(10).default(1),
        children: z.number().int().min(0).max(10).default(0),
        notes: z.string().trim().max(500).optional().or(z.literal("")),
        source: z.enum(["front_desk", "walk_in", "phone"]).default("front_desk"),
      })
      .merge(searchSchema.omit({ guests: true }))
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: avail } = await supabase.rpc("public_availability", {
      _check_in: data.check_in,
      _check_out: data.check_out,
      _guests: data.adults + data.children,
    } as never);
    const row = ((avail ?? []) as AvailabilityRow[]).find(
      (r) => r.room_type_id === data.room_type_id,
    );
    if (!row || row.available < 1)
      throw new Error("No availability left for that room type on those dates.");

    const { data: res, error } = await supabase
      .from("reservations")
      .insert({
        guest_id: data.guest_id,
        room_id: data.room_id ?? null,
        room_type_id: data.room_type_id,
        check_in: data.check_in,
        check_out: data.check_out,
        status: "confirmed",
        total: data.total,
        adults: data.adults,
        children: data.children,
        notes: data.notes || null,
        source: data.source,
        created_by: userId,
      } as never)
      .select()
      .single();
    if (error) throw error;

    await supabase.rpc("ota_hold_inventory", {
      _room_type_id: data.room_type_id,
      _check_in: data.check_in,
      _check_out: data.check_out,
      _rooms: 1,
    } as never);
    const { fanoutInventory, processDueJobs } = await import("./ota/sync.server");
    await fanoutInventory(supabase as never, null);
    await processDueJobs(supabase as never, 10);

    await writeAudit(supabase, userId, "booking.desk", "reservation", (res as any).id, {
      source: data.source,
      total: data.total,
    });
    return res;
  });
