import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

const uuid = z.string().uuid();

// ------------------------------------------------------------ marketplace
export const listOtaProviders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("ota_providers")
      .select("*")
      .eq("is_live", true)
      .order("sort_order");
    if (error) throw error;
    return data ?? [];
  });

export const listOtaConnections = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("ota_connections")
      .select("id,label,status,health,provider_id,external_property_name,commission_pct,sync_settings,wizard_step,last_sync_at,last_success_at,last_error,last_error_at,consecutive_failures,credential_hint,credentials_expire_at,created_at,ota_providers(slug,name,category,logo_text,capabilities,auth_method,requires_certification,self_service)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  });

export const getOtaConnection = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const [conn, rooms, rates, jobs, events, ledger, roomTypes] = await Promise.all([
      db.from("ota_connections")
        .select("id,label,status,health,provider_id,external_property_id,external_property_name,commission_pct,sync_settings,tax_settings,wizard_step,last_sync_at,last_success_at,last_error,last_error_at,consecutive_failures,credential_hint,credentials_expire_at,created_at,ota_providers(*)")
        .eq("id", data.id).single(),
      db.from("ota_room_mappings").select("*, room_types(name)").eq("connection_id", data.id).order("external_room_code"),
      db.from("ota_rate_plan_mappings").select("*").eq("connection_id", data.id).order("external_rate_plan_code"),
      db.from("ota_sync_jobs").select("*").eq("connection_id", data.id).order("created_at", { ascending: false }).limit(25),
      db.from("ota_sync_events").select("*").eq("connection_id", data.id).order("created_at", { ascending: false }).limit(40),
      db.from("ota_reservations").select("*").eq("connection_id", data.id).order("created_at", { ascending: false }).limit(25),
      db.from("room_types").select("id,name,base_price").order("base_price"),
    ]);
    if (conn.error) throw conn.error;
    return {
      connection: conn.data,
      roomMappings: rooms.data ?? [],
      ratePlanMappings: rates.data ?? [],
      jobs: jobs.data ?? [],
      events: events.data ?? [],
      ledger: ledger.data ?? [],
      roomTypes: roomTypes.data ?? [],
    };
  });

// ------------------------------------------------------------ wizard
export const createOtaConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ provider_id: uuid, label: z.string().trim().min(1).max(120) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: provider, error: pErr } = await supabase.from("ota_providers").select("*").eq("id", data.provider_id).single();
    if (pErr) throw pErr;
    const { data: row, error } = await supabase
      .from("ota_connections")
      .insert({
        provider_id: data.provider_id,
        label: data.label,
        commission_pct: provider.default_commission_pct,
        status: provider.requires_certification ? "pending_approval" : "draft",
        wizard_step: "auth",
        created_by: userId,
      } as never)
      .select()
      .single();
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.connection.create", "ota_connection", row.id, { provider: provider.slug, label: data.label });
    const { logEvent } = await import("./ota/sync.server");
    await logEvent(supabase, { connection_id: row.id, kind: "connection.create", message: `Connection created for ${provider.name}`, actor_id: userId });
    return row;
  });

export const saveOtaCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid,
      credentials: z.record(z.string(), z.string().max(4000)),
      expires_at: z.string().nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { encryptCredentials, credentialHint } = await import("./ota/crypto.server");
    const clean = Object.fromEntries(Object.entries(data.credentials).filter(([, v]) => v.trim() !== ""));
    const { error } = await supabase
      .from("ota_connections")
      .update({
        credentials_ciphertext: Object.keys(clean).length ? encryptCredentials(clean) : null,
        credential_hint: Object.keys(clean).length ? credentialHint(clean) : null,
        credentials_expire_at: data.expires_at || null,
        wizard_step: "validate",
      } as never)
      .eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.credentials.update", "ota_connection", data.id, { fields: Object.keys(clean) });
    return { ok: true };
  });

