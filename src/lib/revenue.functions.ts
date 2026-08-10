import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

const uuid = z.string().uuid();

// --------------------------------------------------------------- dashboard
export const revenueDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.number().int().min(7).max(180).default(30) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const { isoDay, nightsBetween, channelOf } = await import("./revenue.server");
    const from = isoDay(-data.days);
    const today = isoDay(0);
    const horizon = isoDay(30);

    const [{ data: rooms }, { data: types }, { data: past }, { data: future }, { data: otaRes }] = await Promise.all([
      db.from("rooms").select("id,status,room_type_id"),
      db.from("room_types").select("id,name,base_price"),
      db.from("reservations").select("id,check_in,check_out,total,status,source,booking_type,room_id,room_type_id,created_at").gte("check_out", from).lte("check_in", today),
      db.from("reservations").select("id,check_in,check_out,total,status,source,booking_type,room_id,room_type_id,created_at").gt("check_in", today).lte("check_in", horizon),
      db.from("ota_reservations").select("gross_amount,commission_amount,check_in,connection_id,ota_connections(label)").gte("check_in", from),
    ]);

    const sellable = (rooms ?? []).filter((r: any) => r.status !== "out_of_service").length || 1;
    const live = (past ?? []).filter((r: any) => !["cancelled", "no_show"].includes(r.status));

    let roomNights = 0;
    let revenue = 0;
    const byChannel = new Map<string, { channel: string; bookings: number; revenue: number; nights: number }>();
    const byDay = new Map<string, { date: string; revenue: number; nights: number }>();

    for (const r of live) {
      const n = Math.max(1, nightsBetween(r.check_in, r.check_out));
      roomNights += n;
      revenue += Number(r.total ?? 0);
      const key = channelOf(r);
      const c = byChannel.get(key) ?? { channel: key, bookings: 0, revenue: 0, nights: 0 };
      c.bookings++; c.revenue += Number(r.total ?? 0); c.nights += n;
      byChannel.set(key, c);
      const perNight = Number(r.total ?? 0) / n;
      for (let i = 0; i < n; i++) {
        const d = new Date(new Date(r.check_in).getTime() + i * 86400000).toISOString().slice(0, 10);
        if (d < from || d > today) continue;
        const row = byDay.get(d) ?? { date: d, revenue: 0, nights: 0 };
        row.revenue += perNight; row.nights += 1;
        byDay.set(d, row);
      }
    }

    const capacity = sellable * data.days;
    const adr = roomNights > 0 ? revenue / roomNights : 0;
    const occupancy = capacity > 0 ? (roomNights / capacity) * 100 : 0;
    const revpar = capacity > 0 ? revenue / capacity : 0;

    // Pickup pace: bookings created in the last 7 days vs the 7 before that.
    const wk = isoDay(-7);
    const prevWk = isoDay(-14);
    const created = [...(past ?? []), ...(future ?? [])];
    const last7 = created.filter((r: any) => r.created_at >= wk).length;
    const prev7 = created.filter((r: any) => r.created_at >= prevWk && r.created_at < wk).length;

    // Forward-looking on-the-books occupancy for the next 30 nights.
    const forecast: { date: string; rooms: number; occupancy: number; revenue: number }[] = [];
    for (let i = 0; i < 30; i++) {
      const d = isoDay(i);
      const onBooks = (future ?? []).concat(live).filter((r: any) =>
        !["cancelled", "no_show"].includes(r.status) && r.check_in <= d && r.check_out > d,
      );
      const rev = onBooks.reduce((s: number, r: any) => {
        const n = Math.max(1, nightsBetween(r.check_in, r.check_out));
        return s + Number(r.total ?? 0) / n;
      }, 0);
      forecast.push({ date: d, rooms: onBooks.length, occupancy: (onBooks.length / sellable) * 100, revenue: Math.round(rev) });
    }

    const commission = (otaRes ?? []).reduce((s: number, r: any) => s + Number(r.commission_amount ?? 0), 0);
    const otaGross = (otaRes ?? []).reduce((s: number, r: any) => s + Number(r.gross_amount ?? 0), 0);

    return {
      days: data.days,
      sellable,
      kpis: {
        revenue: Math.round(revenue),
        adr: Math.round(adr),
        revpar: Math.round(revpar),
        occupancy: Number(occupancy.toFixed(1)),
        roomNights,
        commission: Math.round(commission),
        otaGross: Math.round(otaGross),
        directShare: revenue > 0 ? Number((((byChannel.get("Direct website")?.revenue ?? 0) / revenue) * 100).toFixed(1)) : 0,
        pace: { last7, prev7, delta: last7 - prev7 },
      },
      byChannel: [...byChannel.values()].sort((a, b) => b.revenue - a.revenue),
      trend: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date)).map((r) => ({ ...r, revenue: Math.round(r.revenue) })),
      forecast,
      roomTypes: (types ?? []).map((t: any) => ({ ...t, base_price: Number(t.base_price) })),
    };
  });

