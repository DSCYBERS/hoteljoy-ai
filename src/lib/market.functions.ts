import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { generateText } from "ai";
import { AI_MODEL, aiApiKey, createAiProvider } from "./ai-gateway.server";
import { writeAudit } from "./audit.server";
import { neonSql } from "./neon-db.server";
import { getUserOpenRouterKey } from "./ai-credentials.server";

const EVENT_CATEGORIES = [
  "concert", "sports", "conference", "exhibition", "festival",
  "wedding_season", "religious", "political", "public_holiday", "other",
] as const;

const MODEL = AI_MODEL;

const MARKET_EVENT_SOURCES = [
  { name: "BookMyShow", url: "https://in.bookmyshow.com/events" },
  { name: "District by Zomato", url: "https://www.district.in/events" },
  { name: "AllEvents.in", url: "https://allevents.in" },
  { name: "Townscript", url: "https://www.townscript.com" },
  { name: "Insider.in", url: "https://insider.in" },
  { name: "MeraEvents", url: "https://www.meraevents.com" },
  { name: "10Times", url: "https://10times.com" },
  { name: "Meetup", url: "https://www.meetup.com/find" },
  { name: "Cvent", url: "https://www.cvent.com/en/events" },
  { name: "Eventbrite", url: "https://www.eventbrite.com/d/india--events" },
] as const;

