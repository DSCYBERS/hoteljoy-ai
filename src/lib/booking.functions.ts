import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { normalizeSupabaseUrl } from "@/integrations/supabase/url";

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
  return createClient(normalizeSupabaseUrl(process.env["SUPABASE_URL"]), key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input: any, init: any) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/** Fallback availability computation if Supabase RPC is not present */
async function computeAvailabilityFallback(
  db: any,
  check_in: string,
  check_out: string,
  guests: number
): Promise<AvailabilityRow[]> {
  const cin = new Date(check_in).getTime();
  const cout = new Date(check_out).getTime();
  const nights = Math.max(1, Math.round((cout - cin) / (1000 * 60 * 60 * 24)));

  const [{ data: roomTypes }, { data: allRooms }, { data: overlapping }] = await Promise.all([
    db.from("room_types").select("id, name, description, capacity, base_price").gte("capacity", guests),
    db.from("rooms").select("id, room_type_id, status").neq("status", "out_of_service"),
    db
      .from("reservations")
      .select("room_id, check_in, check_out, status")
      .lt("check_in", check_out)
      .gt("check_out", check_in)
      .in("status", ["pending", "confirmed", "checked_in"]),
  ]);

  if (!roomTypes || roomTypes.length === 0) return [];

  const occupiedRoomIds = new Set(
    (overlapping ?? []).map((r: any) => r.room_id).filter(Boolean)
  );

  return roomTypes.map((rt: any) => {
    const typeRooms = (allRooms ?? []).filter((r: any) => r.room_type_id === rt.id);
    const availableRooms = typeRooms.filter((r: any) => !occupiedRoomIds.has(r.id));
    const nightly = Number(rt.base_price ?? 150);
    return {
      room_type_id: rt.id,
      name: rt.name,
      description: rt.description ?? null,
      capacity: rt.capacity,
      base_price: nightly,
      nightly_price: nightly,
      nights,
      total: nightly * nights,
      available: Math.max(0, availableRooms.length),
    };
  });
}

/** PUBLIC: live availability + nightly price for the direct booking engine. */
export const searchAvailability = createServerFn({ method: "GET" })
  .validator((d) => searchSchema.parse(d))
  .handler(async ({ data }) => {
    const db = await publicClient();
    try {
      const { data: rows, error } = await db.rpc("public_availability", {
        _check_in: data.check_in,
        _check_out: data.check_out,
        _guests: data.guests,
      } as never);
      if (!error && rows) return rows as AvailabilityRow[];
      if (error && !error.message.includes("public_availability") && error.code !== "PGRST202") {
        throw new Error(error.message);
      }
    } catch (e: any) {
      if (!e.message?.includes("public_availability") && e.code !== "PGRST202") {
        throw e;
      }
    }

    return await computeAvailabilityFallback(db, data.check_in, data.check_out, data.guests);
  });

