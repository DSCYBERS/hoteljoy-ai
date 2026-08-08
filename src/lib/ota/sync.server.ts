// Server-only synchronisation engine: job queue worker with retries, backoff,
// rate limiting, dead-lettering, PMS/CRM ingest and staff notifications.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { getConnector, ConnectorError, type ConnectorContext, type InboundBooking } from "./connectors.server";
import { decryptCredentials } from "./crypto.server";
import { ROLE_RANK, type Role } from "@/lib/roles";

type DB = SupabaseClient<Database>;

const NOTIFY_MIN_RANK = ROLE_RANK.general_manager;

export async function logEvent(
  db: DB,
  row: {
    connection_id: string | null;
    job_id?: string | null;
    direction?: "inbound" | "outbound" | "internal";
    kind: string;
    level?: "info" | "warn" | "error";
    message: string;
    details?: Record<string, unknown>;
    actor_id?: string | null;
  },
) {
  await db.from("ota_sync_events").insert({
    connection_id: row.connection_id,
    job_id: row.job_id ?? null,
    direction: row.direction ?? "internal",
    kind: row.kind,
    level: row.level ?? "info",
    message: row.message,
    details: (row.details ?? {}) as never,
    actor_id: row.actor_id ?? null,
  } as never);
}

/** Notify every manager+ user who has the given preference enabled. */
export async function notifyStaff(
  db: DB,
  prefKey: string,
  n: { type: string; title: string; body?: string; entity_type?: string; entity_id?: string },
) {
  const { data: roles } = await db.from("user_roles").select("user_id, role");
  const eligible = new Map<string, number>();
  for (const r of roles ?? []) {
    const rank = ROLE_RANK[r.role as Role] ?? 0;
    eligible.set(r.user_id, Math.max(eligible.get(r.user_id) ?? 0, rank));
  }
  const userIds = [...eligible.entries()].filter(([, rank]) => rank >= NOTIFY_MIN_RANK).map(([id]) => id);
  if (userIds.length === 0) return;

  const { data: prefs } = await db.from("ota_notification_preferences").select("user_id, prefs").in("user_id", userIds);
  const prefMap = new Map((prefs ?? []).map((p) => [p.user_id, (p.prefs ?? {}) as Record<string, boolean>]));

  const rows = userIds
    .filter((id) => {
      const p = prefMap.get(id);
      return !p || p[prefKey] !== false;
    })
    .map((id) => ({
      user_id: id,
      type: n.type,
      title: n.title,
      body: n.body ?? null,
      entity_type: n.entity_type ?? null,
      entity_id: n.entity_id ?? null,
    }));
  if (rows.length) await db.from("notifications").insert(rows as never);
}

export async function enqueueJob(
  db: DB,
  connectionId: string,
  kind: Database["public"]["Enums"]["ota_job_kind"],
  payload: Record<string, unknown> = {},
  actorId: string | null = null,
) {
  const { data, error } = await db
    .from("ota_sync_jobs")
    .insert({ connection_id: connectionId, kind, payload: payload as never, created_by: actorId } as never)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function contextFor(db: DB, connection: any): Promise<ConnectorContext> {
  const { data: known } = await db
    .from("ota_reservations")
    .select("external_booking_id")
    .eq("connection_id", connection.id)
    .is("cancelled_at", null)
    .limit(40);
  return {
    connectionId: connection.id,
    credentials: decryptCredentials(connection.credentials_ciphertext),
    externalPropertyId: connection.external_property_id ?? null,
    commissionPct: Number(connection.commission_pct ?? 15),
    knownBookingIds: (known ?? []).map((k) => k.external_booking_id),
  };
}

// --------------------------------------------------- inventory locking
/**
 * Availability holds run through the service-role client because the SQL
 * helpers are SECURITY DEFINER and deliberately not callable by app users.
 */
async function inventoryRpc(
  fn: "ota_hold_inventory" | "ota_release_inventory",
  args: { _room_type_id: string; _check_in: string; _check_out: string; _rooms: number },
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as never as DB).rpc(fn as never, args as never);
  if (error) throw new ConnectorError("INVENTORY_LOCK", error.message, true);
  return (data ?? { ok: true }) as { ok: boolean; base?: number; conflict_dates?: string[] };
}