export const updateOtaConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid,
      label: z.string().trim().min(1).max(120).optional(),
      external_property_id: z.string().max(200).nullable().optional(),
      external_property_name: z.string().max(200).nullable().optional(),
      commission_pct: z.number().min(0).max(60).optional(),
      sync_settings: z.record(z.string(), z.union([z.boolean(), z.number()])).optional(),
      tax_settings: z.record(z.string(), z.union([z.boolean(), z.number()])).optional(),
      wizard_step: z.string().max(40).optional(),
      status: z.enum(["draft", "pending_approval", "connected", "paused", "error", "disconnected"]).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...patch } = data;
    const { data: row, error } = await supabase.from("ota_connections").update(patch as never).eq("id", id).select().single();
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.connection.update", "ota_connection", id, patch as Record<string, unknown>);
    if (patch.status) {
      const { logEvent } = await import("./ota/sync.server");
      await logEvent(supabase, { connection_id: id, kind: "connection.status", message: `Status changed to ${patch.status}`, actor_id: userId });
    }
    return row;
  });

export const deleteOtaConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("ota_connections").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.connection.delete", "ota_connection", data.id, {});
    return { ok: true };
  });

/** Live credential check / discovery calls against the partner. */
export const probeOtaConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid, kind: z.enum(["validate", "properties", "rooms", "rate_plans"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { getConnector } = await import("./ota/connectors.server");
    const { decryptCredentials } = await import("./ota/crypto.server");
    const { logEvent } = await import("./ota/sync.server");

    const { data: conn, error } = await supabase.from("ota_connections").select("*, ota_providers(slug)").eq("id", data.id).single();
    if (error) throw error;
    const connector = getConnector((conn as any).ota_providers?.slug ?? "generic-rest");
    const ctx = {
      connectionId: conn.id,
      credentials: decryptCredentials(conn.credentials_ciphertext),
      externalPropertyId: conn.external_property_id ?? null,
      commissionPct: Number(conn.commission_pct),
      knownBookingIds: [],
    };
    try {
      if (data.kind === "validate") {
        const r = await connector.validate(ctx);
        await supabase.from("ota_connections").update({ health: "healthy", last_error: null, wizard_step: "property" } as never).eq("id", data.id);
        await logEvent(supabase, { connection_id: data.id, kind: "validate", message: r.message, actor_id: userId });
        return { ok: true, message: r.message, refs: [] };
      }
      const refs =
        data.kind === "properties" ? await connector.fetchProperties(ctx)
        : data.kind === "rooms" ? await connector.fetchRooms(ctx)
        : await connector.fetchRatePlans(ctx);
      return { ok: true, message: `${refs.length} item(s) returned.`, refs };
    } catch (e) {
      const msg = (e as Error).message;
      await supabase.from("ota_connections").update({ health: "degraded", last_error: msg, last_error_at: new Date().toISOString() } as never).eq("id", data.id);
      await logEvent(supabase, { connection_id: data.id, kind: data.kind, level: "error", message: msg, actor_id: userId });
      return { ok: false, message: msg, refs: [] };
    }
  });

// ------------------------------------------------------------ mappings
export const upsertOtaRoomMapping = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid.optional(),
      connection_id: uuid,
      room_type_id: uuid.nullable().optional(),
      external_room_code: z.string().trim().min(1).max(120),
      external_room_name: z.string().max(200).nullable().optional(),
      allocation: z.number().int().min(0).max(9999).default(0),
      active: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase.from("ota_room_mappings").update(rest as never).eq("id", id).select().single()
      : supabase.from("ota_room_mappings").upsert(rest as never, { onConflict: "connection_id,external_room_code" }).select().single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.room_mapping.upsert", "ota_connection", data.connection_id, { code: data.external_room_code });
    return row;
  });

