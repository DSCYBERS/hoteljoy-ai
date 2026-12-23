import fs from "node:fs/promises";
import { Pool } from "@neondatabase/serverless";

try {
  const localEnv = await fs.readFile(".env.neon", "utf8");
  for (const line of localEnv.split(/\r?\n/)) {
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
} catch {
  // A normal local run can use an already-exported DATABASE_URL.
}

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error("Set DATABASE_URL to the Neon connection string.");
  process.exit(1);
}

const migrationPath =
  process.argv[2] ?? "supabase/migrations/20261121120000_better_auth_identity.sql";
const sql = await fs.readFile(migrationPath, "utf8");
const pool = new Pool({ connectionString: databaseUrl });

try {
  await pool.query(sql);
  console.log(`Applied ${migrationPath} to Neon.`);
} finally {
  await pool.end();
}
