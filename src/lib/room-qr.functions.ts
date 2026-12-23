import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { assertStaffRole } from "./staff-role-auth.server";

export const listRoomQrDashboardFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ origin: z.string().optional() }).optional().parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const { generateQrDataUrl } = await import("./room-qr/crypto.server");

    const property = await getOrBootstrapDefaultProperty(supabase);
    const baseUrl = (data?.origin || process.env.BETTER_AUTH_URL || "https://aihotelos.dscyber.in").replace(/\/$/, "");

    const [roomsRes, qrs, sessions, activeRes] = await Promise.all([
      supabase.from("rooms").select("id, number, floor, status, room_types(name, base_price)").order("number"),
      neonSql`
        select * from public.room_qr_codes
        where property_id = ${property.id}::uuid
        order by created_at desc
      `,
      neonSql`
        select room_id, count(*)::int as active_sessions, max(last_active_at) as last_guest_active
        from public.guest_access_sessions
        where property_id = ${property.id}::uuid and is_active = true and expires_at > now()
        group by room_id
      `,
      supabase
        .from("reservations")
        .select("id, room_id, status, check_in, check_out, booking_reference, guests(full_name)")
        .eq("status", "checked_in"),
    ]);

    const activeQrByRoom = new Map<string, any>();
    for (const q of qrs) {
      if (q.status === "ACTIVE" && !activeQrByRoom.has(String(q.room_id))) {
        activeQrByRoom.set(String(q.room_id), q);
      }
    }
    const sessionsByRoom = new Map<string, any>();
    for (const s of sessions) sessionsByRoom.set(String(s.room_id), s);

    const stayByRoom = new Map<string, any>();
    for (const r of activeRes.data ?? []) {
      if (r.room_id) stayByRoom.set(String(r.room_id), r);
    }

    const enriched = await Promise.all(
      (roomsRes.data ?? []).map(async (room: any) => {
        const qr = activeQrByRoom.get(String(room.id)) ?? null;
        const scanUrl = qr ? `${baseUrl}/r/${qr.public_code}` : null;
        const qrDataUrl = scanUrl
          ? await generateQrDataUrl(scanUrl, {
              dark: property.branding?.primaryColor || "#102923",
              width: 240,
            })
          : null;
        const sess = sessionsByRoom.get(String(room.id));
        const stay = stayByRoom.get(String(room.id));
        return {
          room,
          qr: qr
            ? {
                id: qr.id,
                public_code: qr.public_code,
                status: qr.status,
                label: qr.label,
                scan_count: Number(qr.scan_count || 0),
                last_scanned_at: qr.last_scanned_at,
                has_pin: Boolean(qr.pin_hash),
                created_at: qr.created_at,
                scanUrl,
                qrDataUrl,
              }
            : null,
          activeSessions: sess?.active_sessions ?? 0,
          lastGuestActive: sess?.last_guest_active ?? null,
          activeStay: stay
            ? {
                reservationId: stay.id,
                guestName: stay.guests?.full_name ?? "Checked-in Guest",
                checkIn: stay.check_in,
                checkOut: stay.check_out,
                bookingReference: stay.booking_reference,
              }
            : null,
        };
      }),
    );

    return { property, rooms: enriched };
  });