export const holdInventory = (roomTypeId: string, checkIn: string, checkOut: string, rooms = 1) =>
  inventoryRpc("ota_hold_inventory", { _room_type_id: roomTypeId, _check_in: checkIn, _check_out: checkOut, _rooms: rooms });

export const releaseInventory = (roomTypeId: string, checkIn: string, checkOut: string, rooms = 1) =>
  inventoryRpc("ota_release_inventory", { _room_type_id: roomTypeId, _check_in: checkIn, _check_out: checkOut, _rooms: rooms });

/** Push shrunken availability to every OTHER connected channel, immediately. */
export async function fanoutInventory(db: DB, exceptConnectionId: string | null) {
  const { data: conns } = await db.from("ota_connections").select("id, sync_settings").eq("status", "connected");
  let queued = 0;
  for (const c of conns ?? []) {
    if (c.id === exceptConnectionId) continue;
    if ((c.sync_settings as Record<string, boolean> | null)?.["push_inventory"] === false) continue;
    await enqueueJob(db, c.id, "push_inventory");
    queued++;
  }
  return queued;
}

// ------------------------------------------------------------- PMS ingest
export async function ingestBooking(db: DB, connection: any, b: InboundBooking) {
  const commissionPct = Number(connection.commission_pct ?? 15);
  const gross = Number(b.gross_amount ?? 0);
  const commission = Math.round(gross * commissionPct) / 100;

  const { data: existing } = await db
    .from("ota_reservations")
    .select("*")
    .eq("connection_id", connection.id)
    .eq("external_booking_id", b.external_booking_id)
    .maybeSingle();

  // ---- cancellation
  if (b.external_status === "cancelled") {
    if (!existing) return { action: "ignored" as const };
    if (existing.reservation_id) {
      await db.from("reservations").update({ status: "cancelled" } as never).eq("id", existing.reservation_id);
    }
    const relType = await roomTypeOf(db, connection.id, existing.external_room_code);
    if (relType) await releaseInventory(relType, existing.check_in, existing.check_out, existing.rooms_count ?? 1);
    await db
      .from("ota_reservations")
      .update({ external_status: "cancelled", cancelled_at: new Date().toISOString(), synced_at: new Date().toISOString() } as never)
      .eq("id", existing.id);
    await notifyStaff(db, "cancellation", {
      type: "ota.cancellation",
      title: `Cancellation · ${connection.label}`,
      body: `${existing.guest_name} cancelled booking ${b.external_booking_id}.`,
      entity_type: "ota_connection",
      entity_id: connection.id,
    });
    return { action: "cancelled" as const };
  }

  // ---- guest (CRM)
  let guestId = existing?.guest_id ?? null;
  if (!guestId) {
    if (b.guest_email) {
      const { data: g } = await db.from("guests").select("id").eq("email", b.guest_email).maybeSingle();
      guestId = g?.id ?? null;
    }
    if (!guestId) {
      const { data: g, error } = await db
        .from("guests")
        .insert({
          full_name: b.guest_name,
          email: b.guest_email ?? null,
          phone: b.guest_phone ?? null,
          notes: `Created automatically from ${connection.label} booking ${b.external_booking_id}.`,
        } as never)
        .select("id")
        .single();
      if (error) throw error;
      guestId = g.id;
    }
  }

  // ---- room type from mapping
  let roomTypeId: string | null = null;
  if (b.external_room_code) {
    const { data: map } = await db
      .from("ota_room_mappings")
      .select("room_type_id")
      .eq("connection_id", connection.id)
      .eq("external_room_code", b.external_room_code)
      .maybeSingle();
    roomTypeId = map?.room_type_id ?? null;
    if (!map) {
      await notifyStaff(db, "sync_failed", {
        type: "ota.mapping_missing",
        title: `Unmapped room code · ${connection.label}`,
        body: `Booking ${b.external_booking_id} arrived for room code ${b.external_room_code}, which is not mapped yet.`,
        entity_type: "ota_connection",
        entity_id: connection.id,
      });
    }
  }

  // ---- atomic availability hold (real-time overbooking protection)
  const roomsCount = Number(b.rooms_count ?? 1);
  let overbooked = false;
  let conflictDates: string[] = [];
  if (roomTypeId) {
    // A date change on an existing booking releases the old hold first.
    if (existing && (existing.check_in !== b.check_in || existing.check_out !== b.check_out)) {
      const prevType = await roomTypeOf(db, connection.id, existing.external_room_code);
      if (prevType) await releaseInventory(prevType, existing.check_in, existing.check_out, existing.rooms_count ?? 1);
    }
    if (!existing || existing.check_in !== b.check_in || existing.check_out !== b.check_out) {
      const hold = await holdInventory(roomTypeId, b.check_in, b.check_out, roomsCount);
      if (!hold.ok) {
        overbooked = true;
        conflictDates = hold.conflict_dates ?? [];
      }
    }
  }

  // ---- assign a physical room of that type when one is free
  let roomId: string | null = null;
  if (roomTypeId && !overbooked) {
    const { data: rooms } = await db.from("rooms").select("id, status").eq("room_type_id", roomTypeId);
    const candidates = (rooms ?? []).filter((r) => r.status === "available");
    roomId = candidates[0]?.id ?? null;
  }

  // ---- reservation (PMS)
  let reservationId = existing?.reservation_id ?? null;
  const resPayload = {
    guest_id: guestId!,
    room_id: roomId,
    check_in: b.check_in,
    check_out: b.check_out,
    status: (overbooked || connection.sync_settings?.auto_confirm === false ? "pending" : "confirmed") as never,
    total: gross,
    booking_type: "individual",
    notes: `${connection.label} booking ${b.external_booking_id}`,
  };
  if (reservationId) {
    await db.from("reservations").update(resPayload as never).eq("id", reservationId);
  } else {
    const { data: r, error } = await db.from("reservations").insert(resPayload as never).select("id").single();
    if (error) throw error;
    reservationId = r.id;
  }

  // ---- housekeeping prep task for new arrivals
  if (!existing && roomId) {
    await db.from("housekeeping_tasks").insert({
      room_id: roomId,
      task_type: "arrival_prep",
      status: "pending",
      priority: "normal",
      scheduled_for: b.check_in,
      notes: `Prepare for ${connection.label} arrival (${b.guest_name}).`,
    } as never);
  }

  // ---- ledger row
  const ledger = {
    connection_id: connection.id,
    external_booking_id: b.external_booking_id,
    external_status: b.external_status,
    reservation_id: reservationId,
    guest_id: guestId,
    guest_name: existing?.guest_name && b.guest_name === "(existing guest)" ? existing.guest_name : b.guest_name,
    guest_email: b.guest_email ?? existing?.guest_email ?? null,
    guest_phone: b.guest_phone ?? existing?.guest_phone ?? null,
    check_in: b.check_in,
    check_out: b.check_out,
    rooms_count: b.rooms_count ?? 1,
    adults: b.adults ?? 1,
    children: b.children ?? 0,
    external_room_code: b.external_room_code ?? existing?.external_room_code ?? null,
    gross_amount: gross,
    commission_amount: commission,
    net_amount: gross - commission,
    currency: b.currency ?? "INR",
    raw_payload: (b.raw ?? {}) as never,
    synced_at: new Date().toISOString(),
  };
  if (existing) {
    await db.from("ota_reservations").update(ledger as never).eq("id", existing.id);
  } else {
    await db.from("ota_reservations").insert(ledger as never);
  }

  if (overbooked) {
    const { data: ledgerRow } = await db
      .from("ota_reservations")
      .select("id")
      .eq("connection_id", connection.id)
      .eq("external_booking_id", b.external_booking_id)
      .maybeSingle();
    await recordConflict(db, connection, {
      ota_reservation_id: ledgerRow?.id ?? null,
      reservation_id: reservationId,
      room_type_id: roomTypeId,
      external_booking_id: b.external_booking_id,
      guest_name: b.guest_name,
      check_in: b.check_in,
      check_out: b.check_out,
      conflict_dates: conflictDates,
      rooms_count: roomsCount,
    });
  }

  if (existing) {
    await notifyStaff(db, "modification", {
      type: "ota.modification",
      title: `Booking modified · ${connection.label}`,
      body: `${ledger.guest_name} · ${b.check_in} → ${b.check_out}`,
      entity_type: "ota_connection",
      entity_id: connection.id,
    });
    return { action: "modified" as const };
  }
  await notifyStaff(db, "new_booking", {
    type: "ota.new_booking",
    title: `New booking · ${connection.label}`,
    body: `${b.guest_name} · ${b.check_in} → ${b.check_out} · ₹${gross.toFixed(0)}`,
    entity_type: "ota_connection",
    entity_id: connection.id,
  });
  return { action: "created" as const };
}

