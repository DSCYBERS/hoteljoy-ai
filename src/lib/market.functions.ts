import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { writeAudit } from "./audit.server";

const EVENT_CATEGORIES = [
  "concert", "sports", "conference", "exhibition", "festival",
  "wedding_season", "religious", "political", "public_holiday", "other",
] as const;

const MODEL = "google/gemini-3-flash-preview";

function isoDay(offset: number) {
  return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
}

async function occupancyByDate(db: any, from: string, to: string) {
  const [{ data: rooms }, { data: res }] = await Promise.all([
    db.from("rooms").select("id,status"),
    db.from("reservations").select("check_in,check_out,status,total").gte("check_out", from).lte("check_in", to),
  ]);
  const sellable = (rooms ?? []).filter((r: any) => r.status !== "out_of_service").length || 1;
  const live = (res ?? []).filter((r: any) => !["cancelled", "no_show"].includes(r.status));
  const map = new Map<string, number>();
  for (const r of live) {
    for (let t = new Date(`${r.check_in}T00:00:00Z`).getTime(); t < new Date(`${r.check_out}T00:00:00Z`).getTime(); t += 86400000) {
      const d = new Date(t).toISOString().slice(0, 10);
      map.set(d, (map.get(d) ?? 0) + 1);
    }
  }
  return { sellable, occupied: map };
}

// --------------------------------------------------------------- dashboard
export const getMarketIntel = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const { multiplierFor, datesInRange } = await import("./market.server");
    const from = isoDay(-7);
    const to = isoDay(180);

    const [{ data: settings }, { data: events }, { data: scans }, { data: types }, { data: revSettings }, occ] = await Promise.all([
      db.from("market_settings").select("*").limit(1).maybeSingle(),
      db.from("market_events").select("*").gte("end_date", from).order("start_date", { ascending: true }).limit(200),
      db.from("market_event_scans").select("*").order("created_at", { ascending: false }).limit(10),
      db.from("room_types").select("id,name,base_price").order("base_price"),
      db.from("revenue_settings").select("*"),
      occupancyByDate(db, from, to),
    ]);

    const rs = new Map((revSettings ?? []).map((s: any) => [s.room_type_id, s]));
    const roomTypes = (types ?? []).map((t: any) => ({
      id: t.id as string,
      name: t.name as string,
      base_price: Number(t.base_price ?? 0),
      min_price: Number(rs.get(t.id)?.min_price ?? Math.round(Number(t.base_price ?? 0) * 0.7)),
      max_price: Number(rs.get(t.id)?.max_price ?? Math.round(Number(t.base_price ?? 0) * 1.8)),
    }));

    const enriched = (events ?? []).map((e: any) => {
      const days = datesInRange(e.start_date, e.end_date);
      const occPcts = days.map((d) => ((occ.occupied.get(d) ?? 0) / occ.sellable) * 100);
      const avgOcc = occPcts.length ? occPcts.reduce((a, b) => a + b, 0) / occPcts.length : 0;
      const suggested = e.suggested_multiplier ? Number(e.suggested_multiplier) : multiplierFor(e.impact_score, avgOcc);
      const nights = days.length;
      const roomsUnsold = Math.max(0, occ.sellable - Math.round((avgOcc / 100) * occ.sellable));
      const upliftPotential = roomTypes.length
        ? Math.round(roomsUnsold * nights * (roomTypes[0]!.base_price * (suggested - 1)))
        : 0;
      return {
        ...e,
        impact_score: Number(e.impact_score),
        suggested_multiplier: suggested,
        nights,
        avgOccupancy: Number(avgOcc.toFixed(1)),
        marketGap: Number(Math.max(0, 100 - avgOcc).toFixed(1)),
        upliftPotential,
        daysOut: Math.round((new Date(`${e.start_date}T00:00:00Z`).getTime() - Date.now()) / 86400000),
      };
    });

    return {
      settings: settings ?? null,
      sellable: occ.sellable,
      roomTypes,
      events: enriched,
      scans: scans ?? [],
    };
  });

