import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { normalizeSupabaseUrl } from "@/integrations/supabase/url";

export interface VerifiedChatCaller {
  userId: string;
  email: string;
  name: string;
  role: string;
}

export interface ChatAuthDeps {
  getBetterAuthSession: (headers: Headers) => Promise<{
    user?: { id?: string; email?: string; name?: string; role?: string } | null;
  } | null>;
  verifySupabaseJwt: (token: string) => Promise<Record<string, unknown> | null>;
}

/**
 * Resolves the caller identity for /api/chat.
 * Fail-closed: rejects unverified JWTs and never falls back to base64 decoding.
 */
export async function resolveVerifiedChatCaller(
  request: Request,
  deps?: Partial<ChatAuthDeps>,
): Promise<{ ok: true; caller: VerifiedChatCaller } | { ok: false; status: 401 | 403; message: string }> {
  const cookieHeader = request.headers.get("cookie") || "";
  const isDemoMode = /(?:^|;\s*)hotel_demo_mode=1(?:;|$)/.test(cookieHeader);

  const getBetterAuthSession: ChatAuthDeps["getBetterAuthSession"] =
    deps?.getBetterAuthSession ??
    (async (headers) => {
      const { auth } = await import("@/lib/better-auth");
      return (await auth.api.getSession({ headers }).catch(() => null)) as any;
    });

  const betterSession = await getBetterAuthSession(request.headers).catch(() => null);
  if (betterSession?.user?.id) {
    return {
      ok: true,
      caller: {
        userId: betterSession.user.id,
        email: betterSession.user.email ?? "",
        name: betterSession.user.name ?? "",
        role: betterSession.user.role ?? "",
      },
    };
  }

  const authHeader = request.headers.get("authorization");
  const sbMatch = cookieHeader.match(/(?:^|;\s*)sb_access_token=([^;]+)/);
  const token =
    (authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null) ||
    (sbMatch ? decodeURIComponent(sbMatch[1]) : null);

  if (token && token.split(".").length === 3) {
    const verifySupabaseJwt: ChatAuthDeps["verifySupabaseJwt"] =
      deps?.verifySupabaseJwt ??
      (async (jwt) => {
        const supabaseUrl = normalizeSupabaseUrl(process.env["SUPABASE_URL"]);
        const supabaseKey =
          process.env["SUPABASE_SECRET_KEY"] ||
          process.env["SUPABASE_SERVICE_ROLE_KEY"] ||
          process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!supabaseUrl || !supabaseKey) return null;

        const sb = createClient<Database>(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
        });
        const { data, error } = await sb.auth.getClaims(jwt);
        if (error || !data?.claims?.sub) return null;
        return data.claims as Record<string, unknown>;
      });

    const claims = await verifySupabaseJwt(token).catch(() => null);
    if (claims && typeof claims["sub"] === "string" && claims["sub"]) {
      const userMeta = (claims["user_metadata"] as Record<string, unknown> | undefined) ?? {};
      return {
        ok: true,
        caller: {
          userId: String(claims["sub"]),
          email: String(claims["email"] ?? ""),
          name: String(claims["name"] ?? userMeta["name"] ?? ""),
          role: String(userMeta["role"] ?? claims["role"] ?? ""),
        },
      };
    }
  }

  return {
    ok: false,
    status: isDemoMode ? 403 : 401,
    message: isDemoMode
      ? "Demo mode is read-only. Sign in with a role account to chat with AI Manager."
      : "Unauthorized",
  };
}
