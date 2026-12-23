import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { assertStaffRole } from "./staff-role-auth.server";

const uuid = z.string().uuid();

async function assertConciergeConfigAdmin(context: any) {
  await assertStaffRole(
    context,
    ["super_admin", "hotel_owner", "general_manager"],
    "Only managers, owners, or admins can modify property concierge configuration.",
  );
}

export const getPropertyConciergeConfigFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const { decryptSecret, maskSecret } = await import("./room-qr/crypto.server");

    const property = await getOrBootstrapDefaultProperty(context.supabase);
    const [wifiRows, facilities, nearby, kb] = await Promise.all([
      neonSql`select * from public.property_wifi_profiles where property_id = ${property.id}::uuid order by is_default desc, created_at asc`,
      neonSql`select * from public.property_facilities where property_id = ${property.id}::uuid order by sort_order asc, name asc`,
      neonSql`select * from public.nearby_attractions where property_id = ${property.id}::uuid order by is_featured desc, distance_meters asc`,
      neonSql`select * from public.property_knowledge_base where property_id = ${property.id}::uuid order by category asc, title asc`,
    ]);

    const wifiProfiles = wifiRows.map((w: any) => ({
      id: w.id,
      name: w.name,
      ssid: w.ssid,
      security_type: w.security_type,
      masked_password: maskSecret(decryptSecret(w.encrypted_password)),
      has_password: Boolean(w.encrypted_password),
      captive_portal_url: w.captive_portal_url,
      instructions: w.instructions,
      bandwidth_mbps: w.bandwidth_mbps,
      floor_scope: w.floor_scope ?? [],
      is_default: w.is_default,
      is_active: w.is_active,
      updated_at: w.updated_at,
    }));

    return { property, wifiProfiles, facilities, nearbyAttractions: nearby, knowledgeBase: kb };
  });

export const updatePropertyLocationAndBrandingFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        name: z.string().trim().min(2).max(160),
        address: z.string().max(300).default(""),
        city: z.string().max(100).nullable().optional(),
        state: z.string().max(100).nullable().optional(),
        phone: z.string().max(40).nullable().optional(),
        support_email: z.string().email().max(255).nullable().optional().or(z.literal("")),
        latitude: z.number().min(-90).max(90).nullable().optional(),
        longitude: z.number().min(-180).max(180).nullable().optional(),
        currency: z.string().trim().min(3).max(6).default("INR"),
        timezone: z.string().trim().min(2).max(64).default("Asia/Kolkata"),
        check_in_time: z.string().default("14:00"),
        check_out_time: z.string().default("11:00"),
        primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#102923"),
        accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#c79b4b"),
        welcomeTitle: z.string().max(120).default("Welcome to your room"),
        qr_concierge_enabled: z.boolean().default(true),
        allow_room_charge: z.boolean().default(true),
        allow_pay_now: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const { computeVerifiedDistance, buildDirectionsUrl } = await import("./room-qr/geo.server");

    const property = await getOrBootstrapDefaultProperty(context.supabase);
    const branding = JSON.stringify({
      ...property.branding,
      primaryColor: data.primaryColor,
      accentColor: data.accentColor,
      welcomeTitle: data.welcomeTitle,
    });
    const settings = JSON.stringify({
      ...property.settings,
      qr_concierge_enabled: data.qr_concierge_enabled,
      allow_room_charge: data.allow_room_charge,
      allow_pay_now: data.allow_pay_now,
    });

    const rows = await neonSql`
      update public.properties set
        name = ${data.name},
        address = ${data.address},
        city = ${data.city ?? null},
        state = ${data.state ?? null},
        phone = ${data.phone ?? null},
        support_email = ${data.support_email || null},
        latitude = ${data.latitude ?? null},
        longitude = ${data.longitude ?? null},
        currency = ${data.currency},
        timezone = ${data.timezone},
        check_in_time = ${data.check_in_time}::time,
        check_out_time = ${data.check_out_time}::time,
        branding = ${branding}::jsonb,
        settings = ${settings}::jsonb,
        updated_at = now()
      where id = ${property.id}::uuid
      returning *
    `;

    // Recompute verified distances for nearby attractions if property coords exist
    if (data.latitude != null && data.longitude != null) {
      const places = await neonSql`
        select id, name, latitude, longitude from public.nearby_attractions where property_id = ${property.id}::uuid
      `;
      for (const p of places) {
        const dist = await computeVerifiedDistance(
          { lat: data.latitude, lng: data.longitude },
          { lat: Number(p.latitude), lng: Number(p.longitude) },
        );
        const dirUrl = buildDirectionsUrl({
          originLat: data.latitude,
          originLng: data.longitude,
          destLat: Number(p.latitude),
          destLng: Number(p.longitude),
          destName: p.name,
        });
        await neonSql`
          update public.nearby_attractions set
            distance_meters = ${dist.distanceMeters},
            walk_minutes = ${dist.walkMinutes},
            drive_minutes = ${dist.driveMinutes},
            distance_source = ${dist.source},
            directions_url = ${dirUrl},
            distance_verified_at = now()
          where id = ${p.id}::uuid
        `;
      }
    }

    await writeAudit(context.supabase, context.userId, "property.concierge_config.update", "property", property.id, {
      name: data.name,
    });
    return rows[0];
  });

