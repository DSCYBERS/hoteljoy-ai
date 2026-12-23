import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { neonSql } from "./neon-db.server";

function key(): Buffer {
  const raw = process.env.AI_CREDENTIAL_KEY || process.env.BETTER_AUTH_SECRET;
  if (!raw) throw new Error("AI_CREDENTIAL_KEY or BETTER_AUTH_SECRET is not configured");
  return createHash("sha256").update(raw).digest();
}

export function encryptAiKey(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64");
}

export function decryptAiKey(stored: string | null): string | null {
  if (!stored) return null;
  try {
    const buffer = Buffer.from(stored, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key(), buffer.subarray(0, 12));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function maskAiKey(value: string | null): string | null {
  if (!value) return null;
  return `••••••••${value.slice(-4)}`;
}

export async function getUserOpenRouterKey(userId: string): Promise<string | null> {
  const rows = await neonSql`
    select openrouter_key_ciphertext
    from public.ai_user_settings
    where user_id = ${userId}
    limit 1
  `;
  return decryptAiKey(rows[0]?.openrouter_key_ciphertext ? String(rows[0].openrouter_key_ciphertext) : null);
}