async function roomTypeOf(db: DB, connectionId: string, externalRoomCode: string | null) {
  if (!externalRoomCode) return null;
  const { data } = await db
    .from("ota_room_mappings")
    .select("room_type_id")
    .eq("connection_id", connectionId)
    .eq("external_room_code", externalRoomCode)
    .maybeSingle();
  return data?.room_type_id ?? null;
}

/**
 * Race-condition resolution: try to relocate the guest into another room type
 * that still has space; if nothing is free, auto-cancel and flag for review.
 */
async function recordConflict(
  db: DB,
  connection: any,
  c: {
    ota_reservation_id: string | null;
    reservation_id: string | null;
    room_type_id: string | null;
    external_booking_id: string;
    guest_name: string;
    check_in: string;
    check_out: string;
    conflict_dates: string[];
    rooms_count: number;
  },
) {
  // relocation search
  let offeredRoomId: string | null = null;
  let offeredTypeName: string | null = null;
  const { data: types } = await db.from("room_types").select("id, name").neq("id", c.room_type_id ?? "");
  for (const t of types ?? []) {
    const hold = await holdInventory(t.id, c.check_in, c.check_out, c.rooms_count);
    if (!hold.ok) continue;
    const { data: rooms } = await db.from("rooms").select("id, status").eq("room_type_id", t.id);
    offeredRoomId = (rooms ?? []).find((r) => r.status === "available")?.id ?? null;
    offeredTypeName = t.name;
    break;
  }

  const autoCancel = !offeredTypeName && connection.sync_settings?.auto_cancel_oversell !== false;
  if (autoCancel && c.reservation_id) {
    await db.from("reservations").update({ status: "cancelled" } as never).eq("id", c.reservation_id);
  }
  if (offeredRoomId || offeredTypeName) {
    await db
      .from("reservations")
      .update({ room_id: offeredRoomId, notes: `Relocation offered (${offeredTypeName}) — oversell on ${connection.label}` } as never)
      .eq("id", c.reservation_id!);
  }

  await db.from("ota_booking_conflicts").insert({
    connection_id: connection.id,
    ota_reservation_id: c.ota_reservation_id,
    reservation_id: c.reservation_id,
    room_type_id: c.room_type_id,
    external_booking_id: c.external_booking_id,
    guest_name: c.guest_name,
    check_in: c.check_in,
    check_out: c.check_out,
    kind: "oversell",
    status: autoCancel ? "auto_cancelled" : "open",
    conflict_dates: c.conflict_dates as never,
    offered_room_id: offeredRoomId,
    auto_action: offeredTypeName ? "relocation_offered" : autoCancel ? "auto_cancelled" : "held_for_review",
    metadata: { rooms_count: c.rooms_count, offered_room_type: offeredTypeName } as never,
  } as never);

  await logEvent(db, {
    connection_id: connection.id,
    direction: "inbound",
    kind: "overbooking",
    level: "error",
    message: `Oversell on ${connection.label} for booking ${c.external_booking_id}`,
    details: { conflict_dates: c.conflict_dates, auto_action: offeredTypeName ? "relocation_offered" : autoCancel ? "auto_cancelled" : "held_for_review" },
  });

  await notifyStaff(db, "overbooking_risk", {
    type: "ota.overbooking_risk",
    title: `Overbooking · ${connection.label}`,
    body: offeredTypeName
      ? `${c.guest_name} (${c.check_in}) could not get the booked room type. A ${offeredTypeName} was offered — confirm with the guest.`
      : autoCancel
        ? `${c.guest_name} (${c.check_in}) was auto-cancelled: no rooms left. Review and contact the guest.`
        : `${c.guest_name} (${c.check_in}) has no room available. Manual resolution required.`,
    entity_type: "ota_connection",
    entity_id: connection.id,
  });
}