// --------------------------------------------------------------- settings
export const listRevenueSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [{ data: types }, { data: settings }] = await Promise.all([
      db.from("room_types").select("id,name,base_price,capacity").order("base_price"),
      db.from("revenue_settings").select("*"),
    ]);
    const map = new Map((settings ?? []).map((s: any) => [s.room_type_id, s]));
    return (types ?? []).map((t: any) => ({
      room_type_id: t.id,
      name: t.name,
      capacity: t.capacity,
      base_price: Number(t.base_price),
      min_price: Number(map.get(t.id)?.min_price ?? Math.round(Number(t.base_price) * 0.7)),
      max_price: Number(map.get(t.id)?.max_price ?? Math.round(Number(t.base_price) * 1.8)),
      target_occupancy: Number(map.get(t.id)?.target_occupancy ?? 75),
      aggressiveness: Number(map.get(t.id)?.aggressiveness ?? 1),
      auto_publish: Boolean(map.get(t.id)?.auto_publish ?? false),
      enabled: Boolean(map.get(t.id)?.enabled ?? true),
      configured: map.has(t.id),
    }));
  });

export const saveRevenueSetting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      room_type_id: uuid,
      min_price: z.number().min(0).max(10_000_000),
      max_price: z.number().min(0).max(10_000_000),
      target_occupancy: z.number().min(10).max(100),
      aggressiveness: z.number().min(0.2).max(3),
      auto_publish: z.boolean(),
      enabled: z.boolean(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (data.max_price > 0 && data.max_price < data.min_price) throw new Error("Ceiling price must be above the floor price.");
    const { data: out, error } = await supabase
      .from("revenue_settings")
      .upsert(data as never, { onConflict: "room_type_id" })
      .select()
      .single();
    if (error) throw error;
    await writeAudit(supabase, userId, "revenue.settings.save", "room_type", data.room_type_id, {
      auto_publish: data.auto_publish, target_occupancy: data.target_occupancy,
    });
    return out;
  });