export const deleteOtaRoomMapping = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("ota_room_mappings").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const upsertOtaRatePlanMapping = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid.optional(),
      connection_id: uuid,
      room_mapping_id: uuid.nullable().optional(),
      internal_plan_code: z.string().trim().min(1).max(40).default("BAR"),
      internal_plan_name: z.string().trim().min(1).max(120).default("Best Available Rate"),
      external_rate_plan_code: z.string().trim().min(1).max(120),
      external_rate_plan_name: z.string().max(200).nullable().optional(),
      markup_pct: z.number().min(-90).max(300).default(0),
      gst_pct: z.number().min(0).max(40).default(12),
      prices_include_tax: z.boolean().default(false),
      active: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase.from("ota_rate_plan_mappings").update(rest as never).eq("id", id).select().single()
      : supabase.from("ota_rate_plan_mappings").upsert(rest as never, { onConflict: "connection_id,external_rate_plan_code" }).select().single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.rate_plan_mapping.upsert", "ota_connection", data.connection_id, { code: data.external_rate_plan_code });
    return row;
  });

export const deleteOtaRatePlanMapping = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("ota_rate_plan_mappings").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

// ------------------------------------------------------------ jobs & sync
export const queueOtaJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      connection_id: uuid,
      kind: z.enum(["pull_reservations", "push_inventory", "push_rates", "validate_credentials", "refresh_token", "test_sync", "check_rate_parity"]),
      run: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { enqueueJob, processDueJobs } = await import("./ota/sync.server");
    const job = await enqueueJob(supabase, data.connection_id, data.kind, {}, userId);
    await writeAudit(supabase, userId, "ota.job.queue", "ota_connection", data.connection_id, { kind: data.kind });
    if (!data.run) return { job, run: null };
    const run = await processDueJobs(supabase, 5);
    return { job, run };
  });

export const retryOtaJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("ota_sync_jobs")
      .update({ status: "queued", attempts: 0, error: null, run_after: new Date().toISOString() } as never)
      .eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.job.retry", "ota_sync_job", data.id, {});
    const { processDueJobs } = await import("./ota/sync.server");
    return await processDueJobs(supabase, 5);
  });

export const runOtaSyncNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { scheduleRecurring, processDueJobs } = await import("./ota/sync.server");
    const scheduled = await scheduleRecurring(supabase);
    const processed = await processDueJobs(supabase, 25);
    await writeAudit(supabase, userId, "ota.sync.manual", "ota", null, scheduled as Record<string, unknown>);
    return { ...scheduled, ...processed };
  });

export const listOtaEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ level: z.enum(["all", "info", "warn", "error"]).default("all"), limit: z.number().int().min(1).max(200).default(60) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("ota_sync_events")
      .select("*, ota_connections(label)")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (data.level !== "all") q = q.eq("level", data.level);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

// ------------------------------------------------------------ manual import
function parseImport(raw: string) {
  const text = raw.trim();
  if (text.startsWith("[") || text.startsWith("{")) {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  }
  // CSV: header row required
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const header = lines[0]!.split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(",").map((c) => c.trim());
    return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
  });
}

export const importOtaBookings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ connection_id: uuid, payload: z.string().min(2).max(400_000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { ingestBooking, logEvent } = await import("./ota/sync.server");
    const { data: conn, error } = await supabase.from("ota_connections").select("*").eq("id", data.connection_id).single();
    if (error) throw error;

    let rows: any[];
    try {
      rows = parseImport(data.payload);
    } catch (e) {
      throw new Error(`Could not parse the import: ${(e as Error).message}`);
    }

    const summary = { created: 0, modified: 0, cancelled: 0, ignored: 0, failed: 0 };
    for (const r of rows) {
      try {
        await ingestBooking(supabase, conn, {
          external_booking_id: String(r.external_booking_id ?? r.booking_id ?? r.id ?? ""),
          external_status: (r.external_status ?? r.status ?? "new") as never,
          guest_name: String(r.guest_name ?? r.guest ?? "Guest"),
          guest_email: r.guest_email ?? r.email ?? null,
          guest_phone: r.guest_phone ?? r.phone ?? null,
          check_in: String(r.check_in ?? r.checkin ?? r.arrival),
          check_out: String(r.check_out ?? r.checkout ?? r.departure),
          rooms_count: Number(r.rooms_count ?? r.rooms ?? 1),
          adults: Number(r.adults ?? 1),
          children: Number(r.children ?? 0),
          external_room_code: r.external_room_code ?? r.room_code ?? null,
          gross_amount: Number(r.gross_amount ?? r.amount ?? r.total ?? 0),
          currency: String(r.currency ?? "INR"),
          raw: r,
        });
        const action = (r.external_status ?? r.status ?? "new") === "cancelled" ? "cancelled" : "created";
        summary[action as "created" | "cancelled"]++;
      } catch {
        summary.failed++;
      }
    }
    await logEvent(supabase, {
      connection_id: data.connection_id,
      direction: "inbound",
      kind: "manual_import",
      level: summary.failed ? "warn" : "info",
      message: `Manual import processed ${rows.length} row(s)`,
      details: summary,
      actor_id: userId,
    });
    await writeAudit(supabase, userId, "ota.import", "ota_connection", data.connection_id, summary);
    return { rows: rows.length, ...summary };
  });

