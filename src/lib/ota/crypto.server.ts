// Server-only: symmetric encryption for per-connection OTA credentials.
// The key is provisioned as OTA_CREDENTIAL_KEY (never exposed to the browser).
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function key(): Buffer {
  const raw = process.env["OTA_CREDENTIAL_KEY"];
  if (!raw) throw new Error("OTA_CREDENTIAL_KEY is not configured");
  // Normalise any length secret to 32 bytes.
  return createHash("sha256").update(raw).digest();
}

export function encryptCredentials(value: Record<string, unknown>): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString("base64");
}

export function decryptCredentials(stored: string | null): Record<string, string> {
  if (!stored) return {};
  try {
    const buf = Buffer.from(stored, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key(), buf.subarray(0, 12));
    decipher.setAuthTag(buf.subarray(12, 28));
    const out = Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString(
      "utf8",
    );
    return JSON.parse(out) as Record<string, string>;
  } catch {
    return {};
  }
}

/** Safe, non-reversible display hint, e.g. "ak_live_••••4f2a". */
export function credentialHint(creds: Record<string, unknown>): string {
  const primary = String(
    creds["api_key"] ?? creds["password"] ?? creds["access_token"] ?? creds["username"] ?? "",
  );
  if (!primary) return "configured";
  const tail = primary.slice(-4);
  return `••••${tail}`;
}