async function discoverTicketmaster(city: string, from: string, to: string) {
  const apiKey = process.env.TICKETMASTER_API_KEY;
  if (!apiKey) return { status: "not_configured", events: [] as any[], detail: "TICKETMASTER_API_KEY is not configured" };
  const url = new URL("https://app.ticketmaster.com/discovery/v2/events.json");
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("city", city);
  url.searchParams.set("startDateTime", `${from}T00:00:00Z`);
  url.searchParams.set("endDateTime", `${to}T23:59:59Z`);
  url.searchParams.set("size", "100");
  url.searchParams.set("sort", "date,asc");
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) return { status: "error", events: [] as any[], detail: `Ticketmaster responded ${response.status}` };
  const payload = await response.json() as any;
  const events = (payload?._embedded?.events ?? []).flatMap((event: any) => {
    const start = event?.dates?.start?.localDate;
    if (!start) return [];
    const venue = event?._embedded?.venues?.[0];
    return [{
      title: String(event.name ?? "").slice(0, 200),
      category: "other",
      venue: venue?.name ?? null,
      start_date: start,
      end_date: event?.dates?.end?.localDate ?? start,
      expected_attendance: null,
      impact_score: 50,
      summary: "Ticketed event listing. Attendance and hotel demand impact have not been independently verified.",
      source_name: "Ticketmaster",
      source_url: event.url ?? null,
    }];
  });
  return { status: "success", events, detail: null as string | null };
}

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
    const ownerUserId = context.authSession.user.id;
    const { multiplierFor, datesInRange } = await import("./market.server");
    const from = isoDay(-7);
    const to = isoDay(180);
    const sourceErrors: string[] = [];
    const safe = async <T,>(source: string, fallback: T, task: () => Promise<T>): Promise<T> => {
      try { return await task(); }
      catch (error: any) {
        sourceErrors.push(`${source}: ${String(error?.message ?? error).slice(0, 140)}`);
        return fallback;
      }
    };
    const hasNeon = Boolean(process.env.DATABASE_URL);
    const [settingsRows, events, scans, typesResult, revResult, occ] = await Promise.all([
      hasNeon
        ? safe("Market settings", [] as any[], () => neonSql`select * from public.market_settings where owner_user_id = ${ownerUserId} limit 1`)
        : Promise.resolve([]),
      hasNeon
        ? safe("Market events", [] as any[], () => neonSql`select * from public.market_events where owner_user_id = ${ownerUserId} and end_date >= ${from}::date order by start_date asc limit 200`)
        : Promise.resolve([]),
      hasNeon
        ? safe("Market scans", [] as any[], () => neonSql`select * from public.market_event_scans where owner_user_id = ${ownerUserId} order by created_at desc limit 10`)
        : Promise.resolve([]),
      safe("Hotel room types", [] as { id: string; name: string; base_price: number }[], async () => {
        const { data, error } = await db.from("room_types").select("id,name,base_price").order("base_price");
        if (error) throw error;
        return data ?? [];
      }),
      safe("Revenue settings", [] as any[], async () => {
        const { data, error } = await db.from("revenue_settings").select("*");
        if (error) throw error;
        return data ?? [];
      }),
      safe("Reservations", { sellable: 0, occupied: new Map<string, number>() }, () => occupancyByDate(db, from, to)),
    ]);
    const types = typesResult;
    const revSettings = revResult;
    const settings = settingsRows[0] ?? null;

    const rs = new Map((revSettings ?? []).map((s: any) => [s.room_type_id, s]));
    const roomTypes = (types ?? []).map((t: any) => ({
      id: t.id as string,
      name: t.name as string,
      base_price: Number(t.base_price ?? 0),
      min_price: Number(rs.get(t.id)?.min_price ?? Math.round(Number(t.base_price ?? 0) * 0.7)),
      max_price: Number(rs.get(t.id)?.max_price ?? Math.round(Number(t.base_price ?? 0) * 1.8)),
    }));

    const enriched = (events ?? []).map((e: any) => {
      const startDate = e.start_date instanceof Date ? e.start_date.toISOString().slice(0, 10) : String(e.start_date).slice(0, 10);
      const endDate = e.end_date instanceof Date ? e.end_date.toISOString().slice(0, 10) : String(e.end_date).slice(0, 10);
      const days = datesInRange(startDate, endDate);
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
        start_date: startDate,
        end_date: endDate,
        impact_score: Number(e.impact_score),
        suggested_multiplier: suggested,
        nights,
        avgOccupancy: Number(avgOcc.toFixed(1)),
        marketGap: Number(Math.max(0, 100 - avgOcc).toFixed(1)),
        upliftPotential,
        daysOut: Math.round((new Date(`${e.start_date}T00:00:00Z`).getTime() - Date.now()) / 86400000),
        confidence: e.source_url && e.expected_attendance ? "source-backed" : e.source_url ? "source-linked" : "needs verification",
      };
    });

    const averageBookedOccupancy = (days: number) => {
      const values = Array.from({ length: days }, (_, index) => {
        const date = isoDay(index);
        return ((occ.occupied.get(date) ?? 0) / occ.sellable) * 100;
      });
      return values.length ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)) : 0;
    };
    const next7Occupancy = averageBookedOccupancy(7);
    const next30Occupancy = averageBookedOccupancy(30);
    const highDemandEvents = enriched.filter((event: any) => ["high", "extreme"].includes(event.demand_level));
    const sourceBackedEvents = enriched.filter((event: any) => event.confidence === "source-backed").length;
    const next30EventNights = enriched
      .filter((event: any) => event.daysOut >= 0 && event.daysOut <= 30)
      .reduce((sum: number, event: any) => sum + Math.min(event.nights, 31), 0);
    const marketPulse = next7Occupancy >= 80 || highDemandEvents.length >= 3
      ? "high-pressure"
      : next7Occupancy >= 60 || highDemandEvents.length > 0
        ? "building"
        : "open";

    return {
      dataError: sourceErrors.length ? sourceErrors.join(" | ").slice(0, 400) : undefined,
      insufficientData: !hasNeon || (events ?? []).length === 0,
      diagnostics: {
        databaseConfigured: hasNeon,
        ticketmasterConfigured: Boolean(process.env.TICKETMASTER_API_KEY),
        monitoredSources: MARKET_EVENT_SOURCES.map((s) => s.name),
        localInventoryActive: (types ?? []).length > 0,
        sourceHealth: hasNeon ? "connected" : "insufficient_data",
      },
      settings: settings ?? null,
      sellable: occ.sellable,
      roomTypes,
      events: enriched,
      scans: scans ?? [],
      analytics: {
        todayOccupancy: Number((((occ.occupied.get(isoDay(0)) ?? 0) / occ.sellable) * 100).toFixed(1)),
        next7Occupancy,
        next30Occupancy,
        occupancyDelta: Number((next7Occupancy - next30Occupancy).toFixed(1)),
        highDemandEvents: highDemandEvents.length,
        next30EventNights,
        sourceBackedEvents,
        totalTrackedEvents: enriched.length,
        marketPulse,
        asOf: new Date().toISOString(),
      },
    };
  });

