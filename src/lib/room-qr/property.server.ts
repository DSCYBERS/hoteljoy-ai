import { neonSql } from "@/lib/neon-db.server";

export interface PropertyRecord {
  id: string;
  organization_id: string;
  slug: string;
  name: string;
  legal_name: string | null;
  timezone: string;
  currency: string;
  country_code: string;
  address: string;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  support_email: string | null;
  check_in_time: string;
  check_out_time: string;
  branding: {
    primaryColor?: string;
    accentColor?: string;
    logoUrl?: string;
    welcomeTitle?: string;
    welcomeSubtitle?: string;
  };
  settings: {
    qr_concierge_enabled?: boolean;
    allow_room_charge?: boolean;
    allow_pay_now?: boolean;
    default_language?: string;
  };
  is_active: boolean;
}

function normalizeProperty(row: any): PropertyRecord {
  return {
    ...row,
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    branding: typeof row.branding === "object" && row.branding ? row.branding : {},
    settings: typeof row.settings === "object" && row.settings ? row.settings : {},
  };
}

/**
 * Resolves the active primary property in Neon, bootstrapping cleanly from
 * Supabase `hotel_settings` if no property exists yet. Never uses fake hotel names.
 */
export async function getOrBootstrapDefaultProperty(supabase?: any): Promise<PropertyRecord> {
  const existing = await neonSql`
    select * from public.properties where is_active = true order by created_at asc limit 1
  `;
  if (existing[0]) return normalizeProperty(existing[0]);

  let hotelSettings: any = null;
  if (supabase) {
    try {
      const { data } = await supabase
        .from("hotel_settings")
        .select("legal_name, address, city, state, pincode, phone, email")
        .eq("singleton", true)
        .maybeSingle();
      hotelSettings = data ?? null;
    } catch {
      // Proceed with minimal neutral defaults if Supabase is temporarily unreachable.
    }
  }

  const legalName = (hotelSettings?.legal_name || "").trim();
  const displayName = legalName || "AI Hotel OS Property";
  const slugBase = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "primary-property";

  const inserted = await neonSql`
    insert into public.properties (
      organization_id, slug, name, legal_name, address, city, state, postal_code, phone, support_email
    )
    values (
      'default_org',
      ${slugBase},
      ${displayName},
      ${legalName || null},
      ${hotelSettings?.address ?? ""},
      ${hotelSettings?.city ?? null},
      ${hotelSettings?.state ?? null},
      ${hotelSettings?.pincode ?? null},
      ${hotelSettings?.phone ?? null},
      ${hotelSettings?.email ?? null}
    )
    on conflict (slug) do update set updated_at = now()
    returning *
  `;
  return normalizeProperty(inserted[0]);
}

export async function getPropertyById(propertyId: string): Promise<PropertyRecord | null> {
  const rows = await neonSql`
    select * from public.properties where id = ${propertyId}::uuid limit 1
  `;
  return rows[0] ? normalizeProperty(rows[0]) : null;
}

export async function listProperties(): Promise<PropertyRecord[]> {
  const rows = await neonSql`
    select * from public.properties where is_active = true order by created_at asc
  `;
  return rows.map(normalizeProperty);
}
