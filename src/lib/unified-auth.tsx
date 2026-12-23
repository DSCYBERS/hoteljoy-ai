/**
 * AI Hotel OS — Direct Authentication & Unified Session Engine
 *
 * Uses Direct Login exclusively (Clerk removed):
 *   1. Direct Email/Role + Password authentication (Supabase + Better Auth)
 *   2. Restricted View-Only Demo Mode
 */

import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { authClient } from "./better-auth-client";
import { supabase } from "@/integrations/supabase/client";

export type UserRole =
  | "super_admin"
  | "hotel_owner"
  | "general_manager"
  | "receptionist"
  | "accountant"
  | "housekeeping"
  | "restaurant_staff"
  | "maintenance";

export interface UnifiedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  image?: string;
}

export interface UnifiedSession {
  user: UnifiedUser;
  source: "demo" | "better_auth" | "supabase";
}

const STORAGE_KEY = "hotel_open_access_session";

export function getStoredSession(): UnifiedSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UnifiedSession;
    // Only demo preview sessions may hydrate from localStorage; real roles require server-verified cookies/tokens
    if (parsed?.source !== "demo") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredSession(user: UnifiedUser): UnifiedSession {
  const session: UnifiedSession = {
    user,
    source: "demo",
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      document.cookie = "hotel_demo_mode=1; path=/; max-age=86400; SameSite=Lax";
    } catch {
      // Ignore storage errors
    }
  }
  return session;
}

export function clearStoredSession(): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY);
      document.cookie = "hotel_open_user=; path=/; max-age=0; SameSite=Lax";
      document.cookie = "hotel_demo_mode=; path=/; max-age=0; SameSite=Lax";
    } catch {
      // Ignore storage errors
    }
  }
}

function buildAccessTokenCookie(token: string, maxAgeSeconds: number): string {
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  return `sb_access_token=${encodeURIComponent(token)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

const UnifiedSessionContext = createContext<ReturnType<typeof useSessionState> | null>(null);

export function UnifiedSessionProvider({ children }: { children: ReactNode }) {
  const value = useSessionState();
  return <UnifiedSessionContext.Provider value={value}>{children}</UnifiedSessionContext.Provider>;
}

/** All routes consume the same session, including during navigation after login. */
export function useUnifiedSession() {
  const session = useContext(UnifiedSessionContext);
  if (!session) throw new Error("useUnifiedSession must be used within UnifiedSessionProvider");
  return session;
}

/**
 * Stable session state helper preventing redirect races on /auth and /_authenticated.
 */
export function useStableSession() {
  const { session, isPending } = useUnifiedSession();
  const isReady = useMemo(() => !isPending, [isPending]);
  return { session, isReady, isPending };
}

function useSessionState() {
  const { data: betterSession, isPending: betterPending } = authClient.useSession();
  const [storedSession, setStored] = useState<UnifiedSession | null>(null);
  const [supabaseSession, setSupabaseSession] = useState<UnifiedSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionInitialized, setSessionInitialized] = useState(false);

  const syncSupabaseSession = useCallback((session: Session | null) => {
    if (session?.user) {
      clearStoredSession();
      setStored(null);
      if (typeof window !== "undefined" && session.access_token) {
        document.cookie = buildAccessTokenCookie(session.access_token, 3600);
        document.cookie = "hotel_demo_mode=; path=/; max-age=0; SameSite=Lax";
      }
      setSupabaseSession({
        user: {
          id: session.user.id,
          email: session.user.email || "user@hotel.com",
          name: session.user.user_metadata?.name || session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "Staff",
          role:
            (session.user.app_metadata?.role as UserRole) ||
            (session.user.user_metadata?.role as UserRole) ||
            (session.user.email?.toLowerCase() === "admin@dscyber.in" ? "super_admin" : "housekeeping"),
        },
        source: "supabase",
      });
    } else {
      setSupabaseSession(null);
      if (typeof window !== "undefined") {
        document.cookie = buildAccessTokenCookie("", 0);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    let authEventReceived = false;
    let unsubscribe: (() => void) | undefined;
    setStored(getStoredSession());
    setSessionInitialized(true);
    try {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        authEventReceived = true;
        syncSupabaseSession(session);
      });
      unsubscribe = () => data.subscription.unsubscribe();
      void supabase.auth
        .getSession()
        .then(({ data, error }) => {
          if (!active || authEventReceived) return;
          syncSupabaseSession(error ? null : data.session);
        })
        .catch(() => {
          if (active && !authEventReceived) syncSupabaseSession(null);
        });
    } catch {
      setLoading(false);
    }
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [syncSupabaseSession]);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      // Try Supabase direct authentication first
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (!error && data.session) {
        syncSupabaseSession(data.session);
        return;
      }

      // Fallback to Better Auth serverless Neon PostgreSQL password sign-in
      try {
        const betterRes = await authClient.signIn.email({
          email: cleanEmail,
          password,
        });
        if (!betterRes?.error && betterRes?.data?.user) {
          clearStoredSession();
          setStored(null);
          return;
        }
      } catch {
        // Surface the primary auth error below
      }

      throw error || new Error("Invalid email or password.");
    },
    [syncSupabaseSession],
  );

  useEffect(() => {
    const handleStorage = () => setStored(getStoredSession());
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const activeSession = useMemo(() => {
    if (supabaseSession) return supabaseSession;

    if (betterSession?.user) {
      return {
        user: {
          id: betterSession.user.id,
          email: betterSession.user.email,
          name: betterSession.user.name || betterSession.user.email.split("@")[0],
          role: ((betterSession.user as any).role as UserRole) || "housekeeping",
          image: betterSession.user.image ?? undefined,
        },
        source: "better_auth" as const,
      };
    }

    if (storedSession?.source === "demo") {
      return storedSession;
    }
    return null;
  }, [betterSession, supabaseSession, storedSession]);

  const enterDemoMode = useCallback(() => {
    const session = setStoredSession({
      id: "demo-viewer",
      email: "demo@aihotelos.dscyber.in",
      name: "Demo Preview (Read-Only)",
      role: "receptionist",
    });
    setStored(session);
    return session;
  }, []);

  const logout = useCallback(async () => {
    clearStoredSession();
    setStored(null);
    setSupabaseSession(null);
    if (typeof window !== "undefined") {
      document.cookie = buildAccessTokenCookie("", 0);
    }
    try {
      await authClient.signOut();
    } catch {
      // Best-effort sign-out cleanup.
    }
    try {
      await supabase.auth.signOut();
    } catch {
      // Best-effort sign-out cleanup.
    }
  }, []);

  return {
    session: activeSession,
    user: activeSession?.user ?? null,
    isAuthenticated: Boolean(activeSession),
    isDemo: activeSession?.source === "demo",
    isPending: (loading || betterPending || !sessionInitialized) && !activeSession,
    signInWithPassword,
    enterDemoMode,
    logout,
  };
}