// --------------------------------------------------------------- engine
export const generateRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.number().int().min(7).max(90).default(30) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { recommendPrice, isoDay, nightsBetween } = await import("./revenue.server");

    const [{ data: types }, { data: settings }, { data: rooms }, { data: res }] = await Promise.all([
      supabase.from("room_types").select("id,name,base_price"),
      supabase.from("revenue_settings").select("*"),
      supabase.from("rooms").select("id,room_type_id,status"),
      supabase
        .from("reservations")
        .select("check_in,check_out,status,room_id,room_type_id,created_at")
        .gte("check_out", isoDay(0))
        .lte("check_in", isoDay(data.days)),
    ]);
    const roomTypeOfRoom = new Map((rooms ?? []).map((r: any) => [r.id, r.room_type_id]));
    const stock = new Map<string, number>();
    for (const r of rooms ?? []) {
      if ((r as any).status === "out_of_service") continue;
      const k = (r as any).room_type_id;
      if (k) stock.set(k, (stock.get(k) ?? 0) + 1);
    }
    const sMap = new Map((settings ?? []).map((s: any) => [s.room_type_id, s]));
    const wk = isoDay(-7);
    const prevWk = isoDay(-14);
    const paceDelta =
      (res ?? []).filter((r: any) => r.created_at >= wk).length -
      (res ?? []).filter((r: any) => r.created_at >= prevWk && r.created_at < wk).length;

    const rows: any[] = [];
    for (const t of types ?? []) {
      const s = sMap.get((t as any).id);
      if (s && s.enabled === false) continue;
      const total = stock.get((t as any).id) ?? 0;
      if (total === 0) continue;
      for (let i = 1; i <= data.days; i++) {
        const day = isoDay(i);
        const sold = (res ?? []).filter(
          (r: any) =>
            !["cancelled", "no_show"].includes(r.status) &&
            (roomTypeOfRoom.get(r.room_id) ?? r.room_type_id) === (t as any).id &&
            r.check_in <= day &&
            r.check_out > day,
        ).length;
        const occ = (sold / total) * 100;
        const { data: currentPrice } = await supabase.rpc("effective_nightly_price", {
          _room_type_id: (t as any).id,
          _for_date: day,
        } as never);
        const current = Number(currentPrice ?? (t as any).base_price);
        const rec = recommendPrice({
          base: Number((t as any).base_price),
          current,
          occupancyPct: occ,
          targetOccupancy: Number(s?.target_occupancy ?? 75),
          aggressiveness: Number(s?.aggressiveness ?? 1),
          minPrice: Number(s?.min_price ?? 0),
          maxPrice: Number(s?.max_price ?? 0),
          daysOut: i,
          paceDelta,
        });
        if (Math.abs(rec.delta) < Math.max(50, current * 0.02)) continue; // ignore noise
        rows.push({
          room_type_id: (t as any).id,
          for_date: day,
          current_price: current,
          recommended_price: rec.price,
          occupancy_pct: Number(occ.toFixed(1)),
          pace_delta: paceDelta,
          reason: rec.reason,
          source: "engine",
          status: "pending",
        });
      }
    }

    await supabase.from("revenue_recommendations").delete().eq("status", "pending");
    if (rows.length) {
      const { error } = await supabase.from("revenue_recommendations").insert(rows as never);
      if (error) throw error;
    }
    await writeAudit(supabase, userId, "revenue.recommendations.generate", "revenue", null, { count: rows.length, days: data.days });

    // Auto-publish for room types the owner opted in for.
    const auto = rows.filter((r) => sMap.get(r.room_type_id)?.auto_publish);
    let published = 0;
    for (const r of auto) {
      await applyPrice(supabase, userId, r.room_type_id, r.for_date, r.recommended_price, "auto");
      published++;
    }
    if (published > 0) {
      await supabase
        .from("revenue_recommendations")
        .update({ status: "applied", applied_by: userId, applied_at: new Date().toISOString() } as never)
        .eq("status", "pending")
        .in("room_type_id", [...new Set(auto.map((r) => r.room_type_id))]);
      await pushRates(supabase, userId);
    }
    return { generated: rows.length, autoPublished: published, nights: data.days };
  });

export const listRecommendations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ status: z.enum(["pending", "applied", "dismissed"]).default("pending") }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("revenue_recommendations")
      .select("*, room_types(name)")
      .eq("status", data.status)
      .order("for_date")
      .limit(400);
    if (error) throw error;
    return rows ?? [];
  });

export const decideRecommendation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: uuid, action: z.enum(["apply", "dismiss"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: rec, error } = await supabase.from("revenue_recommendations").select("*").eq("id", data.id).single();
    if (error) throw error;
    if (data.action === "apply") {
      await applyPrice(supabase, userId, (rec as any).room_type_id, (rec as any).for_date, Number((rec as any).recommended_price), "manual");
      await pushRates(supabase, userId);
    }
    await supabase
      .from("revenue_recommendations")
      .update({
        status: data.action === "apply" ? "applied" : "dismissed",
        applied_by: userId,
        applied_at: new Date().toISOString(),
      } as never)
      .eq("id", data.id);
    await writeAudit(supabase, userId, `revenue.recommendation.${data.action}`, "revenue", data.id, {
      price: (rec as any).recommended_price, date: (rec as any).for_date,
    });
    return { ok: true };
  });