// ------------------------------------------------------------ inventory
export const listOtaInventory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.number().int().min(7).max(60).default(21) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const from = new Date().toISOString().slice(0, 10);
    const to = new Date(Date.now() + data.days * 86400000).toISOString().slice(0, 10);
    const [types, rooms, overrides, conns, res] = await Promise.all([
      db.from("room_types").select("id,name,base_price,capacity").order("base_price"),
      db.from("rooms").select("id,room_type_id,status"),
      db.from("ota_inventory_overrides").select("*").gte("for_date", from).lte("for_date", to),
      db.from("ota_connections").select("id,label,status"),
      db.from("reservations").select("room_id,check_in,check_out,status").gte("check_out", from).lte("check_in", to),
    ]);
    return {
      from, to, days: data.days,
      roomTypes: types.data ?? [],
      rooms: rooms.data ?? [],
      overrides: overrides.data ?? [],
      connections: conns.data ?? [],
      reservations: res.data ?? [],
    };
  });

export const saveOtaInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      rows: z.array(
        z.object({
          room_type_id: uuid,
          connection_id: uuid.nullable().optional(),
          for_date: z.string(),
          available: z.number().int().min(0).max(9999).nullable().optional(),
          blocked: z.number().int().min(0).max(9999).default(0),
          stop_sell: z.boolean().default(false),
          closed_to_arrival: z.boolean().default(false),
          note: z.string().max(300).nullable().optional(),
        }),
      ).min(1).max(500),
      publish: z.boolean().default(false),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const rows = data.rows.map((r) => ({ ...r, connection_id: r.connection_id ?? null, created_by: userId }));
    const { error } = await supabase.from("ota_inventory_overrides").upsert(rows as never, { onConflict: "room_type_id,connection_id,for_date" });
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.inventory.save", "ota", null, { count: rows.length, publish: data.publish });

    if (!data.publish) return { saved: rows.length, published: 0 };
    const { enqueueJob, processDueJobs } = await import("./ota/sync.server");
    const { data: conns } = await supabase.from("ota_connections").select("id, sync_settings").eq("status", "connected");
    let published = 0;
    for (const c of conns ?? []) {
      if ((c.sync_settings as any)?.push_inventory === false) continue;
      await enqueueJob(supabase, c.id, "push_inventory", {}, userId);
      published++;
    }
    const run = await processDueJobs(supabase, 25);
    return { saved: rows.length, published, run };
  });

// ------------------------------------------------------------ rates
export const listOtaRateRules = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [rules, types, conns] = await Promise.all([
      db.from("ota_rate_rules").select("*").order("priority"),
      db.from("room_types").select("id,name,base_price").order("base_price"),
      db.from("ota_connections").select("id,label,status"),
    ]);
    return { rules: rules.data ?? [], roomTypes: types.data ?? [], connections: conns.data ?? [] };
  });

