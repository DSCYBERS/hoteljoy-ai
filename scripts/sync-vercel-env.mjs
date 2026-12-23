import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const allowedKeys = new Set([
  "SUPABASE_PROJECT_ID",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_JWKS_URL",
  "VITE_SUPABASE_PROJECT_ID",
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "OTA_CREDENTIAL_KEY",
  "OPENROUTER_API_KEY",
  "AI_MODEL",
  "CLOUDFLARE_ACCOUNT_ID",
  "CLOUDFLARE_ZONE_ID",
  "CLOUDFLARE_ZONE_DOMAIN",
  "CLOUDFLARE_KV_SECURITY_ID",
  "CLOUDFLARE_D1_DATABASE_ID",
  "CLOUDFLARE_TURNSTILE_SITEKEY",
  "CLOUDFLARE_TURNSTILE_SECRET_KEY",
  "VITE_CLOUDFLARE_TURNSTILE_SITEKEY",
  "DATABASE_URL",
  "DATABASE_SSL",
  "BETTER_AUTH_URL",
  "BETTER_AUTH_SECRET",
  "DATABASE_PROVIDER",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
  "R2_PUBLIC_BASE_URL",
]);

function readEnv(path) {
  const result = new Map();
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    if (!allowedKeys.has(key)) continue;
    let value = line.slice(separator + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    if (value) result.set(key, value);
  }
  return result;
}

const isWindows = process.platform === "win32";
const command = isWindows ? (process.env.ComSpec ?? "cmd.exe") : "npx";
const requestedKeys = new Set(process.argv.slice(2));
let failed = false;

for (const [key, value] of readEnv(".env")) {
  if (requestedKeys.size > 0 && !requestedKeys.has(key)) continue;
  const visibilityFlag =
    key.startsWith("VITE_") || key.startsWith("NEXT_PUBLIC_")
      ? "--no-sensitive"
      : "--sensitive";
  const vercelArgs = [
    "vercel",
    "env",
    "add",
    key,
    "--environment",
    "production,preview",
    "--force",
    visibilityFlag,
    "--yes",
  ];
  const commandArgs = isWindows
    ? ["/d", "/s", "/c", `npx ${vercelArgs.join(" ")}`]
    : vercelArgs;
  const result = spawnSync(
    command,
    commandArgs,
    { input: `${value}\n`, encoding: "utf8" },
  );
  if (result.status === 0) console.log(`Synced ${key}`);
  else {
    console.error(`Failed to sync ${key}`);
    failed = true;
  }
}

if (failed) process.exit(1);
