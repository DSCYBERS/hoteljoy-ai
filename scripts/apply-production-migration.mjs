import fs from "node:fs";
import path from "node:path";

function loadLocalEnv() {
  if (!fs.existsSync(".env")) return;
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

loadLocalEnv();

const projectRef =
  process.env.SUPABASE_PROJECT_ID?.trim() ||
  process.env.SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/i)?.[1];
const accessToken = process.env.SUPABASE_ACCESS_TOKEN?.trim();
if (!projectRef) {
  console.error("Set SUPABASE_PROJECT_ID or a standard SUPABASE_URL.");
  process.exit(1);
}
if (!accessToken) {
  console.error(
    "Set a project-scoped SUPABASE_ACCESS_TOKEN with Database read/write access.",
  );
  process.exit(1);
}

const migrationFlagIndex = process.argv.indexOf("--migration");
const migrationPath =
  migrationFlagIndex >= 0
    ? process.argv[migrationFlagIndex + 1]
    : "supabase/migrations/20261119120000_setup_center_runtime_repair.sql";

if (!migrationPath) {
  console.error("Pass a migration path after --migration.");
  process.exit(1);
}

const resolvedMigrationPath = path.resolve(migrationPath);
const migrationsRoot = path.resolve("supabase/migrations") + path.sep;
if (!resolvedMigrationPath.startsWith(migrationsRoot) || !resolvedMigrationPath.endsWith(".sql")) {
  console.error("Migration must be a .sql file inside supabase/migrations.");
  process.exit(1);
}
if (!fs.existsSync(resolvedMigrationPath)) {
  console.error(`Migration does not exist: ${migrationPath}`);
  process.exit(1);
}
const query = fs.readFileSync(resolvedMigrationPath, "utf8");
const response = await fetch(
  `https://api.supabase.com/v1/projects/${encodeURIComponent(projectRef)}/database/query`,
  {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ query, read_only: false }),
    signal: AbortSignal.timeout(30_000),
  },
);

if (!response.ok) {
  const detail = (await response.text()).slice(0, 500);
  console.error(`Supabase migration failed (${response.status}): ${detail}`);
  process.exit(1);
}

console.log(`Applied ${migrationPath} to Supabase project ${projectRef}.`);