/** PUBLIC: create a direct-website reservation (holds channel inventory). */
export const createDirectBooking = createServerFn({ method: "POST" })
  .validator((d) =>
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
    try {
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
      if (!error && out) {
        return out as { ok: boolean; reference: string; nights: number; total: number; nightly: number };
      }
      if (error && !error.message.includes("create_direct_booking") && error.code !== "PGRST202") {
        throw new Error(error.message);
      }
    } catch (e: any) {
      if (!e.message?.includes("create_direct_booking") && e.code !== "PGRST202") {
        throw e;
      }
    }

    // Direct booking fallback via canonical Supabase tables
    let guestId: string;
    const { data: existingGuest } = await db
      .from("guests")
      .select("id")
      .eq("email", data.email)
      .maybeSingle();

    if (existingGuest?.id) {
      guestId = existingGuest.id;
    } else {
      const { data: newGuest, error: guestErr } = await db
        .from("guests")
        .insert({
          full_name: data.full_name,
          email: data.email,
          phone: data.phone || null,
          notes: data.notes || null,
        } as never)
        .select("id")
        .single();
      if (guestErr) throw new Error(guestErr.message);
      guestId = (newGuest as any).id;
    }

    // Find candidate room
    const [{ data: candidateRooms }, { data: occupied }] = await Promise.all([
      db.from("rooms").select("id").eq("room_type_id", data.room_type_id).neq("status", "out_of_service"),
      db
        .from("reservations")
        .select("room_id")
        .lt("check_in", data.check_out)
        .gt("check_out", data.check_in)
        .in("status", ["pending", "confirmed", "checked_in"]),
    ]);

    const occupiedSet = new Set((occupied ?? []).map((r: any) => r.room_id).filter(Boolean));
    const assignedRoom = candidateRooms?.find((r: any) => !occupiedSet.has(r.id));

    const { data: rt } = await db.from("room_types").select("base_price").eq("id", data.room_type_id).single();
    const cin = new Date(data.check_in).getTime();
    const cout = new Date(data.check_out).getTime();
    const nights = Math.max(1, Math.round((cout - cin) / (1000 * 60 * 60 * 24)));
    const nightly = (rt as any)?.base_price ? Number((rt as any).base_price) : 150;
    const total = nightly * nights;

    const { data: res, error: resErr } = await db
      .from("reservations")
      .insert({
        guest_id: guestId,
        room_id: assignedRoom?.id || null,
        check_in: data.check_in,
        check_out: data.check_out,
        status: "confirmed",
        total,
        notes: data.notes || null,
      } as never)
      .select("id")
      .single();
    if (resErr) throw new Error(resErr.message);

    const reference = `DIR-${(res as any).id.slice(0, 8).toUpperCase()}`;

    // Overbooking protection attempt
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { fanoutInventory, processDueJobs } = await import("./ota/sync.server");
      await fanoutInventory(supabaseAdmin as never, null);
      await processDueJobs(supabaseAdmin as never, 10);
    } catch {
      /* the reservation is already safe in the PMS */
    }

    return { ok: true, reference, nights, total, nightly };
  });

/** STAFF: same availability engine, plus the actual free room numbers to assign. */
export const staffAvailability = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => searchSchema.parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    let types: AvailabilityRow[] = [];
    try {
      const { data: rows, error } = await db.rpc("public_availability", {
        _check_in: data.check_in,
        _check_out: data.check_out,
        _guests: data.guests,
      } as never);
      if (!error && rows) types = rows as AvailabilityRow[];
      else types = await computeAvailabilityFallback(db, data.check_in, data.check_out, data.guests);
    } catch {
      types = await computeAvailabilityFallback(db, data.check_in, data.check_out, data.guests);
    }

    const [{ data: rooms }, { data: overlapping }] = await Promise.all([
      db.from("rooms").select("id, number, room_type_id, status, price, room_types(name)").order("number"),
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
    return { types, freeRooms };
  });

/** STAFF: book from the desk using the shared engine (assigns a room, holds inventory). */
export const createDeskBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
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
    let avail: AvailabilityRow[] = [];
    try {
      const { data: resAvail } = await supabase.rpc("public_availability", {
        _check_in: data.check_in,
        _check_out: data.check_out,
        _guests: data.adults + data.children,
      } as never);
      if (resAvail) avail = resAvail as AvailabilityRow[];
      else avail = await computeAvailabilityFallback(supabase, data.check_in, data.check_out, data.adults + data.children);
    } catch {
      avail = await computeAvailabilityFallback(supabase, data.check_in, data.check_out, data.adults + data.children);
    }

    const row = avail.find((r) => r.room_type_id === data.room_type_id);
    if (!row || row.available < 1) throw new Error("No availability left for that room type on those dates.");

    const { data: res, error } = await supabase
      .from("reservations")
      .insert({
        guest_id: data.guest_id,
        room_id: data.room_id ?? null,
        check_in: data.check_in,
        check_out: data.check_out,
        status: "confirmed",
        total: data.total,
        notes: data.notes || null,
        created_by: userId,
      } as never)
      .select()
      .single();
    if (error) throw error;

    try {
      await supabase.rpc("ota_hold_inventory", {
        _room_type_id: data.room_type_id,
        _check_in: data.check_in,
        _check_out: data.check_out,
        _rooms: 1,
      } as never);
      const { fanoutInventory, processDueJobs } = await import("./ota/sync.server");
      await fanoutInventory(supabase as never, null);
      await processDueJobs(supabase as never, 10);
    } catch {
      /* ignore if RPC not installed */
    }

    await writeAudit(supabase, userId, "booking.desk", "reservation", (res as any).id, {
      source: data.source,
      total: data.total,
    });
    return res;
  });
