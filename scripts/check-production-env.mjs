import fs from "node:fs";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}

const required = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "CLOUDFLARE_ZONE_DOMAIN",
  "CLOUDFLARE_TURNSTILE_SITEKEY",
  "CLOUDFLARE_TURNSTILE_SECRET_KEY",
  "VITE_CLOUDFLARE_TURNSTILE_SITEKEY",
];

const missing = required.filter((name) => !process.env[name]?.trim());
if (!process.env.SUPABASE_SECRET_KEY?.trim() && !process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
  missing.push("SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY");
}

if (missing.length) {
  console.error(`Production environment is missing: ${missing.join(", ")}`);
  process.exit(1);
}

const browserKeys = Object.keys(process.env).filter((name) => name.startsWith("VITE_"));
const forbidden = browserKeys.filter((name) =>
  /(SECRET|SERVICE_ROLE|PASSWORD|PRIVATE|TOKEN)/i.test(name),
);
if (forbidden.length) {
  console.error(`Server secrets must not use the VITE_ prefix: ${forbidden.join(", ")}`);
  process.exit(1);
}

if (process.env.SUPABASE_URL !== process.env.VITE_SUPABASE_URL) {
  console.error("SUPABASE_URL and VITE_SUPABASE_URL must identify the same project.");
  process.exit(1);
}

if (process.env.CLOUDFLARE_TURNSTILE_SITEKEY !== process.env.VITE_CLOUDFLARE_TURNSTILE_SITEKEY) {
  console.error("Server and browser Turnstile site keys must match.");
  process.exit(1);
}

console.log("Production environment contract verified.");