// --------------------------------------------------------------- AI web scan
export const scanCityEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      city: z.string().trim().min(2).max(80).optional(),
      horizonDays: z.number().int().min(14).max(180).default(90),
    }).parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    try {
    const { data: allowed } = await db.rpc("has_min_role", { _user_id: userId, _min: "general_manager" });
    if (!allowed) return { ok: false, error: "Only a General Manager or above can run a market scan." };

    const settingsRows = await neonSql`select * from public.market_settings where owner_user_id = ${context.authSession.user.id} limit 1`;
    const settings = settingsRows[0] ?? null;
    const { data: hotel } = await db.from("hotel_settings").select("city,state,legal_name").limit(1).maybeSingle();
    const city = data.city || (settings as any)?.city || (hotel as any)?.city || "";
    if (!city) return { ok: false, error: "Set your city in Market settings first." };
    const state = (settings as any)?.state || (hotel as any)?.state || "";

    const key = (await getUserOpenRouterKey(context.authSession.user.id)) ?? aiApiKey();
    if (!key) return { ok: false, error: "AI is not configured. Set GEMINI_API_KEY or save a Gemini API key in Settings → AI Manager provider." };

    const today = isoDay(0);
    const until = isoDay(data.horizonDays);
    const ticketmaster = await discoverTicketmaster(city, today, until);
    const SOURCE_SITES = MARKET_EVENT_SOURCES.map((source) => `${source.name} (${source.url})`);
    const prompt = `You are a hotel revenue-management market analyst. Research publicly known upcoming events, conferences, concerts, sports fixtures, exhibitions, festivals, religious gatherings, wedding-season peaks and public holidays in and around ${city}${state ? `, ${state}` : ""}, India that fall between ${today} and ${until} and that would raise hotel demand.

Check every listed source for this scan, not just one source. If a source has no relevant listing, continue to the next source. Only attribute an event to a source when the event is supported by that source, and never invent an exact listing URL.

Draw on the kinds of listings published by these event/ticketing platforms and set source_name to the platform or organiser you associate the event with: ${SOURCE_SITES.join(", ")}. Also consider official tourism boards, convention centres and news coverage. Where you know the typical listing page, put it in source_url.

Return ONLY a JSON array (no prose) of up to 15 objects with exactly these keys:
{"title": string, "category": one of ${EVENT_CATEGORIES.join("|")}, "venue": string|null, "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "expected_attendance": number|null, "impact_score": integer 0-100 (hotel demand impact), "summary": string (max 220 chars, why it moves demand and which guest segment), "source_name": string (platform, organiser, tourism board or news outlet), "source_url": string|null}

Rules: dates must be inside the window; skip anything you are not reasonably confident about; never list the same event twice under different names; prefer high-impact, multi-day or large-attendance events; annual recurring festivals and holidays are valid when their date is well established.`;


    const gateway = createAiProvider(key);
    let raw = "";
    try {
      if (ticketmaster.status === "success") {
        raw = JSON.stringify(ticketmaster.events);
      } else {
        const { text } = await generateText({ model: gateway(MODEL), prompt, maxOutputTokens: 2048, temperature: 0.2 });
        raw = text;
      }
    } catch (err: any) {
      if (process.env.DATABASE_URL) {
        try {
          await neonSql`
            insert into public.market_event_scans (owner_user_id, city, model, status, error, ran_by)
            values (${context.authSession.user.id}, ${city}, ${MODEL}, 'failed', ${String(err?.message ?? err).slice(0, 500)}, ${userId})
          `;
        } catch {
          // Ignore non-fatal scan failure logging error.
        }
      }
      const providerMessage = String(err?.message ?? err);
      if (providerMessage.includes("more credits") || providerMessage.includes("402") || providerMessage.includes("429")) {
        return { ok: false, error: "Gemini quota or rate limit reached for this scan. Check your Gemini API key in Settings → AI Manager provider." };
      }
      return { ok: false, error: "Market research failed while contacting Gemini. Check your Gemini API key in Settings and try again." };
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
    const existingRows = await neonSql`
      select title, start_date, end_date from public.market_events
      where owner_user_id = ${context.authSession.user.id} and end_date >= ${today}::date
    `;
    const existing: { key: string; start: string; end: string }[] = existingRows.map((e: any) => ({ key: normTitle(String(e.title)), start: String(e.start_date), end: String(e.end_date) }));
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

      try {
        await neonSql`
          insert into public.market_events (owner_user_id, title, category, city, venue, start_date, end_date, expected_attendance, impact_score, demand_level, suggested_multiplier, summary, source_name, source_url, is_manual, status, created_by)
          values (${context.authSession.user.id}, ${e.title}, ${e.category}, ${city}, ${e.venue ?? null}, ${e.start_date}::date, ${end}::date, ${e.expected_attendance ?? null}, ${e.impact_score}, ${demandLevelFromScore(e.impact_score)}, ${multiplierFor(e.impact_score, 0)}, ${e.summary ?? null}, ${e.source_name ?? "AI market research"}, ${e.source_url ?? null}, false, 'detected', ${userId})
          on conflict (owner_user_id, title, start_date, city) do nothing
        `;
      } catch { continue; }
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

    await neonSql`
      insert into public.market_event_scans (owner_user_id, city, model, events_found, events_new, status, ran_by)
      values (${context.authSession.user.id}, ${city}, ${MODEL}, ${list.length}, ${created}, ${created === 0 && list.length === 0 ? "partial" : "success"}, ${userId})
    `;
    await neonSql`
      insert into public.market_settings (owner_user_id, city, state, last_scan_at)
      values (${context.authSession.user.id}, ${city}, ${state || null}, now())
      on conflict (owner_user_id) do update set city = excluded.city, state = excluded.state, last_scan_at = now(), updated_at = now()
    `;
    await writeAudit(db, userId, "market.scan", "market_events", null, { city, found: list.length, created });

    return { ok: true, found: list.length, created, city, sources: [{ name: "Ticketmaster", status: ticketmaster.status, detail: ticketmaster.detail }], sourcesChecked: ticketmaster.status === "success" ? ["Ticketmaster"] : [] };
    } catch {
      return { ok: false, error: "Market scan could not complete. Check your city, permissions, database connection, and OpenRouter key, then try again." };
    }
  });

