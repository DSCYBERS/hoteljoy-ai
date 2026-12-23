import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";

function resolveMasterKey(purpose: string): Buffer {
  const raw =
    process.env.CREDENTIAL_ENCRYPTION_KEY?.trim() ||
    process.env.OTA_CREDENTIAL_KEY?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.CLERK_SECRET_KEY?.trim();
  if (!raw) {
    throw new Error("Server encryption key is not configured (set OTA_CREDENTIAL_KEY or BETTER_AUTH_SECRET).");
  }
  return createHash("sha256").update(`${purpose}:${raw}`).digest();
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", resolveMasterKey("wifi-secret"), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64");
}

export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    const buffer = Buffer.from(stored, "base64");
    const decipher = createDecipheriv("aes-256-gcm", resolveMasterKey("wifi-secret"), buffer.subarray(0, 12));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function maskSecret(value: string | null | undefined): string {
  if (!value) return "Not set";
  if (value.length <= 4) return "••••";
  return `${"•".repeat(Math.min(8, value.length - 2))}${value.slice(-2)}`;
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function hashIp(ip: string | null | undefined): string {
  const clean = (ip || "unknown").trim();
  return createHash("sha256").update(`ip:${clean}`).digest("hex").slice(0, 24);
}

export function generatePublicCode(): string {
  return randomBytes(16).toString("base64url");
}

export function generateRoomPin(): string {
  const num = randomBytes(2).readUInt16BE(0) % 9000 + 1000;
  return String(num);
}

export function hashPin(pin: string, qrCodeId: string): string {
  return createHmac("sha256", resolveMasterKey("room-pin"))
    .update(`${qrCodeId}:${pin.trim()}`)
    .digest("hex");
}

export function constantTimeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export interface GuestCookiePayload {
  sid: string;
  pid: string;
  rid: string;
  gid: string;
  rmId: string;
  qrid: string;
  exp: number;
}

export function signGuestSessionToken(payload: GuestCookiePayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", resolveMasterKey("guest-session")).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyGuestSessionToken(token: string | null | undefined): GuestCookiePayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  try {
    const expected = createHmac("sha256", resolveMasterKey("guest-session")).update(encoded).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as GuestCookiePayload;
    if (!parsed.sid || !parsed.rid || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function escapeWifiField(val: string): string {
  return val.replace(/([\\;,:"])/g, "\\$1");
}

export function buildWifiQrPayload(ssid: string, securityType: string, password?: string | null): string {
  const type = securityType === "NOPASS" ? "nopass" : "WPA";
  const escapedSsid = escapeWifiField(ssid);
  if (type === "nopass" || !password) {
    return `WIFI:T:nopass;S:${escapedSsid};;`;
  }
  return `WIFI:T:WPA;S:${escapedSsid};P:${escapeWifiField(password)};;`;
}

export async function generateQrDataUrl(
  content: string,
  opts?: { dark?: string; light?: string; width?: number },
): Promise<string> {
  return QRCode.toDataURL(content, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: opts?.width ?? 360,
    color: {
      dark: opts?.dark ?? "#102923",
      light: opts?.light ?? "#ffffff",
    },
  });
}

export async function generateQrSvg(
  content: string,
  opts?: { dark?: string; light?: string; width?: number },
): Promise<string> {
  return QRCode.toString(content, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: opts?.width ?? 360,
    color: {
      dark: opts?.dark ?? "#102923",
      light: opts?.light ?? "#ffffff",
    },
  });
}
