import { Pool } from "@neondatabase/serverless";
import fs from "node:fs";
import path from "node:path";

for (const filename of [".env", ".env.local", ".env.neon"]) {
  const filepath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filepath)) continue;
  for (const line of fs.readFileSync(filepath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

const email = (process.env.SUPER_ADMIN_BOOTSTRAP_EMAIL || "admin@dscyber.in").trim().toLowerCase();
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const result = await pool.query(
    'update public."user" set "emailVerified" = true where email = $1 returning email',
    [email],
  );
  if (!result.rows[0]) throw new Error(`No Better Auth user found for ${email}.`);
  console.log(`SUCCESS: ${email} is now email verified.`);
} finally {
  await pool.end();
}