// ------------------------------------------------------------- job runner
async function buildInventoryPush(db: DB, connection: any) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: maps } = await db
    .from("ota_room_mappings")
    .select("external_room_code, room_type_id")
    .eq("connection_id", connection.id)
    .eq("active", true);
  const { data: overrides } = await db
    .from("ota_inventory_overrides")
    .select("*")
    .gte("for_date", today);
  const { data: rooms } = await db.from("rooms").select("id, room_type_id, status");

  const out: any[] = [];
  for (const m of maps ?? []) {
    const base = (rooms ?? []).filter((r) => r.room_type_id === m.room_type_id && r.status === "available").length;
    const rows = (overrides ?? []).filter(
      (o) => o.room_type_id === m.room_type_id && (o.connection_id === null || o.connection_id === connection.id),
    );
    if (rows.length === 0) {
      out.push({ external_room_code: m.external_room_code, for_date: today, available: base, stop_sell: false, closed_to_arrival: false });
      continue;
    }
    for (const o of rows) {
      out.push({
        external_room_code: m.external_room_code,
        for_date: o.for_date,
        available: Math.max(0, (o.available ?? base) - (o.blocked ?? 0)),
        stop_sell: o.stop_sell,
        closed_to_arrival: o.closed_to_arrival,
      });
    }
  }
  return out;
}

