import { Pool } from "@neondatabase/serverless";
import fs from "node:fs";
import path from "node:path";

for (const filename of [".env", ".env.local", ".env.neon"]) {
  const filepath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filepath)) continue;
  for (const line of fs.readFileSync(filepath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is empty. Set it to your Neon PostgreSQL connection string before provisioning.");
}

process.env.BETTER_AUTH_URL ||= "http://localhost:3000";

const { auth } = await import("../src/lib/better-auth");
const { hashPassword } = await import("better-auth/crypto");

const email = process.env.SUPER_ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.SUPER_ADMIN_BOOTSTRAP_PASSWORD;
const name = process.env.SUPER_ADMIN_BOOTSTRAP_NAME || "Platform Administrator";

if (!email || !password || password.length < 12) {
  throw new Error("Set SUPER_ADMIN_BOOTSTRAP_EMAIL and a 12+ character SUPER_ADMIN_BOOTSTRAP_PASSWORD.");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const existing = await pool.query('select id from public."user" where email = $1 limit 1', [email]);

if (existing.rows[0]?.id) {
  const passwordHash = await hashPassword(password);
  await pool.query(
    'update public.account set password = $1 where "userId" = $2 and "providerId" = $3',
    [passwordHash, existing.rows[0].id, "credential"],
  );
  await pool.query('update public."user" set role = $1, name = $2 where id = $3', [
    "super_admin",
    name,
    existing.rows[0].id,
  ]);
  console.log(`SUCCESS: Better Auth administrator password reset for ${email}.`);
} else {
  const result = await auth.api.signUpEmail({ body: { email, password, name } });
  if (result.error) throw new Error(`Failed to create Better Auth administrator: ${result.error.message}`);
  if (!result.user) throw new Error("Better Auth did not return the created administrator.");
  await pool.query('update public."user" set role = $1 where id = $2', ["super_admin", result.user.id]);
  console.log(`SUCCESS: Better Auth administrator provisioned for ${email}.`);
}

await pool.end();