async function applyPrice(db: any, userId: string, roomTypeId: string, forDate: string, price: number, mode: string) {
  const name = `Revenue engine ${forDate}`;
  const { data: existing } = await db
    .from("ota_rate_rules")
    .select("id")
    .eq("kind", "promotional")
    .eq("room_type_id", roomTypeId)
    .eq("start_date", forDate)
    .eq("end_date", forDate)
    .maybeSingle();
  const payload = {
    name, kind: "promotional", room_type_id: roomTypeId, connection_id: null,
    start_date: forDate, end_date: forDate, days_of_week: [], adjustment_type: "amount",
    adjustment_value: 0, fixed_price: price, priority: 90, active: true, created_by: userId,
  };
  if (existing?.id) await db.from("ota_rate_rules").update(payload).eq("id", existing.id);
  else await db.from("ota_rate_rules").insert(payload);
  return mode;
}

async function pushRates(db: any, userId: string) {
  const { enqueueJob, processDueJobs } = await import("./ota/sync.server");
  const { data: conns } = await db.from("ota_connections").select("id, sync_settings").eq("status", "connected");
  for (const c of conns ?? []) {
    if ((c.sync_settings as any)?.push_rates === false) continue;
    await enqueueJob(db, c.id, "push_rates", {}, userId);
  }
  await processDueJobs(db, 20);
}

// --------------------------------------------------------------- AI advisor
export const revenueAiAdvice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured.");
    const { isoDay, nightsBetween, channelOf } = await import("./revenue.server");

    const [{ data: res }, { data: types }, { data: rooms }, { data: recs }] = await Promise.all([
      db.from("reservations").select("check_in,check_out,total,status,source,booking_type,created_at").gte("check_out", isoDay(-45)).limit(500),
      db.from("room_types").select("name,base_price"),
      db.from("rooms").select("id,status"),
      db.from("revenue_recommendations").select("for_date,current_price,recommended_price,occupancy_pct,reason").eq("status", "pending").limit(40),
    ]);
    const snapshot = {
      today: isoDay(0),
      rooms_sellable: (rooms ?? []).filter((r: any) => r.status !== "out_of_service").length,
      room_types: types ?? [],
      pending_recommendations: recs ?? [],
      bookings: (res ?? []).map((r: any) => ({
        channel: channelOf(r), nights: nightsBetween(r.check_in, r.check_out),
        total: Number(r.total ?? 0), check_in: r.check_in, status: r.status, booked_on: r.created_at?.slice(0, 10),
      })),
    };

    const ai = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
      body: JSON.stringify({
        model: "openai/gpt-5.6-sol",
        input: [
          {
            role: "system",
            content:
              "You are the Revenue Manager for an Indian hotel using AI Hotel OS. Currency is INR (₹). " +
              "Analyse ADR, RevPAR, occupancy, booking pace, channel mix and OTA commission leakage. " +
              'Return STRICT JSON only: {"summary":string,"insights":[{"title":string,"body":string,"severity":"info"|"warn"|"critical","category":"pricing"|"demand"|"channel"|"forecast"|"cost"}]}. ' +
              "Give 4-6 insights; each body is at most 2 sentences with one concrete action.",
          },
          { role: "user", content: `Revenue snapshot:\n${JSON.stringify(snapshot)}` },
        ],
      }),
    });
    if (ai.status === 429) throw new Error("AI rate limit reached. Try again shortly.");
    if (ai.status === 402) throw new Error("AI credits exhausted. Add credits to continue using AI features.");
    if (!ai.ok) throw new Error(`AI request failed (${ai.status}).`);
    const json = (await ai.json()) as any;
    const text: string =
      json.output_text ??
      (json.output ?? []).flatMap((o: any) => o?.content ?? []).map((c: any) => c?.text ?? "").join("") ??
      "";
    const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    try {
      const parsed = JSON.parse(cleaned);
      return { summary: String(parsed.summary ?? ""), insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 8) : [] };
    } catch {
      return { summary: cleaned.slice(0, 800), insights: [] };
    }
  });