// --------------------------------------------------------------- manual CRUD
export const upsertMarketEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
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
    const settingsRows = await neonSql`select city from public.market_settings where owner_user_id = ${context.authSession.user.id} limit 1`;
    const settings = settingsRows[0] ?? null;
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
      await neonSql`
        update public.market_events set title = ${payload.title}, category = ${payload.category}, city = ${payload.city}, venue = ${payload.venue}, start_date = ${payload.start_date}::date, end_date = ${payload.end_date}::date, expected_attendance = ${payload.expected_attendance}, impact_score = ${payload.impact_score}, demand_level = ${payload.demand_level}, suggested_multiplier = ${payload.suggested_multiplier}, summary = ${payload.summary}, source_name = ${payload.source_name}, source_url = ${payload.source_url}, is_manual = true, updated_at = now()
        where id = ${data.id}::uuid and owner_user_id = ${context.authSession.user.id}
      `;
      await writeAudit(db, userId, "market.event.update", "market_event", data.id, { title: data.title });
      return { id: data.id };
    }
    const rows = await neonSql`
      insert into public.market_events (owner_user_id, title, category, city, venue, start_date, end_date, expected_attendance, impact_score, demand_level, suggested_multiplier, summary, source_name, source_url, is_manual, status, created_by)
      values (${context.authSession.user.id}, ${payload.title}, ${payload.category}, ${payload.city}, ${payload.venue}, ${payload.start_date}::date, ${payload.end_date}::date, ${payload.expected_attendance}, ${payload.impact_score}, ${payload.demand_level}, ${payload.suggested_multiplier}, ${payload.summary}, ${payload.source_name}, ${payload.source_url}, true, 'confirmed', ${userId})
      returning id
    `;
    await writeAudit(db, userId, "market.event.create", "market_event", String(rows[0].id), { title: data.title });
    return { id: String(rows[0].id) };
  });

export const setMarketEventStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({ id: z.string().uuid(), status: z.enum(["detected", "confirmed", "dismissed"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    await neonSql`
      update public.market_events set status = ${data.status}, updated_at = now()
      where id = ${data.id}::uuid and owner_user_id = ${context.authSession.user.id}
    `;
    await writeAudit(db, userId, `market.event.${data.status}`, "market_event", data.id, {});
    return { ok: true };
  });

export const deleteMarketEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    await neonSql`delete from public.market_events where id = ${data.id}::uuid and owner_user_id = ${context.authSession.user.id}`;
    await writeAudit(db, userId, "market.event.delete", "market_event", data.id, {});
    return { ok: true };
  });

export const saveMarketSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z.object({
      city: z.string().trim().max(80),
      state: z.string().trim().max(80).optional().or(z.literal("")),
      notify_min_impact: z.number().int().min(0).max(100),
      auto_scan_enabled: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase: db, userId } = context;
    await neonSql`
      insert into public.market_settings (owner_user_id, city, state, notify_min_impact, auto_scan_enabled)
      values (${context.authSession.user.id}, ${data.city}, ${data.state || null}, ${data.notify_min_impact}, ${data.auto_scan_enabled})
      on conflict (owner_user_id) do update set city = excluded.city, state = excluded.state, notify_min_impact = excluded.notify_min_impact, auto_scan_enabled = excluded.auto_scan_enabled, updated_at = now()
    `;
    await writeAudit(db, userId, "market.settings.update", "market_settings", null, { city: data.city });
    return { ok: true };
  });

// --------------------------------------------------------------- one-click apply
export const applyEventPricing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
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

    const eventRows = await neonSql`
      select * from public.market_events where id = ${data.id}::uuid and owner_user_id = ${context.authSession.user.id} limit 1
    `;
    const event = eventRows[0] as any;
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

    await neonSql`
      update public.market_events set status = 'applied', applied_at = now(), applied_by = ${userId}, suggested_multiplier = ${data.multiplier}, updated_at = now()
      where id = ${data.id}::uuid and owner_user_id = ${context.authSession.user.id}
    `;
    await writeAudit(db, userId, "market.event.apply_pricing", "market_event", data.id, {
      multiplier: data.multiplier, nights: days.length, roomTypes: applied.map((a) => a.roomType),
    });

    return { applied, nights: days.length, pushed: data.push };
  });