async function buildRatePush(db: DB, connection: any) {
  const { data: maps } = await db
    .from("ota_rate_plan_mappings")
    .select("external_rate_plan_code, room_mapping_id, markup_pct, ota_room_mappings(external_room_code, room_type_id)")
    .eq("connection_id", connection.id)
    .eq("active", true);
  const { data: types } = await db.from("room_types").select("id, base_price");
  const { data: rules } = await db.from("ota_rate_rules").select("*").eq("active", true);
  const today = new Date();

  const out: any[] = [];
  for (const m of maps ?? []) {
    const rm: any = (m as any).ota_room_mappings;
    if (!rm) continue;
    const type = (types ?? []).find((t) => t.id === rm.room_type_id);
    const base = Number(type?.base_price ?? 0);
    for (let i = 0; i < 14; i++) {
      const d = new Date(today.getTime() + i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const priced = applyRules(base, iso, d.getDay(), i, rm.room_type_id, connection.id, rules ?? []);
      if (priced.stop_sell) continue;
      out.push({
        external_room_code: rm.external_room_code,
        external_rate_plan_code: m.external_rate_plan_code,
        for_date: iso,
        price: Math.round(priced.price * (1 + Number(m.markup_pct ?? 0) / 100)),
        min_stay: priced.min_stay,
        max_stay: priced.max_stay,
      });
    }
  }
  return out;
}

/** Deterministic rate engine shared by the preview UI and the push worker. */
export function applyRules(
  base: number,
  iso: string,
  dow: number,
  advanceDays: number,
  roomTypeId: string | null,
  connectionId: string | null,
  rules: any[],
) {
  let price = base;
  let min_stay: number | null = null;
  let max_stay: number | null = null;
  let stop_sell = false;
  const applicable = rules
    .filter((r) => {
      if (r.room_type_id && r.room_type_id !== roomTypeId) return false;
      if (r.connection_id && r.connection_id !== connectionId) return false;
      if (r.start_date && iso < r.start_date) return false;
      if (r.end_date && iso > r.end_date) return false;
      if ((r.days_of_week ?? []).length > 0 && !r.days_of_week.includes(dow)) return false;
      if (r.min_advance_days != null && advanceDays < r.min_advance_days) return false;
      if (r.max_advance_days != null && advanceDays > r.max_advance_days) return false;
      return true;
    })
    .sort((a, b) => a.priority - b.priority);

  for (const r of applicable) {
    if (r.fixed_price != null) price = Number(r.fixed_price);
    else if (r.adjustment_type === "percent") price = price * (1 + Number(r.adjustment_value) / 100);
    else price = price + Number(r.adjustment_value);
    if (r.min_stay != null) min_stay = r.min_stay;
    if (r.max_stay != null) max_stay = r.max_stay;
    if (r.stop_sell) stop_sell = true;
  }
  return { price: Math.max(0, Math.round(price)), min_stay, max_stay, stop_sell, appliedCount: applicable.length };
}

// ------------------------------------------------------- rate parity monitor
/**
 * Compares what the channel currently displays against the rate we published.
 * Anything beyond the tolerance is stored as a mismatch and alerted on.
 */
export async function runRateParity(db: DB, connection: any, connector: any, ctx: ConnectorContext) {
  if (typeof connector.fetchPublicRates !== "function") {
    return { checked: 0, mismatches: 0, note: "This partner does not expose displayed rates." };
  }
  const published = (await buildRatePush(db, connection)).slice(0, 120);
  if (published.length === 0) return { checked: 0, mismatches: 0, note: "Nothing published yet — map a rate plan first." };

  const live: any[] = await connector.fetchPublicRates(ctx, published);
  const liveMap = new Map(live.map((l) => [`${l.external_room_code}|${l.for_date}`, Number(l.price)]));
  const tolerance = Number((connection.tax_settings as any)?.parity_tolerance_pct ?? 1);

  const { data: maps } = await db
    .from("ota_room_mappings")
    .select("external_room_code, room_type_id")
    .eq("connection_id", connection.id);
  const typeOf = new Map((maps ?? []).map((m) => [m.external_room_code, m.room_type_id]));

  const rows = published.map((p) => {
    const channel = liveMap.get(`${p.external_room_code}|${p.for_date}`);
    const delta = channel == null ? 0 : channel - p.price;
    const deltaPct = channel == null || p.price === 0 ? 0 : (delta / p.price) * 100;
    const mismatch = channel != null && Math.abs(deltaPct) > tolerance;
    return {
      connection_id: connection.id,
      room_type_id: typeOf.get(p.external_room_code) ?? null,
      external_room_code: p.external_room_code,
      for_date: p.for_date,
      published_price: p.price,
      channel_price: channel ?? null,
      delta,
      delta_pct: Math.round(deltaPct * 100) / 100,
      status: channel == null ? "unknown" : mismatch ? "mismatch" : "ok",
      note: mismatch ? (delta < 0 ? "Channel is undercutting the published rate." : "Channel is selling above the published rate.") : null,
    };
  });

  await db.from("ota_rate_parity_checks").insert(rows as never);
  const mismatches = rows.filter((r) => r.status === "mismatch");
  if (mismatches.length > 0) {
    const worst = mismatches.reduce((a, b) => (Math.abs(b.delta_pct) > Math.abs(a.delta_pct) ? b : a));
    await notifyStaff(db, "pricing_conflict", {
      type: "ota.rate_parity",
      title: `Rate parity mismatch · ${connection.label}`,
      body: `${mismatches.length} date(s) out of parity. Worst: ${worst.for_date} shows ₹${worst.channel_price} vs ₹${worst.published_price} (${worst.delta_pct}%).`,
      entity_type: "ota_connection",
      entity_id: connection.id,
    });
  }
  return { checked: rows.length, mismatches: mismatches.length };
}

const RATE_WINDOW_MS = 60_000;

export async function runJob(db: DB, job: any) {
  const { data: connection } = await db.from("ota_connections").select("*, ota_providers(*)").eq("id", job.connection_id).single();
  if (!connection) throw new Error("Connection not found");

  // Per-provider rate limiting: count jobs run for this connection in the last minute.
  const since = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
  const { count } = await db
    .from("ota_sync_jobs")
    .select("*", { count: "exact", head: true })
    .eq("connection_id", job.connection_id)
    .gte("started_at", since);
  const limit = Number((connection as any).ota_providers?.rate_limit_per_min ?? 60);
  if ((count ?? 0) > limit) {
    throw new ConnectorError("RATE_LIMIT", `Local rate limiter: more than ${limit} calls/min for this partner.`, true);
  }

  const connector = getConnector((connection as any).ota_providers?.slug ?? "generic-rest");
  const ctx = await contextFor(db, connection);

  switch (job.kind as string) {
    case "validate_credentials":
    case "refresh_token": {
      const r = await connector.validate(ctx);
      return { ok: r.ok, message: r.message };
    }
    case "pull_reservations":
    case "test_sync": {
      const bookings = await connector.pullReservations(ctx);
      const summary = { created: 0, modified: 0, cancelled: 0, ignored: 0 };
      for (const b of bookings) {
        const r = await ingestBooking(db, connection, b);
        summary[r.action] = (summary[r.action] ?? 0) + 1;
      }
      // A sale here must shrink availability on every other channel right away.
      let fanout = 0;
      if (summary.created || summary.modified || summary.cancelled) {
        fanout = await fanoutInventory(db, connection.id);
      }
      return { pulled: bookings.length, ...summary, fanout };
    }
    case "push_inventory": {
      const items = await buildInventoryPush(db, connection);
      if (items.length === 0) return { accepted: 0, note: "Nothing to push — map at least one room type." };
      const r = await connector.pushInventory(ctx, items);
      await db.from("ota_inventory_overrides").update({ published_at: new Date().toISOString() } as never).is("published_at", null);
      return r;
    }
    case "check_rate_parity":
      return await runRateParity(db, connection, connector, ctx);
    case "push_rates": {
      const items = await buildRatePush(db, connection);
      if (items.length === 0) return { accepted: 0, note: "Nothing to push — map a rate plan first." };
      return await connector.pushRates(ctx, items);
    }
    default:
      throw new Error(`Unknown job kind: ${job.kind}`);
  }
}

/** Drain the due-job queue. Called by the cron hook and by manual "Sync now". */
export async function processDueJobs(db: DB, limit = 25) {
  const nowIso = new Date().toISOString();
  const { data: jobs } = await db
    .from("ota_sync_jobs")
    .select("*")
    .eq("status", "queued")
    .lte("run_after", nowIso)
    .order("run_after", { ascending: true })
    .limit(limit);

  const results: any[] = [];
  for (const job of jobs ?? []) {
    await db.from("ota_sync_jobs").update({ status: "running", started_at: new Date().toISOString(), attempts: job.attempts + 1 } as never).eq("id", job.id);
    try {
      const result = await runJob(db, job);
      await db
        .from("ota_sync_jobs")
        .update({ status: "succeeded", result: result as never, finished_at: new Date().toISOString(), error: null } as never)
        .eq("id", job.id);
      await db
        .from("ota_connections")
        .update({
          last_sync_at: new Date().toISOString(),
          last_success_at: new Date().toISOString(),
          health: "healthy",
          consecutive_failures: 0,
          last_error: null,
        } as never)
        .eq("id", job.connection_id);
      await logEvent(db, {
        connection_id: job.connection_id,
        job_id: job.id,
        direction: job.kind === "pull_reservations" ? "inbound" : "outbound",
        kind: job.kind,
        level: "info",
        message: `${job.kind} completed`,
        details: result as Record<string, unknown>,
      });
      results.push({ id: job.id, status: "succeeded", result });
    } catch (e) {
      const err = e as ConnectorError;
      const attempts = job.attempts + 1;
      const retryable = err instanceof ConnectorError ? err.retryable : true;
      const dead = !retryable || attempts >= job.max_attempts;
      const backoffMs = Math.min(60 * 60 * 1000, 2 ** attempts * 30_000);
      await db
        .from("ota_sync_jobs")
        .update({
          status: dead ? "dead" : "queued",
          error: err.message,
          finished_at: dead ? new Date().toISOString() : null,
          run_after: dead ? job.run_after : new Date(Date.now() + backoffMs).toISOString(),
        } as never)
        .eq("id", job.id);

      const { data: conn } = await db.from("ota_connections").select("consecutive_failures, label").eq("id", job.connection_id).single();
      const failures = (conn?.consecutive_failures ?? 0) + 1;
      await db
        .from("ota_connections")
        .update({
          health: failures >= 3 ? "down" : "degraded",
          consecutive_failures: failures,
          last_error: err.message,
          last_error_at: new Date().toISOString(),
          last_sync_at: new Date().toISOString(),
          ...(dead ? { status: "error" as const } : {}),
        } as never)
        .eq("id", job.connection_id);

      await logEvent(db, {
        connection_id: job.connection_id,
        job_id: job.id,
        kind: job.kind,
        level: "error",
        message: err.message,
        details: { code: (err as ConnectorError).code ?? "UNKNOWN", attempts, dead },
      });
      if (dead) {
        await notifyStaff(db, failures >= 3 ? "api_outage" : "sync_failed", {
          type: "ota.sync_failed",
          title: `Sync failed · ${conn?.label ?? "channel"}`,
          body: err.message,
          entity_type: "ota_connection",
          entity_id: job.connection_id,
        });
      }
      results.push({ id: job.id, status: dead ? "dead" : "retry", error: err.message });
    }
  }
  return { processed: results.length, results };
}

/** Queue the recurring work for every connected channel + credential-expiry checks. */
export async function scheduleRecurring(db: DB) {
  const { data: conns } = await db.from("ota_connections").select("*").eq("status", "connected");
  let queued = 0;
  for (const c of conns ?? []) {
    const s = (c.sync_settings ?? {}) as Record<string, boolean>;
    const kinds: Database["public"]["Enums"]["ota_job_kind"][] = [];
    if (s["pull_reservations"] !== false) kinds.push("pull_reservations");
    if (s["push_inventory"] !== false) kinds.push("push_inventory");
    if (s["push_rates"] !== false) kinds.push("push_rates");
    if (s["check_rate_parity"] !== false) {
      const sixHoursAgo = new Date(Date.now() - 6 * 3600_000).toISOString();
      const { count: recent } = await db
        .from("ota_rate_parity_checks")
        .select("*", { count: "exact", head: true })
        .eq("connection_id", c.id)
        .gte("checked_at", sixHoursAgo);
      if ((recent ?? 0) === 0) kinds.push("check_rate_parity");
    }
    for (const kind of kinds) {
      const { count } = await db
        .from("ota_sync_jobs")
        .select("*", { count: "exact", head: true })
        .eq("connection_id", c.id)
        .eq("kind", kind)
        .eq("status", "queued");
      if ((count ?? 0) > 0) continue;
      await enqueueJob(db, c.id, kind);
      queued++;
    }
    if (c.credentials_expire_at) {
      const days = (new Date(c.credentials_expire_at).getTime() - Date.now()) / 86400000;
      if (days < 14) {
        await notifyStaff(db, "credential_expiry", {
          type: "ota.credential_expiry",
          title: `Credentials expiring · ${c.label}`,
          body: `Credentials expire in ${Math.max(0, Math.round(days))} day(s). Refresh them to avoid a sync outage.`,
          entity_type: "ota_connection",
          entity_id: c.id,
        });
      }
    }
  }
  return { queued };
}