export const upsertOtaRateRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid.optional(),
      name: z.string().trim().min(1).max(120),
      kind: z.enum(["base", "seasonal", "weekend", "holiday", "event", "corporate", "promotional", "last_minute"]),
      room_type_id: uuid.nullable().optional(),
      connection_id: uuid.nullable().optional(),
      start_date: z.string().nullable().optional(),
      end_date: z.string().nullable().optional(),
      days_of_week: z.array(z.number().int().min(0).max(6)).default([]),
      adjustment_type: z.enum(["percent", "amount"]).default("percent"),
      adjustment_value: z.number().min(-100000).max(100000).default(0),
      fixed_price: z.number().min(0).max(1_000_000).nullable().optional(),
      min_stay: z.number().int().min(0).max(60).nullable().optional(),
      max_stay: z.number().int().min(0).max(365).nullable().optional(),
      min_advance_days: z.number().int().min(0).max(365).nullable().optional(),
      max_advance_days: z.number().int().min(0).max(365).nullable().optional(),
      stop_sell: z.boolean().default(false),
      priority: z.number().int().min(1).max(999).default(100),
      active: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const payload = { ...rest, created_by: userId };
    const { data: row, error } = id
      ? await supabase.from("ota_rate_rules").update(payload as never).eq("id", id).select().single()
      : await supabase.from("ota_rate_rules").insert(payload as never).select().single();
    if (error) throw error;
    await writeAudit(supabase, userId, id ? "ota.rate_rule.update" : "ota.rate_rule.create", "ota_rate_rule", row.id, { name: data.name, kind: data.kind });
    return row;
  });

export const deleteOtaRateRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("ota_rate_rules").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.rate_rule.delete", "ota_rate_rule", data.id, {});
    return { ok: true };
  });

/** Diff preview: current vs proposed prices for the next N days. */
export const previewOtaRates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.number().int().min(7).max(60).default(14), connection_id: uuid.nullable().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const { applyRules } = await import("./ota/sync.server");
    const [{ data: types }, { data: rules }] = await Promise.all([
      db.from("room_types").select("id,name,base_price").order("base_price"),
      db.from("ota_rate_rules").select("*").eq("active", true),
    ]);
    const today = new Date();
    const rows: any[] = [];
    for (const t of types ?? []) {
      for (let i = 0; i < data.days; i++) {
        const d = new Date(today.getTime() + i * 86400000);
        const iso = d.toISOString().slice(0, 10);
        const r = applyRules(Number(t.base_price), iso, d.getDay(), i, t.id, data.connection_id ?? null, rules ?? []);
        rows.push({
          room_type_id: t.id, room_type: t.name, for_date: iso,
          base: Number(t.base_price), price: r.price, delta: r.price - Number(t.base_price),
          min_stay: r.min_stay, max_stay: r.max_stay, stop_sell: r.stop_sell, rules_applied: r.appliedCount,
        });
      }
    }
    return rows;
  });

export const publishOtaRates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { enqueueJob, processDueJobs } = await import("./ota/sync.server");
    const { data: conns } = await supabase.from("ota_connections").select("id, sync_settings").eq("status", "connected");
    let queued = 0;
    for (const c of conns ?? []) {
      if ((c.sync_settings as any)?.push_rates === false) continue;
      await enqueueJob(supabase, c.id, "push_rates", {}, userId);
      queued++;
    }
    await writeAudit(supabase, userId, "ota.rates.publish", "ota", null, { channels: queued });
    const run = await processDueJobs(supabase, 25);
    return { queued, run };
  });

