import { Pool } from "@neondatabase/serverless";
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
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query("begin");
  await pool.query('delete from public.session where "userId" <> (select id from public."user" where email = $1)', ["admin@dscyber.in"]);
  await pool.query('delete from public.verification');
  await pool.query('delete from public.invitation');
  await pool.query('delete from public.member');
  await pool.query('delete from public.organization');
  await pool.query('delete from public.twoFactor where "userId" <> (select id from public."user" where email = $1)', ["admin@dscyber.in"]);
  await pool.query('delete from public.account where "userId" <> (select id from public."user" where email = $1)', ["admin@dscyber.in"]);
  await pool.query('delete from public."user" where email <> $1', ["admin@dscyber.in"]);
  await pool.query("commit");
  console.log("PURGE COMPLETE: Neon non-admin identity data removed; admin@dscyber.in preserved.");
} catch (error) {
  await pool.query("rollback");
  throw error;
} finally {
  await pool.end();
}
