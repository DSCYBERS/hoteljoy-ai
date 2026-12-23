import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

export const LOYALTY_TIERS = ["standard", "silver", "gold", "platinum"] as const;
export type LoyaltyTier = (typeof LOYALTY_TIERS)[number];

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(""));

const guestSchema = z.object({
  id: z.string().uuid().optional(),
  full_name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email").max(255).optional().or(z.literal("")),
  phone: optionalText(40),
  nationality: optionalText(80),
  id_document: optionalText(80),
  id_document_url: optionalText(500),
  notes: optionalText(2000),
  loyalty_tier: z.enum(LOYALTY_TIERS).optional(),
  is_vip: z.boolean().optional(),
  is_blacklisted: z.boolean().optional(),
  company_id: z.string().uuid().nullable().optional(),
  company_contact_id: z.string().uuid().nullable().optional(),
  preferences: z
    .object({
      bed_type: z.string().trim().max(60).optional(),
      dietary: z.string().trim().max(120).optional(),
      allergies: z.string().trim().max(200).optional(),
      smoking: z.boolean().optional(),
      floor_preference: z.string().trim().max(60).optional(),
    })
    .optional(),
});

const NULLABLE_TEXT = ["email", "phone", "nationality", "id_document", "id_document_url", "notes"] as const;

/** Guest directory with search + segment filters. */
/** Guest directory with search + segment filters. */
export const listGuestsRich = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        search: z.string().trim().max(120).optional(),
        segment: z.enum(["all", "vip", "blacklisted", "corporate", "loyalty"]).optional(),
        tier: z.enum(["all", ...LOYALTY_TIERS]).optional(),
        limit: z.coerce.number().int().positive().max(100).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      })
      .optional()
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const limit = data?.limit ?? 20;
    const offset = data?.offset ?? 0;
    let q = context.supabase
      .from("guests")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const term = data?.search?.trim();
    if (term) {
      const esc = term.replace(/[%,()]/g, " ");
      q = q.or(`full_name.ilike.%${esc}%,email.ilike.%${esc}%,phone.ilike.%${esc}%,id_document.ilike.%${esc}%`);
    }
    if (data?.segment === "vip") q = q.eq("is_vip", true);
    if (data?.segment === "blacklisted") q = q.eq("is_blacklisted", true);
    if (data?.segment === "corporate") q = q.not("company_id", "is", null);
    if (data?.segment === "loyalty") q = q.neq("loyalty_tier", "standard");
    if (data?.tier && data.tier !== "all") q = q.eq("loyalty_tier", data.tier);

    const { data: rows, error, count } = await q;
    if (error) throw new Error(error.message);
    return { rows: rows ?? [], totalCount: count ?? 0 };
  });


