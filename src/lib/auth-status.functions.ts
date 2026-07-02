import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Public server fn — no auth middleware. Uses publishable key + SECURITY DEFINER RPC.
export const getSignupStatus = createServerFn({ method: "GET" }).handler(async () => {
  const client = createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await client.rpc("signup_is_open");
  if (error) return { open: true }; // fail-open so first signup still works
  return { open: !!data };
});
