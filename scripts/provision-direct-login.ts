import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { DIRECT_LOGIN_ACCOUNTS } from "../src/lib/direct-login-accounts.ts";
import { normalizeSupabaseUrl } from "../src/integrations/supabase/url.ts";

for (const file of [".env", ".env.local"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const url = normalizeSupabaseUrl(process.env.SUPABASE_URL);
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key || !publicKey) throw new Error("Supabase server and publishable credentials are required.");

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, key, options);
const apply = process.argv.includes("--apply");
const verify = apply || process.argv.includes("--verify");
const passwords = new Map(DIRECT_LOGIN_ACCOUNTS.map((account) => {
  const variable = `DIRECT_LOGIN_${account.role.toUpperCase()}_PASSWORD`;
  const password = process.env[variable];
  if (verify && !password) throw new Error(`Missing ${variable}`);
  return [account.role, password];
}));

const users = new Map();
for (let page = 1; ; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
  if (error) throw new Error(`Could not list accounts: ${error.message}`);
  for (const user of data.users) users.set(user.email?.toLowerCase(), user);
  if (data.users.length < 100) break;
}

for (const account of DIRECT_LOGIN_ACCOUNTS) {
  let user = users.get(account.email);
  if (apply) {
    const attributes = {
      password: passwords.get(account.role),
      email_confirm: true,
      app_metadata: { ...user?.app_metadata, role: account.role },
      user_metadata: { ...user?.user_metadata, role: account.role, name: account.label, full_name: account.label },
    };
    const { data, error } = user
      ? await admin.auth.admin.updateUserById(user.id, attributes)
      : await admin.auth.admin.createUser({ email: account.email, ...attributes });
    if (error || !data.user) throw new Error(`${account.email}: ${error?.message || "No user returned"}`);
    user = data.user;

    const { error: profileError } = await admin.from("profiles").upsert({
      id: user.id, email: account.email, full_name: account.label,
    }, { onConflict: "id" });
    if (profileError) throw new Error(`${account.email}: profile update failed: ${profileError.message}`);
    const { error: roleError } = await admin.from("user_roles").upsert({
      user_id: user.id, role: account.role,
    }, { onConflict: "user_id,role" });
    if (roleError) throw new Error(`${account.email}: role update failed: ${roleError.message}`);
    // These designated accounts must have exactly the requested access level.
    const { error: cleanupError } = await admin.from("user_roles").delete()
      .eq("user_id", user.id).neq("role", account.role);
    if (cleanupError) throw new Error(`${account.email}: role cleanup failed: ${cleanupError.message}`);
  }

  if (!user) {
    if (verify) throw new Error(`${account.email}: account is missing`);
    console.log(`${account.email}: missing`);
    continue;
  }
  const { data: roles, error } = await admin.from("user_roles").select("role").eq("user_id", user.id);
  if (error) throw new Error(`${account.email}: role read failed: ${error.message}`);
  const exactRole = roles?.length === 1 && roles[0].role === account.role;
  if (verify) {
    if (!exactRole) throw new Error(`${account.email}: database role does not match ${account.role}`);
    const client = createClient(url, publicKey, options);
    const { data, error: loginError } = await client.auth.signInWithPassword({
      email: account.email, password: passwords.get(account.role)!,
    });
    if (loginError || !data.session) throw new Error(`${account.email}: sign-in failed: ${loginError?.message || "No session"}`);
    if (data.user.id !== user.id || data.user.app_metadata.role !== account.role) {
      throw new Error(`${account.email}: authenticated identity or role mismatch`);
    }
    const { error: logoutError } = await client.auth.signOut({ scope: "local" });
    if (logoutError) throw new Error(`${account.email}: verification session cleanup failed`);
    console.log(`${account.email}: password login and ${account.role} verified`);
  } else {
    console.log(`${account.email}: exists; roles=${roles?.map((row) => row.role).join(",")}; expected=${account.role}`);
  }
}