// --------------------------------------------------------------- AI web scan
export const scanCityEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      city: z.string().trim().min(2).max(80).optional(),
      horizonDays: z.number().int().min(14).max(180).default(90),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: allowed } = await db.rpc("has_min_role", { _user_id: userId, _min: "general_manager" });
    if (!allowed) throw new Error("Only a General Manager or above can run a market scan.");

    const { data: settings } = await db.from("market_settings").select("*").limit(1).maybeSingle();
    const { data: hotel } = await db.from("hotel_settings").select("city,state,legal_name").limit(1).maybeSingle();
    const city = data.city || (settings as any)?.city || (hotel as any)?.city || "";
    if (!city) throw new Error("Set your city in Market settings first.");
    const state = (settings as any)?.state || (hotel as any)?.state || "";

    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured.");

    const today = isoDay(0);
    const until = isoDay(data.horizonDays);
    const SOURCE_SITES = [
      "AllEvents.in", "BookMyShow", "District (Zomato)", "Townscript", "Insider.in", "Paytm Insider",
      "MeraEvents", "Explara", "10Times", "Meetup", "Fever", "Cvent", "Ticketmaster", "Universe",
      "Tixr", "Eventbrite",
    ];
    const prompt = `You are a hotel revenue-management market analyst. Research publicly known upcoming events, conferences, concerts, sports fixtures, exhibitions, festivals, religious gatherings, wedding-season peaks and public holidays in and around ${city}${state ? `, ${state}` : ""}, India that fall between ${today} and ${until} and that would raise hotel demand.

Draw on the kinds of listings published by these event/ticketing platforms and set source_name to the platform or organiser you associate the event with: ${SOURCE_SITES.join(", ")}. Also consider official tourism boards, convention centres and news coverage. Where you know the typical listing page, put it in source_url.

Return ONLY a JSON array (no prose) of up to 15 objects with exactly these keys:
{"title": string, "category": one of ${EVENT_CATEGORIES.join("|")}, "venue": string|null, "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "expected_attendance": number|null, "impact_score": integer 0-100 (hotel demand impact), "summary": string (max 220 chars, why it moves demand and which guest segment), "source_name": string (platform, organiser, tourism board or news outlet), "source_url": string|null}

Rules: dates must be inside the window; skip anything you are not reasonably confident about; never list the same event twice under different names; prefer high-impact, multi-day or large-attendance events; annual recurring festivals and holidays are valid when their date is well established.`;


    const gateway = createLovableAiGatewayProvider(key);
    let raw = "";
    try {
      const { text } = await generateText({ model: gateway(MODEL), prompt });
      raw = text;
    } catch (err: any) {
      await db.from("market_event_scans").insert({
        city, model: MODEL, status: "failed", error: String(err?.message ?? err).slice(0, 500), ran_by: userId,
      } as never);
      throw new Error("Market research failed. Please try again in a moment.");
    }

    const { parseJsonLoose, demandLevelFromScore, multiplierFor } = await import("./market.server");
    const parsed = parseJsonLoose<any[]>(raw);
    const list = Array.isArray(parsed) ? parsed : [];

    const rowSchema = z.object({
      title: z.string().trim().min(2).max(200),
      category: z.enum(EVENT_CATEGORIES).catch("other"),
      venue: z.string().trim().max(200).nullish(),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      expected_attendance: z.coerce.number().int().min(0).max(10_000_000).nullish(),
      impact_score: z.coerce.number().int().min(0).max(100).catch(50),
      summary: z.string().trim().max(500).nullish(),
      source_name: z.string().trim().max(120).nullish(),
      source_url: z.string().trim().max(500).nullish(),
    });

    // Fuzzy duplicate guard: same normalised name with overlapping dates counts as one event.
    const normTitle = (t: string) =>
      t
        .toLowerCase()
        .replace(/\b(19|20)\d{2}\b/g, " ")
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\b(festival|fest|the|of|and|in|at|period|edition|season)\b/g, " ")
        .trim()
        .replace(/\s+/g, " ");
    const existing: { key: string; start: string; end: string }[] = (
      (await db.from("market_events").select("title,start_date,end_date").gte("end_date", today)).data ?? []
    ).map((e: any) => ({ key: normTitle(String(e.title)), start: e.start_date, end: e.end_date }));
    const isDuplicate = (key: string, start: string, end: string) =>
      existing.some((x) => x.key === key && start <= x.end && end >= x.start);

    let created = 0;
    const highImpact: { title: string; start_date: string; impact_score: number }[] = [];

    for (const item of list) {
      const p = rowSchema.safeParse(item);
      if (!p.success) continue;
      const e = p.data;
      if (e.start_date < today || e.start_date > until) continue;
      const end = e.end_date < e.start_date ? e.start_date : e.end_date;
      const key = normTitle(e.title);
      if (!key || isDuplicate(key, e.start_date, end)) continue;

      const { error } = await db.from("market_events").insert({
        title: e.title,
        category: e.category,
        city,
        venue: e.venue ?? null,
        start_date: e.start_date,
        end_date: end,
        expected_attendance: e.expected_attendance ?? null,
        impact_score: e.impact_score,
        demand_level: demandLevelFromScore(e.impact_score),
        suggested_multiplier: multiplierFor(e.impact_score, 0),
        summary: e.summary ?? null,
        source_name: e.source_name ?? "AI market research",
        source_url: e.source_url ?? null,
        is_manual: false,
        status: "detected",
        created_by: userId,
      } as never);
      if (error) continue;
      created++;
      existing.push({ key, start: e.start_date, end });
      if (e.impact_score >= Number((settings as any)?.notify_min_impact ?? 60)) {
        highImpact.push({ title: e.title, start_date: e.start_date, impact_score: e.impact_score });
      }
    }


    // Notify managers about high-impact finds.
    if (highImpact.length) {
      const { data: managers } = await db.from("user_roles").select("user_id, role");
      const recipients = new Set(
        (managers ?? [])
          .filter((r: any) => ["super_admin", "hotel_owner", "general_manager"].includes(r.role))
          .map((r: any) => r.user_id as string),
      );
      const rows = [...recipients].flatMap((uid) =>
        highImpact.slice(0, 5).map((h) => ({
          user_id: uid,
          type: "market_event",
          title: `High-demand event: ${h.title}`,
          body: `${h.start_date} in ${city} · impact ${h.impact_score}/100. Review pricing in Market Intel.`,
          entity_type: "market_event",
        })),
      );
      if (rows.length) await db.from("notifications").insert(rows as never);
    }

    await db.from("market_event_scans").insert({
      city, model: MODEL, events_found: list.length, events_new: created,
      status: created === 0 && list.length === 0 ? "partial" : "success", ran_by: userId,
    } as never);
    await db.from("market_settings").update({ last_scan_at: new Date().toISOString(), city } as never).eq("singleton", true);
    await writeAudit(db, userId, "market.scan", "market_events", null, { city, found: list.length, created });

    return { found: list.length, created, city };
  });

