import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

for (const filename of [".env", ".env.local", ".env.neon"]) {
  const filepath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filepath)) continue;
  for (const line of fs.readFileSync(filepath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

if (process.env.PURGE_PRODUCTION !== "YES_DELETE_NON_ADMIN_DATA") {
  throw new Error("Refusing to purge. Set PURGE_PRODUCTION=YES_DELETE_NON_ADMIN_DATA.");
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error("SUPABASE_URL and a Supabase service/secret key are required.");

const adminEmail = "admin@dscyber.in";
const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: adminProfiles, error: profileLookupError } = await supabase
  .from("profiles")
  .select("id,email")
  .eq("email", adminEmail)
  .limit(1);
if (profileLookupError) throw new Error(`Admin profile lookup failed: ${profileLookupError.message}`);
const adminProfileId = adminProfiles?.[0]?.id as string | undefined;

const tables = [
  "guest_segment_memberships", "guest_communications", "guest_preferences", "guest_segments",
  "campaign_recipients", "campaign_metrics", "marketing_campaigns", "loyalty_transactions",
  "preventive_maintenance", "maintenance_work_orders", "housekeeping_checklists", "refunds",
  "payment_events", "payment_orders", "payment_gateway_credentials", "restaurant_orders",
  "ota_sync_events", "ota_sync_jobs", "ota_reservations", "ota_room_mappings", "ota_rate_rules",
  "ota_rate_plan_mappings", "ota_rate_parity_checks", "ota_notification_preferences", "ota_connections",
  "ota_booking_conflicts", "ota_inventory_overrides", "notifications", "revenue_recommendations",
  "market_event_scans", "market_events", "market_settings", "lost_and_found", "laundry_items",
  "maintenance_tickets", "housekeeping_tasks", "invoice_versions", "invoice_lines", "invoices",
  "folio_charges", "payments", "reservations", "guests", "rooms", "room_types", "hotel_settings",
  "service_catalog", "company_contacts", "companies", "corporate_statements", "departments",
  "ai_messages", "ai_conversations", "ai_insights", "audit_logs", "role_permissions", "permissions",
  "invoice_sequences",
];

for (let pass = 1; pass <= 3; pass++) {
  for (const table of tables) {
    const column = table === "invoice_sequences" ? "financial_year" : "id";
    const { error } = await supabase.from(table).delete().not(column, "is", null);
    if (error && !/does not exist|not found/i.test(error.message)) {
      console.warn(`Skipped ${table} on pass ${pass}: ${error.message}`);
    }
  }
}

if (adminProfileId) {
  const { error } = await supabase.from("user_roles").delete().not("user_id", "is", null).neq("user_id", adminProfileId);
  if (error) throw new Error(`Legacy role cleanup failed: ${error.message}`);
  const { error: profilesError } = await supabase.from("profiles").delete().neq("id", adminProfileId);
  if (profilesError) throw new Error(`Legacy profile cleanup failed: ${profilesError.message}`);
} else {
  const { error } = await supabase.from("user_roles").delete().not("id", "is", null);
  if (error) throw new Error(`Legacy role cleanup failed: ${error.message}`);
  const { error: profilesError } = await supabase.from("profiles").delete().not("id", "is", null);
  if (profilesError) throw new Error(`Legacy profile cleanup failed: ${profilesError.message}`);
}

const { data: users, error: usersError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
if (usersError) throw new Error(`Supabase auth user listing failed: ${usersError.message}`);
for (const user of users?.users ?? []) {
  if (user.email?.toLowerCase() === adminEmail) continue;
  const { error } = await supabase.auth.admin.deleteUser(user.id);
  if (error) throw new Error(`Failed to remove legacy auth user ${user.id}: ${error.message}`);
}

console.log(`PURGE COMPLETE: non-admin production records removed; ${adminEmail} preserved.`);