// ------------------------------------------------------------ analytics
export const otaAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.number().int().min(7).max(365).default(30) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const sinceIso = new Date(Date.now() - data.days * 86400000).toISOString();
    const [ledgerRes, connRes, roomsRes, resRes] = await Promise.all([
      db.from("ota_reservations").select("*").gte("created_at", sinceIso),
      db.from("ota_connections").select("id,label,commission_pct,ota_providers(name,slug)"),
      db.from("rooms").select("id", { count: "exact", head: true }),
      db.from("reservations").select("id,total,check_in,check_out,status,notes").gte("created_at", sinceIso),
    ]);
    const ledger = ledgerRes.data ?? [];
    const conns = connRes.data ?? [];
    const totalRooms = roomsRes.count ?? 0;
    const allRes = resRes.data ?? [];

    const nights = (a: string, b: string) => Math.max(1, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000));

    const byChannel = conns.map((c) => {
      const rows = ledger.filter((l) => l.connection_id === c.id);
      const live = rows.filter((l) => l.external_status !== "cancelled");
      const cancelled = rows.length - live.length;
      const gross = live.reduce((s, l) => s + Number(l.gross_amount), 0);
      const commission = live.reduce((s, l) => s + Number(l.commission_amount), 0);
      const roomNights = live.reduce((s, l) => s + nights(l.check_in, l.check_out) * (l.rooms_count ?? 1), 0);
      return {
        connection_id: c.id,
        name: c.label,
        provider: (c as any).ota_providers?.name ?? "—",
        bookings: live.length,
        cancelled,
        cancellation_rate: rows.length ? Math.round((cancelled / rows.length) * 100) : 0,
        gross, commission, net: gross - commission,
        commission_pct: Number(c.commission_pct),
        room_nights: roomNights,
        adr: roomNights ? Math.round(gross / roomNights) : 0,
      };
    }).sort((a, b) => b.gross - a.gross);

    const otaGross = byChannel.reduce((s, c) => s + c.gross, 0);
    const otaRoomNights = byChannel.reduce((s, c) => s + c.room_nights, 0);
    const otaResIds = new Set(ledger.map((l) => l.reservation_id).filter(Boolean));
    const directRes = allRes.filter((r) => !otaResIds.has(r.id) && r.status !== "cancelled");
    const directGross = directRes.reduce((s, r) => s + Number(r.total ?? 0), 0);
    const directNights = directRes.reduce((s, r) => s + nights(r.check_in, r.check_out), 0);

    // Booking pace: bookings created per day.
    const pace = new Map<string, number>();
    for (let i = 0; i < data.days; i++) {
      pace.set(new Date(Date.now() - (data.days - 1 - i) * 86400000).toISOString().slice(0, 10), 0);
    }
    for (const l of ledger) {
      const d = new Date(l.created_at).toISOString().slice(0, 10);
      if (pace.has(d)) pace.set(d, (pace.get(d) ?? 0) + 1);
    }

    const availableRoomNights = totalRooms * data.days;
    return {
      days: data.days,
      totals: {
        gross: otaGross,
        commission: byChannel.reduce((s, c) => s + c.commission, 0),
        net: byChannel.reduce((s, c) => s + c.net, 0),
        bookings: byChannel.reduce((s, c) => s + c.bookings, 0),
        cancelled: byChannel.reduce((s, c) => s + c.cancelled, 0),
        adr: otaRoomNights ? Math.round(otaGross / otaRoomNights) : 0,
        revpar: availableRoomNights ? Math.round((otaGross + directGross) / availableRoomNights) : 0,
        occupancy_pct: availableRoomNights ? Math.round(((otaRoomNights + directNights) / availableRoomNights) * 100) : 0,
        direct_gross: directGross,
        direct_bookings: directRes.length,
        ota_share_pct: otaGross + directGross > 0 ? Math.round((otaGross / (otaGross + directGross)) * 100) : 0,
      },
      byChannel,
      pace: [...pace.entries()].map(([date, bookings]) => ({ date, bookings })),
    };
  });