// --------------------------------------------------------------- manual CRUD
export const upsertMarketEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid().optional(),
      title: z.string().trim().min(2).max(200),
      category: z.enum(EVENT_CATEGORIES),
      city: z.string().trim().max(80).optional(),
      venue: z.string().trim().max(200).optional().or(z.literal("")),
      start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      expected_attendance: z.number().int().min(0).max(10_000_000).nullable().optional(),
      impact_score: z.number().int().min(0).max(100),
      summary: z.string().trim().max(500).optional().or(z.literal("")),
      source_name: z.string().trim().max(120).optional().or(z.literal("")),
      source_url: z.string().trim().max(500).optional().or(z.literal("")),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { demandLevelFromScore, multiplierFor } = await import("./market.server");
    const { data: settings } = await db.from("market_settings").select("city").limit(1).maybeSingle();
    const end = data.end_date < data.start_date ? data.start_date : data.end_date;
    const payload = {
      title: data.title,
      category: data.category,
      city: data.city || (settings as any)?.city || "",
      venue: data.venue || null,
      start_date: data.start_date,
      end_date: end,
      expected_attendance: data.expected_attendance ?? null,
      impact_score: data.impact_score,
      demand_level: demandLevelFromScore(data.impact_score),
      suggested_multiplier: multiplierFor(data.impact_score, 0),
      summary: data.summary || null,
      source_name: data.source_name || "Added by staff",
      source_url: data.source_url || null,
      is_manual: true,
    };
    if (data.id) {
      const { error } = await db.from("market_events").update(payload as never).eq("id", data.id);
      if (error) throw error;
      await writeAudit(db, userId, "market.event.update", "market_event", data.id, { title: data.title });
      return { id: data.id };
    }
    const { data: row, error } = await db
      .from("market_events")
      .insert({ ...payload, created_by: userId, status: "confirmed" } as never)
      .select("id")
      .single();
    if (error) throw error;
    await writeAudit(db, userId, "market.event.create", "market_event", (row as any).id, { title: data.title });
    return { id: (row as any).id as string };
  });

