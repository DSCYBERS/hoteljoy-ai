import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";

for (const filename of [".env", ".env.local"]) {
  const filepath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filepath)) continue;
  for (const line of fs.readFileSync(filepath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add your Neon connection string to .env.");
}

const sql = neon(process.env.DATABASE_URL);
const [result] = await sql`select current_database() as database, now() as server_time`;
console.log(`Neon connection OK: ${result.database} (${result.server_time.toISOString()})`);