export const upsertWifiProfileFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        name: z.string().trim().min(2).max(100),
        ssid: z.string().trim().min(1).max(64),
        security_type: z.enum(["WPA", "WPA2", "WPA3", "NOPASS", "CAPTIVE_PORTAL"]).default("WPA2"),
        password: z.string().max(128).optional().or(z.literal("")),
        captive_portal_url: z.string().max(300).nullable().optional(),
        instructions: z.string().max(500).nullable().optional(),
        bandwidth_mbps: z.number().int().min(1).max(100000).nullable().optional(),
        floor_scope: z.array(z.number().int()).default([]),
        is_default: z.boolean().default(false),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const { encryptSecret } = await import("./room-qr/crypto.server");

    const property = await getOrBootstrapDefaultProperty(context.supabase);
    if (data.is_default) {
      await neonSql`update public.property_wifi_profiles set is_default = false where property_id = ${property.id}::uuid`;
    }

    const encrypted =
      data.security_type === "NOPASS"
        ? null
        : data.password && data.password.trim().length > 0
          ? encryptSecret(data.password.trim())
          : undefined;

    if (data.id) {
      const rows = await neonSql`
        update public.property_wifi_profiles set
          name = ${data.name},
          ssid = ${data.ssid},
          security_type = ${data.security_type},
          encrypted_password = case
            when ${data.security_type} = 'NOPASS' then null
            when ${encrypted !== undefined} then ${encrypted ?? null}
            else encrypted_password
          end,
          captive_portal_url = ${data.captive_portal_url || null},
          instructions = ${data.instructions || null},
          bandwidth_mbps = ${data.bandwidth_mbps ?? null},
          floor_scope = ${data.floor_scope},
          is_default = ${data.is_default},
          is_active = ${data.is_active},
          updated_at = now()
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning id, name, ssid, security_type, is_default, is_active
      `;
      await writeAudit(context.supabase, context.userId, "wifi.profile.update", "wifi_profile", data.id, {
        ssid: data.ssid,
      });
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.property_wifi_profiles (
        property_id, name, ssid, security_type, encrypted_password, captive_portal_url,
        instructions, bandwidth_mbps, floor_scope, is_default, is_active
      )
      values (
        ${property.id}::uuid, ${data.name}, ${data.ssid}, ${data.security_type}, ${encrypted ?? null},
        ${data.captive_portal_url || null}, ${data.instructions || null}, ${data.bandwidth_mbps ?? null},
        ${data.floor_scope}, ${data.is_default}, ${data.is_active}
      )
      returning id, name, ssid, security_type, is_default, is_active
    `;
    await writeAudit(context.supabase, context.userId, "wifi.profile.create", "wifi_profile", String(rows[0].id), {
      ssid: data.ssid,
    });
    return rows[0];
  });

export const deleteWifiProfileFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    await neonSql`delete from public.property_wifi_profiles where id = ${data.id}::uuid`;
    return { ok: true };
  });

export const upsertNearbyAttractionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        name: z.string().trim().min(2).max(140),
        category: z.enum(["LANDMARK", "DINING", "SHOPPING", "TRANSIT", "BEACH_NATURE", "HEALTHCARE", "NIGHTLIFE", "CULTURE"]),
        description: z.string().max(600).nullable().optional(),
        address: z.string().max(300).nullable().optional(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        opening_hours: z.string().max(120).nullable().optional(),
        price_tier: z.string().max(20).nullable().optional(),
        concierge_tip: z.string().max(400).nullable().optional(),
        is_featured: z.boolean().default(false),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const { computeVerifiedDistance, buildDirectionsUrl } = await import("./room-qr/geo.server");

    const property = await getOrBootstrapDefaultProperty(context.supabase);
    const dist = await computeVerifiedDistance(
      { lat: property.latitude, lng: property.longitude },
      { lat: data.latitude, lng: data.longitude },
    );
    const directionsUrl = buildDirectionsUrl({
      originLat: property.latitude,
      originLng: property.longitude,
      destLat: data.latitude,
      destLng: data.longitude,
      destName: data.name,
    });

    if (data.id) {
      const rows = await neonSql`
        update public.nearby_attractions set
          name = ${data.name},
          category = ${data.category},
          description = ${data.description || null},
          address = ${data.address || null},
          latitude = ${data.latitude},
          longitude = ${data.longitude},
          distance_meters = ${dist.distanceMeters},
          walk_minutes = ${dist.walkMinutes},
          drive_minutes = ${dist.driveMinutes},
          distance_source = ${dist.source},
          distance_verified_at = now(),
          opening_hours = ${data.opening_hours || null},
          price_tier = ${data.price_tier || null},
          directions_url = ${directionsUrl},
          concierge_tip = ${data.concierge_tip || null},
          is_featured = ${data.is_featured},
          is_active = ${data.is_active},
          updated_at = now()
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning *
      `;
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.nearby_attractions (
        property_id, name, category, description, address, latitude, longitude,
        distance_meters, walk_minutes, drive_minutes, distance_source, opening_hours,
        price_tier, directions_url, concierge_tip, is_featured, is_active
      )
      values (
        ${property.id}::uuid, ${data.name}, ${data.category}, ${data.description || null}, ${data.address || null},
        ${data.latitude}, ${data.longitude}, ${dist.distanceMeters}, ${dist.walkMinutes}, ${dist.driveMinutes},
        ${dist.source}, ${data.opening_hours || null}, ${data.price_tier || null}, ${directionsUrl},
        ${data.concierge_tip || null}, ${data.is_featured}, ${data.is_active}
      )
      returning *
    `;
    await writeAudit(context.supabase, context.userId, "nearby.create", "nearby_attraction", String(rows[0].id), {
      name: data.name,
      distanceMeters: dist.distanceMeters,
    });
    return rows[0];
  });