export const generateRoomQrFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        roomIds: z.array(z.string().uuid()).min(1).max(200),
        rotateExisting: z.boolean().default(false),
        issuePin: z.boolean().default(true),
        origin: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ["super_admin", "hotel_owner", "general_manager", "receptionist"],
      "Insufficient permissions for room QR operations.",
    );
    const { supabase, userId } = context;
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const { generatePublicCode, generateRoomPin, hashPin, hashToken, generateQrDataUrl } = await import(
      "./room-qr/crypto.server"
    );

    const property = await getOrBootstrapDefaultProperty(supabase);
    const baseUrl = (data.origin || process.env.BETTER_AUTH_URL || "https://aihotelos.dscyber.in").replace(/\/$/, "");
    const { data: roomRows, error } = await supabase
      .from("rooms")
      .select("id, number")
      .in("id", data.roomIds);
    if (error) throw new Error(error.message);

    const issued: Array<{ roomId: string; roomNumber: string; publicCode: string; pin: string | null; scanUrl: string; qrDataUrl: string }> = [];

    for (const room of roomRows ?? []) {
      const existing = await neonSql`
        select id, public_code from public.room_qr_codes
        where room_id = ${room.id}::uuid and status = 'ACTIVE' limit 1
      `;
      if (existing[0] && !data.rotateExisting) {
        const scanUrl = `${baseUrl}/r/${existing[0].public_code}`;
        issued.push({
          roomId: room.id,
          roomNumber: room.number,
          publicCode: existing[0].public_code,
          pin: null,
          scanUrl,
          qrDataUrl: await generateQrDataUrl(scanUrl, { dark: property.branding?.primaryColor || "#102923" }),
        });
        continue;
      }

      let rotatedFromId: string | null = null;
      if (existing[0]) {
        rotatedFromId = existing[0].id;
        await neonSql`
          update public.room_qr_codes
          set status = 'ROTATED', revoked_at = now()
          where id = ${existing[0].id}::uuid
        `;
        await neonSql`
          update public.guest_access_sessions
          set is_active = false
          where qr_code_id = ${existing[0].id}::uuid
        `;
      }

      const publicCode = generatePublicCode();
      const tokenHash = hashToken(publicCode);
      const inserted = await neonSql`
        insert into public.room_qr_codes (
          property_id, room_id, room_number, public_code, token_hash, status, label, rotated_from_id, created_by
        )
        values (
          ${property.id}::uuid,
          ${room.id}::uuid,
          ${room.number},
          ${publicCode},
          ${tokenHash},
          'ACTIVE',
          ${`Room ${room.number} Smart Concierge`},
          ${rotatedFromId}::uuid,
          ${userId}
        )
        returning id, public_code
      `;
      const newQrId = String(inserted[0].id);
      let plainPin: string | null = null;
      if (data.issuePin) {
        plainPin = generateRoomPin();
        const pinHash = hashPin(plainPin, newQrId);
        await neonSql`
          update public.room_qr_codes set pin_hash = ${pinHash} where id = ${newQrId}::uuid
        `;
      }

      const scanUrl = `${baseUrl}/r/${publicCode}`;
      issued.push({
        roomId: room.id,
        roomNumber: room.number,
        publicCode,
        pin: plainPin,
        scanUrl,
        qrDataUrl: await generateQrDataUrl(scanUrl, { dark: property.branding?.primaryColor || "#102923" }),
      });

      await writeAudit(supabase, userId, rotatedFromId ? "room_qr.rotate" : "room_qr.create", "room", room.id, {
        roomNumber: room.number,
        qrId: newQrId,
      });
    }

    return { issued };
  });

export const regenerateRoomPinFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ qrId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ["super_admin", "hotel_owner", "general_manager", "receptionist"],
      "Insufficient permissions for room QR operations.",
    );
    const { neonSql } = await import("./neon-db.server");
    const { generateRoomPin, hashPin } = await import("./room-qr/crypto.server");
    const pin = generateRoomPin();
    const pinHash = hashPin(pin, data.qrId);
    const updated = await neonSql`
      update public.room_qr_codes
      set pin_hash = ${pinHash}
      where id = ${data.qrId}::uuid and status = 'ACTIVE'
      returning id, room_number
    `;
    if (!updated[0]) throw new Error("Active room QR not found.");
    await writeAudit(context.supabase, context.userId, "room_qr.pin_reset", "room_qr", data.qrId, {
      roomNumber: updated[0].room_number,
    });
    return { qrId: data.qrId, roomNumber: updated[0].room_number, pin };
  });

export const revokeRoomQrFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ qrId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ["super_admin", "hotel_owner", "general_manager"],
      "Insufficient permissions for room QR operations.",
    );
    const { neonSql } = await import("./neon-db.server");
    await neonSql`
      update public.room_qr_codes
      set status = 'REVOKED', revoked_at = now()
      where id = ${data.qrId}::uuid
    `;
    await neonSql`
      update public.guest_access_sessions
      set is_active = false
      where qr_code_id = ${data.qrId}::uuid
    `;
    await writeAudit(context.supabase, context.userId, "room_qr.revoke", "room_qr", data.qrId, {});
    return { ok: true };
  });