// ------------------------------------------------------------ AI OTA manager
export const otaAiInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured.");

    const [conns, events, ledger, rules, roomsRes] = await Promise.all([
      db.from("ota_connections").select("label,status,health,consecutive_failures,last_error,last_sync_at,commission_pct,ota_providers(name,slug)"),
      db.from("ota_sync_events").select("kind,level,message,created_at").order("created_at", { ascending: false }).limit(40),
      db.from("ota_reservations").select("connection_id,external_status,gross_amount,commission_amount,check_in,check_out,external_room_code,created_at").order("created_at", { ascending: false }).limit(200),
      db.from("ota_rate_rules").select("name,kind,active,adjustment_type,adjustment_value,stop_sell"),
      db.from("rooms").select("id,status"),
    ]);

    const snapshot = {
      channels: conns.data ?? [],
      recent_events: events.data ?? [],
      recent_bookings: (ledger.data ?? []).slice(0, 60),
      booking_count: (ledger.data ?? []).length,
      rate_rules: rules.data ?? [],
      rooms_total: (roomsRes.data ?? []).length,
      rooms_available: (roomsRes.data ?? []).filter((r) => r.status === "available").length,
      today: new Date().toISOString().slice(0, 10),
    };

    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
      body: JSON.stringify({
        model: "openai/gpt-5.6-sol",
        input: [
          {
            role: "system",
            content:
              "You are the AI OTA Manager inside AI Hotel OS, advising an Indian hotel owner. " +
              "Explain partner/API errors in plain business language (never raw jargon). Currency is INR (₹). " +
              "Return STRICT JSON only: {\"summary\":string,\"insights\":[{\"title\":string,\"body\":string,\"severity\":\"info\"|\"warn\"|\"critical\",\"category\":\"health\"|\"mapping\"|\"pricing\"|\"inventory\"|\"revenue\"|\"performance\"}]}. " +
              "Give 4-7 insights. Each body is at most 2 short sentences with a specific action.",
          },
          { role: "user", content: `Channel data snapshot:\n${JSON.stringify(snapshot)}` },
        ],
      }),
    });
    if (res.status === 429) throw new Error("AI rate limit reached. Try again shortly.");
    if (res.status === 402) throw new Error("AI credits exhausted. Add credits to continue using AI features.");
    if (!res.ok) throw new Error(`AI request failed (${res.status}).`);
    const json = (await res.json()) as any;
    const text: string =
      json.output_text ??
      (json.output ?? [])
        .flatMap((o: any) => o?.content ?? [])
        .map((c: any) => c?.text ?? "")
        .join("") ??
      "";
    const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    try {
      const parsed = JSON.parse(cleaned);
      return { summary: String(parsed.summary ?? ""), insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 8) : [] };
    } catch {
      return { summary: cleaned.slice(0, 800), insights: [] };
    }
  });

// ------------------------------------------------------------ notification prefs
export const getOtaNotificationPrefs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("ota_notification_preferences")
      .select("prefs")
      .eq("user_id", context.userId)
      .maybeSingle();
    return (data?.prefs ?? {
      new_booking: true, modification: true, cancellation: true, sync_failed: true,
      api_outage: true, credential_expiry: true, pricing_conflict: true,
      inventory_conflict: true, overbooking_risk: true,
    }) as Record<string, boolean>;
  });

export const saveOtaNotificationPrefs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ prefs: z.record(z.string(), z.boolean()) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("ota_notification_preferences")
      .upsert({ user_id: userId, prefs: data.prefs as never } as never, { onConflict: "user_id" });
    if (error) throw error;
    return { ok: true };
  });


// ------------------------------------------------------------ overbooking conflicts
export const listOtaConflicts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ status: z.enum(["all", "open", "resolved"]).default("all") }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    let q = context.supabase
      .from("ota_booking_conflicts")
      .select("*, ota_connections(label), room_types(name), rooms(number)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (data.status === "open") q = q.in("status", ["open", "auto_cancelled"]);
    if (data.status === "resolved") q = q.in("status", ["resolved", "relocated", "ignored"]);
    const { data: rows, error } = await q;
    if (error) throw error;
    return rows ?? [];
  });

export const resolveOtaConflict = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: uuid,
      status: z.enum(["relocated", "resolved", "ignored"]),
      resolution: z.string().max(500).optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("ota_booking_conflicts")
      .update({
        status: data.status,
        resolution: data.resolution ?? null,
        resolved_by: userId,
        resolved_at: new Date().toISOString(),
      } as never)
      .eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "ota.conflict.resolve", "ota_booking_conflict", data.id, { status: data.status });
    return { ok: true };
  });

