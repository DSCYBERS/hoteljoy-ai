import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { assertStaffRole } from "./staff-role-auth.server";

const uuid = z.string().uuid();

async function assertMenuRole(context: any) {
  await assertStaffRole(
    context,
    ["super_admin", "hotel_owner", "general_manager", "restaurant_staff"],
    "Insufficient permissions to manage F&B menus and KDS.",
  );
}

export const getFnbMenuAdminFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);

    let outlets = await neonSql`
      select * from public.pos_outlets where property_id = ${property.id}::uuid order by created_at asc
    `;
    if (outlets.length === 0) {
      outlets = await neonSql`
        insert into public.pos_outlets (property_id, name, outlet_type, description, open_time, close_time, room_service_enabled, gst_pct)
        values (${property.id}::uuid, 'In-Room Dining', 'ROOM_SERVICE', '24-hour dining delivered directly to your room.', '00:00', '23:59', true, 5.00)
        returning *
      `;
    }

    const [categories, items] = await Promise.all([
      neonSql`
        select * from public.pos_menu_categories
        where property_id = ${property.id}::uuid
        order by display_order asc, created_at asc
      `,
      neonSql`
        select * from public.pos_menu_items
        where property_id = ${property.id}::uuid
        order by sort_order asc, name asc
      `,
    ]);

    return { property, outlets, categories, items };
  });

export const upsertPosOutletFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        name: z.string().trim().min(2).max(120),
        outlet_type: z.enum(["RESTAURANT", "BAR", "CAFE", "ROOM_SERVICE", "BANQUET"]).default("ROOM_SERVICE"),
        description: z.string().max(400).nullable().optional(),
        open_time: z.string().nullable().optional(),
        close_time: z.string().nullable().optional(),
        room_service_enabled: z.boolean().default(true),
        service_charge_pct: z.number().min(0).max(25).default(0),
        gst_pct: z.number().min(0).max(28).default(5),
        hsn_sac: z.string().trim().min(2).max(20).default("996331"),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertMenuRole(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);

    if (data.id) {
      const rows = await neonSql`
        update public.pos_outlets set
          name = ${data.name},
          outlet_type = ${data.outlet_type},
          description = ${data.description ?? null},
          open_time = ${data.open_time || null}::time,
          close_time = ${data.close_time || null}::time,
          room_service_enabled = ${data.room_service_enabled},
          service_charge_pct = ${data.service_charge_pct},
          gst_pct = ${data.gst_pct},
          hsn_sac = ${data.hsn_sac},
          is_active = ${data.is_active},
          updated_at = now()
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning *
      `;
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.pos_outlets (
        property_id, name, outlet_type, description, open_time, close_time, room_service_enabled, service_charge_pct, gst_pct, hsn_sac, is_active
      )
      values (
        ${property.id}::uuid, ${data.name}, ${data.outlet_type}, ${data.description ?? null},
        ${data.open_time || null}::time, ${data.close_time || null}::time,
        ${data.room_service_enabled}, ${data.service_charge_pct}, ${data.gst_pct}, ${data.hsn_sac}, ${data.is_active}
      )
      returning *
    `;
    return rows[0];
  });

export const upsertMenuCategoryFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        outlet_id: uuid,
        name: z.string().trim().min(2).max(100),
        description: z.string().max(300).nullable().optional(),
        display_order: z.number().int().min(0).max(999).default(0),
        available_from: z.string().nullable().optional(),
        available_to: z.string().nullable().optional(),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertMenuRole(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);

    if (data.id) {
      const rows = await neonSql`
        update public.pos_menu_categories set
          outlet_id = ${data.outlet_id}::uuid,
          name = ${data.name},
          description = ${data.description ?? null},
          display_order = ${data.display_order},
          available_from = ${data.available_from || null}::time,
          available_to = ${data.available_to || null}::time,
          is_active = ${data.is_active}
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning *
      `;
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.pos_menu_categories (
        property_id, outlet_id, name, description, display_order, available_from, available_to, is_active
      )
      values (
        ${property.id}::uuid, ${data.outlet_id}::uuid, ${data.name}, ${data.description ?? null},
        ${data.display_order}, ${data.available_from || null}::time, ${data.available_to || null}::time, ${data.is_active}
      )
      returning *
    `;
    await writeAudit(context.supabase, context.userId, "menu.category.create", "pos_menu_category", String(rows[0].id), {
      name: data.name,
    });
    return rows[0];
  });

