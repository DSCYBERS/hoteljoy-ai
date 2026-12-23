import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { Pool } from "@neondatabase/serverless";
import { z } from "zod";
import { cloudflareEdgeSecurity } from "./cloudflare-edge-security.server";
import { runServerlessAutoBootstrap } from "./serverless/auto-bootstrap.server";
import { sha256Hex } from "./serverless/crypto-env.server";

const MAX_FAILED_ATTEMPTS = 6;
const LOCKOUT_MINUTES = 15;

export const verifyAuthChallenge = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ token: z.string().min(10).max(4096) }).parse(input))
  .handler(async ({ data }) => {
    const configured = Boolean(
      process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY && process.env.CLOUDFLARE_TURNSTILE_SITEKEY,
    );
    if (!configured && process.env.NODE_ENV !== "production") {
      return { verified: true, developmentBypass: true };
    }
    if (!configured) throw new Error("Authentication challenge is not configured.");

    const request = getRequest();
    const forwarded = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const remoteIp = request?.headers.get("cf-connecting-ip") || forwarded;
    const result = await cloudflareEdgeSecurity.verifyTurnstileToken(data.token, remoteIp);
    if (!result.success) throw new Error("Authentication challenge failed. Please try again.");
    return { verified: true, developmentBypass: false };
  });

export const checkDirectLoginRateLimit = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z
      .object({
        email: z.string().email().max(255),
        outcome: z.enum(["attempt", "failure", "success"]),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    if (!databaseUrl) return { allowed: true };

    await runServerlessAutoBootstrap().catch(() => {});

    const request = getRequest();
    const forwarded = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = request?.headers.get("cf-connecting-ip") || forwarded || "unknown";
    const keyHash = sha256Hex(`direct-login:${data.email.trim().toLowerCase()}:${ip}`);

    const pool = new Pool({ connectionString: databaseUrl, max: 2 });
    try {
      if (data.outcome === "success") {
        await pool.query(`DELETE FROM public.login_rate_limits WHERE key_hash = $1`, [keyHash]);
        return { allowed: true };
      }

      const existingRes = await pool.query<{
        attempts: number;
        locked_until: string | null;
      }>(
        `SELECT attempts, locked_until FROM public.login_rate_limits WHERE key_hash = $1 LIMIT 1`,
        [keyHash],
      );
      const row = existingRes.rows[0];
      if (row?.locked_until && new Date(row.locked_until).getTime() > Date.now()) {
        throw new Error(
          `Too many failed sign-in attempts. Please try again after ${LOCKOUT_MINUTES} minutes.`,
        );
      }

      if (data.outcome === "failure") {
        const nextAttempts = (row?.locked_until ? 0 : row?.attempts ?? 0) + 1;
        const lockedUntil =
          nextAttempts >= MAX_FAILED_ATTEMPTS
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
            : null;
        await pool.query(
          `INSERT INTO public.login_rate_limits (key_hash, attempts, first_attempt_at, locked_until)
           VALUES ($1, $2, now(), $3)
           ON CONFLICT (key_hash) DO UPDATE
           SET attempts = EXCLUDED.attempts,
               locked_until = EXCLUDED.locked_until`,
          [keyHash, nextAttempts, lockedUntil],
        );
      }

      return { allowed: true };
    } finally {
      await pool.end().catch(() => {});
    }
  });