export const setMarketEventStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), status: z.enum(["detected", "confirmed", "dismissed"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { error } = await db.from("market_events").update({ status: data.status } as never).eq("id", data.id);
    if (error) throw error;
    await writeAudit(db, userId, `market.event.${data.status}`, "market_event", data.id, {});
    return { ok: true };
  });

export const deleteMarketEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { error } = await db.from("market_events").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(db, userId, "market.event.delete", "market_event", data.id, {});
    return { ok: true };
  });

export const saveMarketSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      city: z.string().trim().max(80),
      state: z.string().trim().max(80).optional().or(z.literal("")),
      notify_min_impact: z.number().int().min(0).max(100),
      auto_scan_enabled: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { error } = await db
      .from("market_settings")
      .update({ city: data.city, state: data.state || null, notify_min_impact: data.notify_min_impact, auto_scan_enabled: data.auto_scan_enabled } as never)
      .eq("singleton", true);
    if (error) throw error;
    await writeAudit(db, userId, "market.settings.update", "market_settings", null, { city: data.city });
    return { ok: true };
  });

// --------------------------------------------------------------- one-click apply
export const applyEventPricing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      id: z.string().uuid(),
      multiplier: z.number().min(0.5).max(3),
      roomTypeIds: z.array(z.string().uuid()).min(1).max(50),
      push: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    const { data: allowed } = await db.rpc("has_min_role", { _user_id: userId, _min: "general_manager" });
    if (!allowed) throw new Error("Only a General Manager or above can publish rates.");

    const { data: event, error: evErr } = await db.from("market_events").select("*").eq("id", data.id).maybeSingle();
    if (evErr) throw evErr;
    if (!event) throw new Error("Event not found.");

    const { datesInRange } = await import("./market.server");
    const { applyPrice, pushRates } = await import("./revenue.server");

    const [{ data: types }, { data: revSettings }] = await Promise.all([
      db.from("room_types").select("id,name,base_price").in("id", data.roomTypeIds),
      db.from("revenue_settings").select("*"),
    ]);
    const rs = new Map((revSettings ?? []).map((s: any) => [s.room_type_id, s]));
    const days = datesInRange((event as any).start_date, (event as any).end_date);

    const applied: { roomType: string; price: number; nights: number }[] = [];
    for (const t of types ?? []) {
      const base = Number((t as any).base_price ?? 0);
      if (base <= 0) continue;
      const floor = Number(rs.get((t as any).id)?.min_price ?? Math.round(base * 0.7));
      const ceil = Number(rs.get((t as any).id)?.max_price ?? Math.round(base * 1.8));
      const price = Math.max(floor, Math.min(ceil, Math.round(base * data.multiplier)));
      for (const d of days) {
        await applyPrice(db, userId, (t as any).id, d, price, "market_event");
      }
      applied.push({ roomType: (t as any).name, price, nights: days.length });
    }

    if (data.push) {
      try {
        await pushRates(db, userId);
      } catch {
        /* channel push is best-effort; jobs retry with backoff */
      }
    }

    await db
      .from("market_events")
      .update({ status: "applied", applied_at: new Date().toISOString(), applied_by: userId, suggested_multiplier: data.multiplier } as never)
      .eq("id", data.id);
    await writeAudit(db, userId, "market.event.apply_pricing", "market_event", data.id, {
      multiplier: data.multiplier, nights: days.length, roomTypes: applied.map((a) => a.roomType),
    });

    return { applied, nights: days.length, pushed: data.push };
  });