export const upsertMenuItemFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        category_id: uuid,
        name: z.string().trim().min(2).max(140),
        description: z.string().max(500).nullable().optional(),
        image_url: z.string().max(500).nullable().optional(),
        price: z.number().min(0).max(1_000_000),
        tax_rate_pct: z.number().min(0).max(28).nullable().optional(),
        dietary_tags: z.array(z.string().max(40)).default([]),
        allergens: z.array(z.string().max(40)).default([]),
        spice_level: z.string().max(30).nullable().optional(),
        prep_time_minutes: z.number().int().min(1).max(180).default(20),
        modifiers_schema: z
          .array(z.object({ name: z.string().min(1).max(80), extra_price: z.number().min(0).max(100_000).default(0) }))
          .default([]),
        kitchen_station: z.enum(["HOT_LINE", "PANTRY_COLD", "BAKERY", "BAR", "ROOM_SERVICE_PACK"]).default("ROOM_SERVICE_PACK"),
        hsn_code: z.string().trim().min(2).max(20).default("996331"),
        is_featured: z.boolean().default(false),
        is_available: z.boolean().default(true),
        sort_order: z.number().int().min(0).max(999).default(0),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertMenuRole(context);
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);
    const basePriceCents = Math.round(data.price * 100);
    const modifiersJson = JSON.stringify(
      data.modifiers_schema.map((m) => ({ name: m.name, extra_price_cents: Math.round(m.extra_price * 100) })),
    );

    if (data.id) {
      const rows = await neonSql`
        update public.pos_menu_items set
          category_id = ${data.category_id}::uuid,
          name = ${data.name},
          description = ${data.description ?? null},
          image_url = ${data.image_url || null},
          base_price_cents = ${basePriceCents},
          tax_rate_pct = ${data.tax_rate_pct ?? null},
          dietary_tags = ${data.dietary_tags},
          allergens = ${data.allergens},
          spice_level = ${data.spice_level || null},
          prep_time_minutes = ${data.prep_time_minutes},
          modifiers_schema = ${modifiersJson}::jsonb,
          kitchen_station = ${data.kitchen_station},
          hsn_code = ${data.hsn_code},
          is_featured = ${data.is_featured},
          is_available = ${data.is_available},
          sort_order = ${data.sort_order},
          updated_at = now()
        where id = ${data.id}::uuid and property_id = ${property.id}::uuid
        returning *
      `;
      await writeAudit(context.supabase, context.userId, "menu.item.update", "pos_menu_item", data.id, {
        name: data.name,
        price: data.price,
      });
      return rows[0];
    }

    const rows = await neonSql`
      insert into public.pos_menu_items (
        property_id, category_id, name, description, image_url, base_price_cents, tax_rate_pct,
        dietary_tags, allergens, spice_level, prep_time_minutes, modifiers_schema, kitchen_station,
        hsn_code, is_featured, is_available, sort_order
      )
      values (
        ${property.id}::uuid, ${data.category_id}::uuid, ${data.name}, ${data.description ?? null},
        ${data.image_url || null}, ${basePriceCents}, ${data.tax_rate_pct ?? null},
        ${data.dietary_tags}, ${data.allergens}, ${data.spice_level || null}, ${data.prep_time_minutes},
        ${modifiersJson}::jsonb, ${data.kitchen_station}, ${data.hsn_code}, ${data.is_featured},
        ${data.is_available}, ${data.sort_order}
      )
      returning *
    `;
    await writeAudit(context.supabase, context.userId, "menu.item.create", "pos_menu_item", String(rows[0].id), {
      name: data.name,
      price: data.price,
    });
    return rows[0];
  });

export const toggleMenuItemAvailabilityFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid, is_available: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertMenuRole(context);
    const { neonSql } = await import("./neon-db.server");
    const rows = await neonSql`
      update public.pos_menu_items set is_available = ${data.is_available}, updated_at = now()
      where id = ${data.id}::uuid returning *
    `;
    return rows[0];
  });

export const deleteMenuItemFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await assertMenuRole(context);
    const { neonSql } = await import("./neon-db.server");
    await neonSql`delete from public.pos_menu_items where id = ${data.id}::uuid`;
    return { ok: true };
  });

export const listRoomServiceOrdersAdminFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);

    const [orders, lines, tickets] = await Promise.all([
      neonSql`
        select * from public.pos_orders
        where property_id = ${property.id}::uuid
        order by created_at desc
        limit 100
      `,
      neonSql`
        select l.* from public.pos_order_lines l
        join public.pos_orders o on o.id = l.order_id
        where o.property_id = ${property.id}::uuid
        order by l.created_at asc
      `,
      neonSql`
        select * from public.kitchen_tickets
        where property_id = ${property.id}::uuid
        order by created_at desc
        limit 100
      `,
    ]);

    const linesByOrder = new Map<string, any[]>();
    for (const l of lines) {
      const k = String(l.order_id);
      linesByOrder.set(k, [...(linesByOrder.get(k) ?? []), l]);
    }
    const ticketsByOrder = new Map<string, any[]>();
    for (const t of tickets) {
      const k = String(t.order_id);
      ticketsByOrder.set(k, [...(ticketsByOrder.get(k) ?? []), t]);
    }

    return {
      property,
      orders: orders.map((o: any) => ({
        ...o,
        lines: linesByOrder.get(String(o.id)) ?? [],
        tickets: ticketsByOrder.get(String(o.id)) ?? [],
      })),
    };
  });

export const advanceKitchenOrderStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        orderId: uuid,
        orderStatus: z.enum(["CONFIRMED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertMenuRole(context);
    const { neonSql } = await import("./neon-db.server");
    const ticketStatus =
      data.orderStatus === "CONFIRMED"
        ? "ACCEPTED"
        : data.orderStatus === "PREPARING"
          ? "PREPARING"
          : data.orderStatus === "READY"
            ? "READY"
            : data.orderStatus === "OUT_FOR_DELIVERY" || data.orderStatus === "DELIVERED"
              ? "DELIVERED"
              : "CANCELLED";

    const updated = await neonSql`
      update public.pos_orders set
        order_status = ${data.orderStatus},
        delivered_at = case when ${data.orderStatus} = 'DELIVERED' then now() else delivered_at end,
        updated_at = now()
      where id = ${data.orderId}::uuid
      returning *
    `;
    if (!updated[0]) throw new Error("Order not found.");

    await neonSql`
      update public.kitchen_tickets set
        status = ${ticketStatus},
        preparation_started_at = case when ${ticketStatus} = 'PREPARING' and preparation_started_at is null then now() else preparation_started_at end,
        ready_at = case when ${ticketStatus} = 'READY' and ready_at is null then now() else ready_at end,
        dispatched_at = case when ${ticketStatus} = 'DELIVERED' and dispatched_at is null then now() else dispatched_at end
      where order_id = ${data.orderId}::uuid
    `;

    await writeAudit(context.supabase, context.userId, "pos.order.status", "pos_order", data.orderId, {
      status: data.orderStatus,
      roomNumber: updated[0].room_number,
    });
    return updated[0];
  });
