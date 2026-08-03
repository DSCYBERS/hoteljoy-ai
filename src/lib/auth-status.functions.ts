import { createServerFn } from "@tanstack/react-start";

// Public server fn — no auth middleware. Runs server-side only and uses the
// privileged client because signup_is_open() is no longer callable by anon.
export const getSignupStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("signup_is_open");
  if (error) return { open: true }; // fail-open so first signup still works
  return { open: !!data };
});
