import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { neonSql } from "./neon-db.server";
import { assertStaffRole } from "./staff-role-auth.server";

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex color.");

async function assertWhiteLabelAdmin(context: any) {
  await assertStaffRole(
    context,
    ["super_admin", "hotel_owner"],
    "Only a Super Admin or Hotel Owner can manage white-label settings.",
  );
}

export const getWhiteLabelControlPlane = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertWhiteLabelAdmin(context);
    const db: any = context.supabase;
    const [settingsRows, propertiesResult, roomsResult] = await Promise.all([
      neonSql`select * from public.white_label_settings where owner_user_id = ${context.authSession.user.id} limit 1`,
      db.from("properties").select("id", { count: "exact", head: true }),
      db.from("rooms").select("id", { count: "exact", head: true }),
    ]);
    const settings = settingsRows[0] ?? null;
    return {
      settings,
      stats: {
        properties: propertiesResult.count ?? 0,
        rooms: roomsResult.count ?? 0,
        updatedAt: settings?.updated_at ?? null,
      },
    };
  });

export const saveWhiteLabelControlPlane = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({
    partnerName: z.string().trim().min(2).max(120),
    customDomain: z.string().trim().max(253).optional().or(z.literal("")),
    primaryColor: hexColor,
    accentColor: hexColor,
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertWhiteLabelAdmin(context);
    const db: any = context.supabase;
    const payload = {
      owner_user_id: context.userId,
      partner_name: data.partnerName,
      custom_domain: data.customDomain || null,
      primary_color: data.primaryColor,
      accent_color: data.accentColor,
      status: "DRAFT",
      updated_at: new Date().toISOString(),
    };
    const rows = await neonSql`
      insert into public.white_label_settings (owner_user_id, partner_name, custom_domain, primary_color, accent_color, status, updated_at)
      values (${payload.owner_user_id}, ${payload.partner_name}, ${payload.custom_domain}, ${payload.primary_color}, ${payload.accent_color}, ${payload.status}, now())
      on conflict (owner_user_id) do update set
        partner_name = excluded.partner_name,
        custom_domain = excluded.custom_domain,
        primary_color = excluded.primary_color,
        accent_color = excluded.accent_color,
        status = excluded.status,
        updated_at = now()
      returning *
    `;
    const row = rows[0];
    await writeAudit(db, context.userId, "white_label.settings.update", "white_label_settings", String(row.id), {
      partnerName: data.partnerName,
      customDomain: data.customDomain || null,
    });
    return row;
  });
