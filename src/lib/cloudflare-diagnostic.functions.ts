import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { diagnoseCloudflare, readVerificationTxt } from "./cloudflare-diagnostic.server";

const hostnameSchema = z.string().trim().toLowerCase().regex(
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
  "Enter a valid hostname",
);

export const getCloudflareDiagnostic = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const hostname = process.env.CLOUDFLARE_ZONE_DOMAIN?.trim().toLowerCase();
    const turnstileConfigured = Boolean(
      process.env.CLOUDFLARE_TURNSTILE_SITEKEY?.trim() &&
      process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY?.trim(),
    );
    const d1Configured = Boolean(process.env.CLOUDFLARE_D1_DATABASE_ID?.trim());
    const kvConfigured = Boolean(process.env.CLOUDFLARE_KV_SECURITY_ID?.trim());
    if (!hostname) {
      return {
        configured: false,
        diagnostic: null,
        turnstileConfigured,
        d1Configured,
        kvConfigured,
      };
    }
    return {
      configured: true,
      diagnostic: await diagnoseCloudflare(hostname),
      turnstileConfigured,
      d1Configured,
      kvConfigured,
    };
  });

export const startDomainVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ hostname: hostnameSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const verificationName = `_hoteljoy-verification.${data.hostname}`;
    const verificationToken = `hoteljoy=${crypto.randomUUID()}`;
    const db = context.supabase as any;
    const saved = await db.from("hotel_domain_verifications").upsert({
      owner_user_id: context.userId, hostname: data.hostname,
      verification_name: verificationName, verification_token: verificationToken,
      ownership_verified: false, cloudflare_active: false, diagnostic: {},
      last_checked_at: null, verified_at: null,
    }, { onConflict: "owner_user_id,hostname" }).select("*").single();
    if (saved.error) throw saved.error;
    return { id: saved.data.id, hostname: data.hostname, verificationName, verificationToken };
  });

export const verifyDomain = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ hostname: hostnameSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    const stored = await db.from("hotel_domain_verifications").select("*")
      .eq("owner_user_id", context.userId).eq("hostname", data.hostname).maybeSingle();
    if (stored.error) throw stored.error;
    if (!stored.data) throw new Error("Start domain verification before checking DNS.");
    const [txtValues, diagnostic] = await Promise.all([
      readVerificationTxt(stored.data.verification_name), diagnoseCloudflare(data.hostname),
    ]);
    const ownershipVerified = txtValues.some((value) => value.includes(stored.data.verification_token));
    const checkedAt = new Date().toISOString();
    const update = await db.from("hotel_domain_verifications").update({
      ownership_verified: ownershipVerified, cloudflare_active: diagnostic.active,
      diagnostic, last_checked_at: checkedAt, verified_at: ownershipVerified ? checkedAt : null,
    }).eq("id", stored.data.id).eq("owner_user_id", context.userId).select("*").single();
    if (update.error) throw update.error;
    return { ownershipVerified, cloudflareActive: diagnostic.active, diagnostic };
  });
