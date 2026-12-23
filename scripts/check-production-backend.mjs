import fs from "node:fs";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

const forced = process.argv.includes("--force");
if (!forced && process.env.VERCEL_ENV !== "production") {
  console.log("Production backend gate skipped outside a production deployment.");
  process.exit(0);
}

const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!baseUrl || !secret) {
  console.error("Production backend gate cannot run without Supabase server credentials.");
  process.exit(1);
}

const headers = { apikey: secret, Authorization: `Bearer ${secret}` };
const failures = [];

for (const table of ["hotel_setup_drafts", "hotel_domain_verifications"]) {
  const response = await fetch(`${baseUrl}/rest/v1/${table}?select=id&limit=1`, { headers });
  if (!response.ok) failures.push(`${table} is unavailable (${response.status})`);
}

const usersResponse = await fetch(`${baseUrl}/auth/v1/admin/users?page=1&per_page=1`, { headers });
if (!usersResponse.ok) {
  failures.push(`Supabase administrator user check failed (${usersResponse.status})`);
} else {
  const payload = await usersResponse.json();
  if (!Array.isArray(payload.users) || payload.users.length === 0) {
    failures.push("no real Supabase user has been provisioned");
  }
}

const rolesResponse = await fetch(
  `${baseUrl}/rest/v1/user_roles?role=eq.super_admin&select=id&limit=1`,
  {
    headers,
  },
);
if (!rolesResponse.ok) {
  failures.push(`super-admin role check failed (${rolesResponse.status})`);
} else if ((await rolesResponse.json()).length === 0) {
  failures.push("no database-backed super_admin role exists");
}

if (failures.length) {
  console.error(`Production backend is not ready: ${failures.join("; ")}`);
  process.exit(1);
}

console.log("Production backend contract verified.");