// ------------------------------------------------------------ rate parity
export const listRateParity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.number().int().min(1).max(30).default(7) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const since = new Date(Date.now() - data.days * 86400000).toISOString();
    const { data: rows, error } = await context.supabase
      .from("ota_rate_parity_checks")
      .select("*, ota_connections(label), room_types(name)")
      .gte("checked_at", since)
      .order("checked_at", { ascending: false })
      .limit(600);
    if (error) throw error;
    const all = rows ?? [];
    const mismatches = all.filter((r) => r.status === "mismatch");
    const byChannel = new Map<string, { name: string; checked: number; mismatches: number; worst: number }>();
    for (const r of all) {
      const key = r.connection_id;
      const cur = byChannel.get(key) ?? { name: (r as any).ota_connections?.label ?? "—", checked: 0, mismatches: 0, worst: 0 };
      cur.checked++;
      if (r.status === "mismatch") {
        cur.mismatches++;
        if (Math.abs(Number(r.delta_pct)) > Math.abs(cur.worst)) cur.worst = Number(r.delta_pct);
      }
      byChannel.set(key, cur);
    }
    return {
      checked: all.length,
      mismatches: mismatches.length,
      parity_pct: all.length ? Math.round(((all.length - mismatches.length) / all.length) * 100) : 100,
      lastCheckedAt: all[0]?.checked_at ?? null,
      byChannel: [...byChannel.entries()].map(([connection_id, v]) => ({ connection_id, ...v })),
      rows: mismatches.slice(0, 150),
    };
  });

export const runRateParityNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { enqueueJob, processDueJobs } = await import("./ota/sync.server");
    const { data: conns } = await supabase.from("ota_connections").select("id").eq("status", "connected");
    for (const c of conns ?? []) await enqueueJob(supabase, c.id, "check_rate_parity", {}, userId);
    const run = await processDueJobs(supabase, 25);
    await writeAudit(supabase, userId, "ota.parity.check", "ota", null, { channels: (conns ?? []).length });
    return { channels: (conns ?? []).length, run };
  });

// ------------------------------------------------------------ sync health SLA
export const otaSyncHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const since7d = new Date(Date.now() - 7 * 86400000).toISOString();
    const since24h = new Date(Date.now() - 86400000).toISOString();
    const [connRes, jobRes] = await Promise.all([
      db.from("ota_connections").select("id,label,status,health,last_success_at,last_sync_at,last_error,consecutive_failures"),
      db.from("ota_sync_jobs").select("connection_id,kind,status,started_at,finished_at,created_at").gte("created_at", since7d).limit(4000),
    ]);
    const jobs = jobRes.data ?? [];

    const stats = (rows: typeof jobs) => {
      const done = rows.filter((j) => j.status === "succeeded" || j.status === "dead" || j.status === "failed");
      const failed = done.filter((j) => j.status !== "succeeded").length;
      const latencies = rows
        .filter((j) => j.started_at && j.finished_at)
        .map((j) => new Date(j.finished_at!).getTime() - new Date(j.started_at!).getTime())
        .filter((ms) => ms >= 0);
      return {
        total: rows.length,
        succeeded: done.length - failed,
        failed,
        failure_rate_pct: done.length ? Math.round((failed / done.length) * 100) : 0,
        avg_latency_ms: latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0,
        p95_latency_ms: latencies.length ? latencies.sort((a, b) => a - b)[Math.floor(latencies.length * 0.95)] ?? 0 : 0,
      };
    };

    const channels = (connRes.data ?? []).map((c) => {
      const mine = jobs.filter((j) => j.connection_id === c.id);
      const d1 = mine.filter((j) => j.created_at >= since24h);
      return {
        connection_id: c.id,
        name: c.label,
        status: c.status,
        health: c.health,
        last_success_at: c.last_success_at,
        last_sync_at: c.last_sync_at,
        last_error: c.last_error,
        minutes_since_success: c.last_success_at ? Math.round((Date.now() - new Date(c.last_success_at).getTime()) / 60000) : null,
        d1: stats(d1),
        d7: stats(mine),
      };
    });

    return {
      generatedAt: new Date().toISOString(),
      overall: { d1: stats(jobs.filter((j) => j.created_at >= since24h)), d7: stats(jobs) },
      channels,
    };
  });
