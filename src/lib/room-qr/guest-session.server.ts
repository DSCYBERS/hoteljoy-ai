import { neonSql } from "@/lib/neon-db.server";
import { verifyGuestSessionToken, hashToken, type GuestCookiePayload } from "./crypto.server";

export const GUEST_COOKIE_NAME = "hotel_guest_session";

export interface VerifiedGuestContext {
  sessionId: string;
  propertyId: string;
  reservationId: string;
  guestId: string;
  guestName: string;
  guestEmail: string | null;
  roomId: string;
  roomNumber: string;
  qrCodeId: string;
  checkIn: string;
  checkOut: string;
  preferredLanguage: string;
}

export function extractGuestCookie(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${GUEST_COOKIE_NAME}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function buildGuestCookieHeader(signedToken: string, maxAgeSeconds = 86400 * 7): string {
  const isProd = process.env.NODE_ENV === "production";
  return `${GUEST_COOKIE_NAME}=${encodeURIComponent(signedToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${isProd ? "; Secure" : ""}`;
}

export function buildClearGuestCookieHeader(): string {
  return `${GUEST_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/**
 * Validates the signed guest cookie against `guest_access_sessions` in Neon
 * and live reservation status in Supabase (`checked_in` + matching room).
 */
export async function resolveVerifiedGuestSession(params: {
  cookieHeader: string | null | undefined;
  supabase?: any;
  expectedQrCodeId?: string;
}): Promise<VerifiedGuestContext | null> {
  const rawToken = extractGuestCookie(params.cookieHeader);
  const payload: GuestCookiePayload | null = verifyGuestSessionToken(rawToken);
  if (!payload) return null;
  if (params.expectedQrCodeId && payload.qrid !== params.expectedQrCodeId) return null;

  const tokenHash = hashToken(rawToken!);
  const sessionRows = await neonSql`
    select s.*, q.status as qr_status
    from public.guest_access_sessions s
    join public.room_qr_codes q on q.id = s.qr_code_id
    where s.id = ${payload.sid}::uuid
      and s.token_hash = ${tokenHash}
      and s.is_active = true
      and s.expires_at > now()
      and q.status = 'ACTIVE'
    limit 1
  `;
  const session = sessionRows[0] as any;
  if (!session) return null;

  let guestName = "Guest";
  let guestEmail: string | null = null;
  let checkIn = new Date().toISOString().slice(0, 10);
  let checkOut = session.expires_at.slice(0, 10);

  if (params.supabase) {
    try {
      const { data: res, error } = await params.supabase
        .from("reservations")
        .select("id, status, room_id, check_in, check_out, guests(id, full_name, email)")
        .eq("id", session.reservation_id)
        .maybeSingle();
      if (!error && res) {
        if (res.status !== "checked_in" || String(res.room_id) !== String(session.room_id)) {
          await neonSql`
            update public.guest_access_sessions set is_active = false where id = ${session.id}::uuid
          `;
          return null;
        }
        guestName = (res as any).guests?.full_name || guestName;
        guestEmail = (res as any).guests?.email ?? null;
        checkIn = res.check_in;
        checkOut = res.check_out;
      }
    } catch {
      // Allow verified Neon session if Supabase live check hits transient network error.
    }
  }

  await neonSql`
    update public.guest_access_sessions set last_active_at = now() where id = ${session.id}::uuid
  `;

  return {
    sessionId: String(session.id),
    propertyId: String(session.property_id),
    reservationId: String(session.reservation_id),
    guestId: String(session.guest_id),
    guestName,
    guestEmail,
    roomId: String(session.room_id),
    roomNumber: String(session.room_number),
    qrCodeId: String(session.qr_code_id),
    checkIn,
    checkOut,
    preferredLanguage: String(session.preferred_language || "en"),
  };
}
