import fs from "node:fs";
import path from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    process.env[match[1]] = match[2].trim().replace(/^(.*)$/, (value) => {
      const quote = value[0];
      return (quote === '"' || quote === "'") && value.at(-1) === quote
        ? value.slice(1, -1)
        : value;
    });
  }
}

loadEnv();

const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

const baseUrl = process.env.E2E_BASE_URL?.replace(/\/$/, "");
if (!baseUrl) throw new Error("Set E2E_BASE_URL to the Vercel preview URL.");
const isVercelPreview = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(baseUrl);
const isAllowedLocal =
  process.env.E2E_ALLOW_LOCAL === "true" && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/i.test(baseUrl);
if (!isVercelPreview && !isAllowedLocal) {
  throw new Error("E2E_BASE_URL must be an HTTPS vercel.app URL or an explicitly allowed local URL.");
}

const runId = randomUUID();
const email = `e2e.setup.${runId}@example.com`;
const password = `${randomBytes(24).toString("base64url")}Aa1!`;
let userId: string | undefined;

function describeError(error: unknown) {
  if (!error || typeof error !== "object") return String(error);
  const value = error as Record<string, unknown>;
  return JSON.stringify({ message: value.message, code: value.code, status: value.status });
}

async function cleanupSyntheticUser(id: string) {
  const cleanupTargets = [
    supabaseAdmin.from("hotel_setup_drafts").delete().eq("owner_user_id", id),
    supabaseAdmin.from("hotel_domain_verifications").delete().eq("owner_user_id", id),
    supabaseAdmin.from("audit_logs").delete().eq("actor_id", id),
  ];
  const results = await Promise.all(cleanupTargets);
  const cleanupError = results.find((result) => result.error)?.error;
  if (cleanupError) throw new Error(`Synthetic row cleanup failed: ${cleanupError.message}`);

  const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
  if (error) throw new Error(`Synthetic Auth cleanup failed: ${describeError(error)}`);
}

const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
if (listError) throw new Error(`Unable to inspect stale E2E users: ${describeError(listError)}`);
for (const staleUser of existingUsers.users) {
  if (staleUser.email?.startsWith("e2e.setup.") && staleUser.user_metadata?.synthetic === true) {
    await cleanupSyntheticUser(staleUser.id);
    console.log("Removed a stale Setup Center E2E identity from an interrupted run.");
  }
}

try {
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Setup Center E2E Fixture", synthetic: true, run_id: runId },
  });
  if (error || !data.user) throw new Error(`Synthetic Auth user creation failed: ${error?.message}`);
  userId = data.user.id;

  const { error: roleError } = await supabaseAdmin.from("user_roles").upsert(
    { user_id: userId, role: "hotel_owner" },
    { onConflict: "user_id,role" },
  );
  if (roleError) throw new Error(`Synthetic role assignment failed: ${roleError.message}`);

  console.log(`Running Setup Center E2E on ${baseUrl} with an isolated synthetic user.`);
  const result = spawnSync("npx", ["playwright", "test", "e2e/setup-center.spec.ts"], {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      E2E_BASE_URL: baseUrl,
      E2E_USER_EMAIL: email,
      E2E_USER_PASSWORD: password,
      E2E_USER_ID: userId,
    },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status || 1;
} finally {
  if (userId) {
    try {
      await cleanupSyntheticUser(userId);
      console.log("Synthetic Auth user and owned fixture rows removed.");
    } catch (error) {
      console.error(error instanceof Error ? error.message : describeError(error));
      process.exitCode = 1;
    }
  }
}
