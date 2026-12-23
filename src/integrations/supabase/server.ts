// Server-side utilities using @supabase/server
import {
  withSupabase,
  createSupabaseContext,
  fromSupabaseUrl,
  type AuthMode,
} from '@supabase/server';
import {
  createAdminClient,
  createContextClient,
  verifyAuth,
} from '@supabase/server/core';

export {
  withSupabase,
  createSupabaseContext,
  createAdminClient,
  createContextClient,
  verifyAuth,
  fromSupabaseUrl,
  type AuthMode,
};

/**
 * Helper to safely extract verified Supabase user/admin context from an incoming Request.
 * Supports: 'user', 'secret', 'publishable', 'none'.
 */
export async function getVerifiedSupabaseContext(
  req: Request,
  mode: AuthMode = 'secret',
) {
  const { data: ctx, error } = await createSupabaseContext(req, {
    auth: mode,
  });

  if (error) {
    return { error, ctx: null };
  }

  return { error: null, ctx };
}