export const deleteNearbyAttractionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    await neonSql`delete from public.nearby_attractions where id = ${data.id}::uuid`;
    return { ok: true };
  });

export const upsertFacilityFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        name: z.string().trim().min(2).max(120),
        category: z.enum(["POOL", "SPA", "GYM", "DINING", "SHUTTLE", "CONCIERGE", "BUSINESS", "AMENITY"]).default("AMENITY"),
        description: z.string().max(500).nullable().optional(),
        location_text: z.string().max(120).nullable().optional(),
        open_time: z.string().max(40).nullable().optional(),
        close_time: z.string().max(40).nullable().optional(),
        booking_required: z.boolean().default(false),
        price: z.number().min(0).default(0),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);
    const priceCents = Math.round(data.price * 100);

    if (data.id) {
      const rows = await neonSql`
        update public.property_facilities set
          name = ${data.name}, category = ${data.category}, description = ${data.description || null},
          location_text = ${data.location_text || null}, open_time = ${data.open_time || null},
          close_time = ${data.close_time || null}, booking_required = ${data.booking_required},
          price_cents = ${priceCents}, is_active = ${data.is_active}, updated_at = now()
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning *
      `;
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.property_facilities (
        property_id, name, category, description, location_text, open_time, close_time, booking_required, price_cents, is_active
      )
      values (
        ${property.id}::uuid, ${data.name}, ${data.category}, ${data.description || null}, ${data.location_text || null},
        ${data.open_time || null}, ${data.close_time || null}, ${data.booking_required}, ${priceCents}, ${data.is_active}
      )
      returning *
    `;
    return rows[0];
  });

export const deleteFacilityFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    await neonSql`delete from public.property_facilities where id = ${data.id}::uuid`;
    return { ok: true };
  });

export const upsertKnowledgeBaseFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        category: z.enum(["POLICY", "WIFI", "CHECKOUT", "DINING", "LOCAL", "EMERGENCY", "FAQ"]).default("FAQ"),
        title: z.string().trim().min(2).max(160),
        content: z.string().trim().min(5).max(3000),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);

    if (data.id) {
      const rows = await neonSql`
        update public.property_knowledge_base set
          category = ${data.category}, title = ${data.title}, content = ${data.content}, is_active = ${data.is_active}, updated_at = now()
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning *
      `;
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.property_knowledge_base (property_id, category, title, content, is_active)
      values (${property.id}::uuid, ${data.category}, ${data.title}, ${data.content}, ${data.is_active})
      returning *
    `;
    return rows[0];
  });

export const deleteKnowledgeBaseFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await assertConciergeConfigAdmin(context);
    const { neonSql } = await import("./neon-db.server");
    await neonSql`delete from public.property_knowledge_base where id = ${data.id}::uuid`;
    return { ok: true };
  });
