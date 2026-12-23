import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;

function resolveMasterSecret(): string {
  const secret =
    process.env.BACKUP_ENCRYPTION_KEY?.trim() ||
    process.env.OTA_CREDENTIAL_KEY?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing master encryption secret (BACKUP_ENCRYPTION_KEY, OTA_CREDENTIAL_KEY, or BETTER_AUTH_SECRET).",
    );
  }
  return "dev-only-hotel-os-serverless-backup-master-secret";
}

function deriveAesKey(purpose: string): Buffer {
  const master = resolveMasterSecret();
  const salt = createHash("sha256").update(`ai-hotel-os:${purpose}:salt`).digest();
  const raw = hkdfSync("sha256", Buffer.from(master, "utf8"), salt, Buffer.from(purpose, "utf8"), 32);
  return Buffer.from(raw);
}

export function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

export function encryptBufferEnvelope(plaintext: Buffer, purpose = "weekly-backup"): string {
  const key = deriveAesKey(purpose);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    alg: ALGORITHM,
    purpose,
    iv: iv.toString("base64url"),
    tag: tag.toString("base64url"),
    data: encrypted.toString("base64"),
  });
}

export function decryptBufferEnvelope(envelopeJson: string, expectedPurpose = "weekly-backup"): Buffer {
  const parsed = JSON.parse(envelopeJson) as {
    v: number;
    alg: string;
    purpose?: string;
    iv: string;
    tag: string;
    data: string;
  };
  if (parsed.v !== 1 || parsed.alg !== ALGORITHM) {
    throw new Error("Unsupported encrypted backup envelope format.");
  }
  const key = deriveAesKey(parsed.purpose || expectedPurpose);
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(parsed.iv, "base64url"));
  decipher.setAuthTag(Buffer.from(parsed.tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(parsed.data, "base64")),
    decipher.final(),
  ]);
}
