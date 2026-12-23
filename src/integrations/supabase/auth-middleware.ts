import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { normalizeSupabaseUrl } from "./url";
import { auth } from "@/lib/better-auth";
import { runServerlessAutoBootstrap } from "@/lib/serverless/auto-bootstrap.server";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function toDeterministicUuid(rawId: string): string {
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (UUID_RE.test(rawId)) return rawId;

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < rawId.length; i++) {
    const c = rawId.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  const hex = (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0"))
    .repeat(2)
    .slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export const requireSupabaseAuth = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    await runServerlessAutoBootstrap().catch((err) => {
      console.warn(
        "[ServerlessBootstrap] Lazy check skipped:",
        err instanceof Error ? err.message : err,
      );
    });

    const SUPABASE_URL = normalizeSupabaseUrl(process.env.SUPABASE_URL);
    const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;
    const SUPABASE_SERVICE_ROLE_KEY =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      const missing = [
        ...(!SUPABASE_URL ? ["SUPABASE_URL"] : []),
        ...(!SUPABASE_PUBLISHABLE_KEY ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
      ];
      const message = `Missing Supabase environment variable(s): ${missing.join(", ")}. Add them to your .env file.`;
      console.error(`[Supabase] ${message}`);
      throw new Error(message);
    }

    const request = getRequest();
    if (!request?.headers) {
      throw new Error("Unauthorized: No request headers available");
    }

    const authHeader = request.headers.get("authorization");
    const cookieHeader = request.headers.get("cookie") || "";
    const sbCookieMatch = cookieHeader.match(/(?:^|;\s*)sb_access_token=([^;]+)/);
    const sbToken = sbCookieMatch ? decodeURIComponent(sbCookieMatch[1]) : null;
    const isDemoMode = /(?:^|;\s*)hotel_demo_mode=1(?:;|$)/.test(cookieHeader);

    let token = "";
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.replace("Bearer ", "").trim();
    } else if (sbToken) {
      token = sbToken;
    }

    let resolved: {
      supabase: SupabaseClient<Database>;
      userId: string;
      claims: Record<string, any>;
      authSession: { user: { id: string; email: string } };
    } | null = null;

    // 1. Cryptographically verify Direct Supabase JWT via getClaims / JWKS
    if (token) {
      if (token.split(".").length !== 3) {
        throw new Error("Unauthorized: Invalid session token format");
      }

      const keyToUse = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_PUBLISHABLE_KEY;
      const supabase = createClient<Database>(SUPABASE_URL, keyToUse, {
        global: {
          fetch: createSupabaseFetch(keyToUse),
          headers: { Authorization: `Bearer ${token}` },
        },
        auth: {
          storage: undefined,
          persistSession: false,
          autoRefreshToken: false,
        },
      });

      const { data, error } = await supabase.auth.getClaims(token);
      if (error || !data?.claims?.sub) {
        throw new Error("Unauthorized: Session token could not be cryptographically verified");
      }

      const userId = toDeterministicUuid(String(data.claims.sub));
      const claims = data.claims as Record<string, any>;
      resolved = {
        supabase,
        userId,
        claims,
        authSession: { user: { id: userId, email: String(claims.email ?? "") } },
      };
    }

    // 2. Cryptographically verify Better Auth session cookie if no bearer token
    if (!resolved) {
      try {
        const betterSession = await auth.api.getSession({ headers: request.headers });
        if (betterSession?.user?.id) {
          const keyToUse = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_PUBLISHABLE_KEY;
          const supabase = createClient<Database>(SUPABASE_URL, keyToUse, {
            global: { fetch: createSupabaseFetch(keyToUse) },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const userId = toDeterministicUuid(betterSession.user.id);
          const claims: Record<string, any> = {
            sub: betterSession.user.id,
            email: betterSession.user.email,
            user_metadata: {
              role: (betterSession.user as any).role || "housekeeping",
              name: betterSession.user.name,
            },
          };
          resolved = {
            supabase,
            userId,
            claims,
            authSession: { user: { id: userId, email: betterSession.user.email } },
          };
        }
      } catch {
        // Fall through to demo / unauthorized check
      }
    }

    // 3. Demo mode NEVER bypasses server authentication or accesses tenant DB with service role.
    if (!resolved && isDemoMode) {
      throw new Error(
        "Unauthorized: Demo mode cannot access private tenant data. Use /sandbox or sign in with a role account.",
      );
    }

    if (!resolved) {
      throw new Error("Unauthorized: Please sign in via Direct Login");
    }

    return next({ context: resolved });
  },
);