/** Full guest profile: details, stay history, invoices and lifetime value. */
export const getGuest = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: guest, error } = await supabase
      .from("guests")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!guest) return null;

    const [reservations, invoices, complaints] = await Promise.all([
      supabase
        .from("reservations")
        .select("id, check_in, check_out, status, total, booking_type, rooms(number)")
        .eq("guest_id", data.id)
        .order("check_in", { ascending: false })
        .limit(100),
      supabase
        .from("invoices")
        .select("id, invoice_number, total, status, issued_at, bill_to_type, bill_to_name")
        .eq("guest_id", data.id)
        .order("issued_at", { ascending: false })
        .limit(100),
      supabase
        .from("complaints")
        .select("id, subject, severity, status, created_at")
        .eq("guest_id", data.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const res = reservations.data ?? [];
    const inv = invoices.data ?? [];
    const stays = res.filter((r) => r.status === "checked_out").length;
    const lifetimeValue = inv.reduce((s, i) => s + Number(i.total || 0), 0);
    const upcoming = res.filter((r) => ["pending", "confirmed"].includes(r.status as string)).length;
    const lastStay = res.find((r) => r.status === "checked_out")?.check_out ?? null;

    return {
      guest,
      reservations: res,
      invoices: inv,
      complaints: complaints.data ?? [],
      stats: { stays, upcoming, lifetimeValue, totalBookings: res.length, lastStay },
    };
  });

export const upsertGuestFull = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => guestSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const payload: Record<string, unknown> = { ...data };
    for (const k of NULLABLE_TEXT) if (payload[k] === "") payload[k] = null;
    if (payload["preferences"] === undefined) delete payload["preferences"];

    // Duplicate guard on email/phone.
    const dupOr: string[] = [];
    if (payload["email"]) dupOr.push(`email.eq.${payload["email"]}`);
    if (payload["phone"]) dupOr.push(`phone.eq.${payload["phone"]}`);
    if (dupOr.length > 0) {
      let dupQ = supabase.from("guests").select("id, full_name").or(dupOr.join(","));
      if (data.id) dupQ = dupQ.neq("id", data.id);
      const { data: dupes } = await dupQ.limit(1);
      if (dupes && dupes.length > 0) {
        throw new Error(`A guest with this email or phone already exists: ${dupes[0]!.full_name}`);
      }
    }

    let out: { id: string; full_name: string } | null = null;
    if (data.id) {
      const { data: r, error } = await supabase
        .from("guests")
        .update(payload as never)
        .eq("id", data.id)
        .select("id, full_name")
        .single();
      if (error) throw new Error(error.message);
      out = r;
    } else {
      delete payload["id"];
      const { data: r, error } = await supabase
        .from("guests")
        .insert(payload as never)
        .select("id, full_name")
        .single();
      if (error) throw new Error(error.message);
      out = r;
    }

    await writeAudit(supabase, userId, data.id ? "guest.update" : "guest.create", "guest", out!.id, {
      name: out!.full_name,
    });
    return out!;
  });

/** Toggle VIP / blacklist / loyalty tier from the list or profile. */
export const setGuestFlags = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        id: z.string().uuid(),
        is_vip: z.boolean().optional(),
        is_blacklisted: z.boolean().optional(),
        loyalty_tier: z.enum(LOYALTY_TIERS).optional(),
        reason: z.string().trim().max(300).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const patch: Record<string, unknown> = {};
    if (data.is_vip !== undefined) patch["is_vip"] = data.is_vip;
    if (data.is_blacklisted !== undefined) patch["is_blacklisted"] = data.is_blacklisted;
    if (data.loyalty_tier !== undefined) patch["loyalty_tier"] = data.loyalty_tier;
    if (Object.keys(patch).length === 0) return { ok: true };

    const { error } = await supabase.from("guests").update(patch as never).eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(supabase, userId, "guest.flags", "guest", data.id, {
      ...patch,
      reason: data.reason ?? null,
    });
    return { ok: true };
  });

/** Delete a guest — blocked when history exists, to avoid orphaning records. */
export const deleteGuest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: canDelete } = await supabase.rpc("has_min_role", {
      _user_id: userId,
      _min: "general_manager",
    });
    if (!canDelete) throw new Error("Only managers and above can delete guests.");

    const [{ count: resCount }, { count: invCount }] = await Promise.all([
      supabase.from("reservations").select("*", { count: "exact", head: true }).eq("guest_id", data.id),
      supabase.from("invoices").select("*", { count: "exact", head: true }).eq("guest_id", data.id),
    ]);
    if ((resCount ?? 0) > 0 || (invCount ?? 0) > 0) {
      throw new Error("This guest has bookings or invoices and cannot be deleted. Blacklist them instead.");
    }

    const { error } = await supabase.from("guests").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    await writeAudit(supabase, userId, "guest.delete", "guest", data.id, {});
    return { ok: true };
  });

/** Short-lived signed URL for a private ID document. */
export const getGuestDocumentUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ path: z.string().trim().min(1).max(500) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: signed, error } = await context.supabase.storage
      .from("guest-documents")
      .createSignedUrl(data.path, 300);
    if (error) throw new Error(error.message);
    return { url: signed.signedUrl };
  });

export const listCompanyOptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("companies")
      .select("id, name")
      .eq("active", true)
      .order("name");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const listCompanyContactOptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ companyId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("company_contacts")
      .select("id, full_name, employee_id, department")
      .eq("company_id", data.companyId)
      .eq("active", true)
      .order("full_name");
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

