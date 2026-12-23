import { neonSql } from "@/lib/neon-db.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { writeAudit } from "@/lib/audit.server";
import {
  buildWifiQrPayload,
  constantTimeEqualHex,
  decryptSecret,
  generateQrDataUrl,
  hashIp,
  hashPin,
  hashToken,
  signGuestSessionToken,
} from "./crypto.server";
import { formatDistance } from "./geo.server";
import { getPropertyById } from "./property.server";
import { classifyServiceRequest, type ServiceReqCategory } from "./routing.server";
import { runGroundedGuestConcierge } from "./concierge-ai.server";
import type { VerifiedGuestContext } from "./guest-session.server";

export async function resolveQrPreview(params: {
  publicCode: string;
  userAgent?: string | null;
  clientIp?: string | null;
}) {
  const tokenHash = hashToken(params.publicCode);
  const qrRows = await neonSql`
    select * from public.room_qr_codes
    where public_code = ${params.publicCode} or token_hash = ${tokenHash}
    limit 1
  `;
  const qr = qrRows[0] as any;
  if (!qr || qr.status !== "ACTIVE") {
    return { status: "INVALID" as const, reason: qr ? `QR code is ${qr.status.toLowerCase()}.` : "QR code not recognized." };
  }

  const property = await getPropertyById(String(qr.property_id));
  if (!property || !property.is_active) {
    return { status: "INVALID" as const, reason: "Property is currently unavailable." };
  }
  if (property.settings?.qr_concierge_enabled === false) {
    return { status: "DISABLED" as const, property, reason: "Digital room concierge is temporarily disabled by property management." };
  }

  // Update scan telemetry + non-blocking log
  await Promise.all([
    neonSql`
      update public.room_qr_codes set scan_count = scan_count + 1, last_scanned_at = now()
      where id = ${qr.id}::uuid
    `,
    neonSql`
      insert into public.room_qr_scan_logs (property_id, room_id, qr_code_id, user_agent, ip_hash, auth_outcome)
      values (${property.id}::uuid, ${qr.room_id}::uuid, ${qr.id}::uuid, ${(params.userAgent || "").slice(0, 200)}, ${hashIp(params.clientIp)}, 'PREVIEW')
    `,
  ]);

  let roomInfo: any = { id: qr.room_id, number: qr.room_number, floor: null, roomType: null };
  let hasActiveStay = false;
  try {
    const [{ data: roomRow }, { data: activeStay }] = await Promise.all([
      supabaseAdmin.from("rooms").select("id, number, floor, status, room_types(name, description)").eq("id", qr.room_id).maybeSingle(),
      supabaseAdmin.from("reservations").select("id").eq("room_id", qr.room_id).eq("status", "checked_in").limit(1).maybeSingle(),
    ]);
    if (roomRow) {
      roomInfo = {
        id: roomRow.id,
        number: roomRow.number,
        floor: roomRow.floor,
        roomType: (roomRow as any).room_types?.name ?? null,
        roomDescription: (roomRow as any).room_types?.description ?? null,
      };
    }
    hasActiveStay = Boolean(activeStay?.id);
  } catch {
    // Non-fatal if Supabase unreachable in local preview
  }

  const [facilities, nearby, outlets, categories, items] = await Promise.all([
    neonSql`select id, name, category, description, location_text, open_time, close_time, booking_required, price_cents from public.property_facilities where property_id = ${property.id}::uuid and is_active = true order by sort_order asc`,
    neonSql`select id, name, category, description, address, latitude, longitude, distance_meters, walk_minutes, drive_minutes, distance_source, opening_hours, price_tier, directions_url, concierge_tip, is_featured from public.nearby_attractions where property_id = ${property.id}::uuid and is_active = true order by is_featured desc, distance_meters asc`,
    neonSql`select id, name, outlet_type, description, open_time, close_time, gst_pct, service_charge_pct from public.pos_outlets where property_id = ${property.id}::uuid and is_active = true and room_service_enabled = true`,
    neonSql`select id, outlet_id, name, description, display_order, available_from, available_to from public.pos_menu_categories where property_id = ${property.id}::uuid and is_active = true order by display_order asc`,
    neonSql`select id, category_id, name, description, image_url, base_price_cents, tax_rate_pct, dietary_tags, allergens, spice_level, prep_time_minutes, modifiers_schema, kitchen_station, is_featured, is_available from public.pos_menu_items where property_id = ${property.id}::uuid and is_available = true order by is_featured desc, sort_order asc, name asc`,
  ]);

  return {
    status: "OK" as const,
    qr: { id: qr.id, publicCode: qr.public_code, hasPin: Boolean(qr.pin_hash) },
    property: {
      id: property.id,
      name: property.name,
      address: property.address,
      city: property.city,
      currency: property.currency,
      timezone: property.timezone,
      phone: property.phone,
      check_in_time: property.check_in_time,
      check_out_time: property.check_out_time,
      branding: property.branding,
      settings: property.settings,
    },
    room: roomInfo,
    hasActiveStay,
    facilities,
    nearbyAttractions: nearby.map((n: any) => ({
      ...n,
      distanceFormatted: formatDistance(Number(n.distance_meters || 0)),
    })),
    menu: { outlets, categories, items },
  };
}

export async function verifyStayAndCreateSession(params: {
  publicCode: string;
  verifier: string;
  language?: string;
  clientIp?: string | null;
}) {
  const tokenHash = hashToken(params.publicCode);
  const qrRows = await neonSql`
    select * from public.room_qr_codes
    where (public_code = ${params.publicCode} or token_hash = ${tokenHash}) and status = 'ACTIVE'
    limit 1
  `;
  const qr = qrRows[0] as any;
  if (!qr) throw new Error("This room QR code is invalid or has been revoked.");

  const ipH = hashIp(params.clientIp);
  const rlKey = `${qr.id}:${ipH}`;
  const rlRows = await neonSql`select * from public.qr_verify_rate_limits where id = ${rlKey} limit 1`;
  const rl = rlRows[0] as any;
  if (rl?.locked_until && new Date(rl.locked_until) > new Date()) {
    throw new Error("Too many verification attempts. Please try again in 15 minutes or ask Front Desk.");
  }

  const { data: activeRes, error: resErr } = await supabaseAdmin
    .from("reservations")
    .select("id, guest_id, room_id, check_in, check_out, booking_reference, status, guests(id, full_name, email, phone)")
    .eq("room_id", qr.room_id)
    .eq("status", "checked_in")
    .order("check_in", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (resErr) throw new Error("Unable to verify reservation right now.");
  if (!activeRes) {
    await neonSql`
      insert into public.room_qr_scan_logs (property_id, room_id, qr_code_id, ip_hash, auth_outcome)
      values (${qr.property_id}::uuid, ${qr.room_id}::uuid, ${qr.id}::uuid, ${ipH}, 'EXPIRED_STAY')
    `;
    throw new Error("No checked-in stay is currently assigned to this room. Please contact Front Desk.");
  }

  const verifierRaw = params.verifier.trim();
  const verifierLower = verifierRaw.toLowerCase();
  const guest = (activeRes as any).guests;
  const fullName = String(guest?.full_name || "").trim().toLowerCase();
  const nameTokens = fullName.split(/\s+/).filter(Boolean);
  const lastName = nameTokens[nameTokens.length - 1] || "";
  const bookingRef = String((activeRes as any).booking_reference || "").trim().toLowerCase();
  const guestEmail = String(guest?.email || "").trim().toLowerCase();
  const guestPhone = String(guest?.phone || "").replace(/\D/g, "");
  const verifierDigits = verifierRaw.replace(/\D/g, "");

  let method: "LAST_NAME" | "BOOKING_REF" | "ROOM_PIN" | null = null;
  if (qr.pin_hash && /^\d{4,6}$/.test(verifierRaw) && constantTimeEqualHex(hashPin(verifierRaw, String(qr.id)), String(qr.pin_hash))) {
    method = "ROOM_PIN";
  } else if (bookingRef && verifierLower === bookingRef) {
    method = "BOOKING_REF";
  } else if (
    verifierLower.length >= 2 &&
    (verifierLower === lastName ||
      verifierLower === fullName ||
      (guestEmail && verifierLower === guestEmail) ||
      (verifierDigits.length >= 4 && guestPhone.endsWith(verifierDigits)))
  ) {
    method = "LAST_NAME";
  }

  if (!method) {
    const nextFails = Number(rl?.failed_attempts || 0) + 1;
    const lockedUntil = nextFails >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    await neonSql`
      insert into public.qr_verify_rate_limits (id, failed_attempts, locked_until, updated_at)
      values (${rlKey}, ${nextFails}, ${lockedUntil}::timestamptz, now())
      on conflict (id) do update set
        failed_attempts = ${nextFails},
        locked_until = ${lockedUntil}::timestamptz,
        updated_at = now()
    `;
    await neonSql`
      insert into public.room_qr_scan_logs (property_id, room_id, qr_code_id, reservation_id, ip_hash, auth_outcome)
      values (${qr.property_id}::uuid, ${qr.room_id}::uuid, ${qr.id}::uuid, ${activeRes.id}::uuid, ${ipH}, 'FAILED_VERIFY')
    `;
    throw new Error("Verification did not match the checked-in guest for this room.");
  }

  // Clear rate limit on success
  await neonSql`delete from public.qr_verify_rate_limits where id = ${rlKey}`;

  const expiresDate = new Date(`${activeRes.check_out}T14:00:00Z`);
  const expiresAt = Number.isNaN(expiresDate.getTime()) || expiresDate.getTime() < Date.now()
    ? new Date(Date.now() + 48 * 3600 * 1000)
    : expiresDate;

  const lang = (params.language || "en").slice(0, 12);
  const sessionId = crypto.randomUUID();
  const signedToken = signGuestSessionToken({
    sid: sessionId,
    pid: String(qr.property_id),
    rid: String(activeRes.id),
    gid: String(activeRes.guest_id),
    rmId: String(qr.room_id),
    qrid: String(qr.id),
    exp: expiresAt.getTime(),
  });

  await neonSql`
    insert into public.guest_access_sessions (
      id, property_id, reservation_id, guest_id, room_id, room_number, qr_code_id,
      token_hash, verification_method, preferred_language, expires_at, is_active
    )
    values (
      ${sessionId}::uuid, ${qr.property_id}::uuid, ${activeRes.id}::uuid, ${activeRes.guest_id}::uuid,
      ${qr.room_id}::uuid, ${qr.room_number}, ${qr.id}::uuid, ${hashToken(signedToken)},
      ${method}, ${lang}, ${expiresAt.toISOString()}::timestamptz, true
    )
  `;

  await neonSql`
    insert into public.room_qr_scan_logs (property_id, room_id, qr_code_id, reservation_id, ip_hash, auth_outcome)
    values (${qr.property_id}::uuid, ${qr.room_id}::uuid, ${qr.id}::uuid, ${activeRes.id}::uuid, ${ipH}, 'VERIFIED')
  `;

  return {
    signedToken,
    maxAgeSeconds: Math.max(3600, Math.floor((expiresAt.getTime() - Date.now()) / 1000)),
    guestName: guest?.full_name ?? "Guest",
    roomNumber: qr.room_number,
  };
}

export async function getVerifiedPortalState(guest: VerifiedGuestContext) {
  const [wifiRows, orders, orderLines, requests, convRows, checkoutRows, reviewRows] = await Promise.all([
    neonSql`select * from public.property_wifi_profiles where property_id = ${guest.propertyId}::uuid and is_active = true order by is_default desc, created_at asc`,
    neonSql`select * from public.pos_orders where reservation_id = ${guest.reservationId}::uuid order by created_at desc limit 25`,
    neonSql`
      select l.* from public.pos_order_lines l
      join public.pos_orders o on o.id = l.order_id
      where o.reservation_id = ${guest.reservationId}::uuid
      order by l.created_at asc
    `,
    neonSql`select * from public.guest_service_requests where reservation_id = ${guest.reservationId}::uuid order by created_at desc limit 30`,
    neonSql`select * from public.guest_conversations where reservation_id = ${guest.reservationId}::uuid limit 1`,
    neonSql`select * from public.guest_checkout_requests where reservation_id = ${guest.reservationId}::uuid order by requested_at desc limit 1`,
    neonSql`select * from public.guest_stay_reviews where reservation_id = ${guest.reservationId}::uuid limit 1`,
  ]);

  let floor: number | null = null;
  let folio: { charges: any[]; payments: any[]; totals: { taxable: number; tax: number; chargesTotal: number; paid: number; balance: number } } = {
    charges: [],
    payments: [],
    totals: { taxable: 0, tax: 0, chargesTotal: 0, paid: 0, balance: 0 },
  };

  try {
    const [{ data: roomRow }, { data: charges }, { data: payments }] = await Promise.all([
      supabaseAdmin.from("rooms").select("floor").eq("id", guest.roomId).maybeSingle(),
      supabaseAdmin.from("folio_charges").select("*").eq("reservation_id", guest.reservationId).order("created_at", { ascending: false }),
      supabaseAdmin.from("payments").select("*").eq("reservation_id", guest.reservationId).order("created_at", { ascending: false }),
    ]);
    floor = roomRow?.floor ?? null;
    const rows = charges ?? [];
    const taxable = rows.reduce((s: number, c: any) => s + Number(c.amount || 0), 0);
    const tax = rows.reduce((s: number, c: any) => s + (Number(c.amount || 0) * Number(c.rate || 0)) / 100, 0);
    const chargesTotal = Math.round((taxable + tax) * 100) / 100;
    const paid = (payments ?? [])
      .filter((p: any) => p.status === "completed")
      .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
    folio = {
      charges: rows,
      payments: payments ?? [],
      totals: {
        taxable: Math.round(taxable * 100) / 100,
        tax: Math.round(tax * 100) / 100,
        chargesTotal,
        paid,
        balance: Math.round((chargesTotal - paid) * 100) / 100,
      },
    };
  } catch {
    // Keep safe defaults
  }

  // Pick floor-matching Wi-Fi profile first, else default
  const matchedWifi =
    wifiRows.find((w: any) => floor !== null && Array.isArray(w.floor_scope) && w.floor_scope.includes(floor)) ||
    wifiRows[0] ||
    null;

  let wifi: any = null;
  if (matchedWifi) {
    const plainPassword = decryptSecret(matchedWifi.encrypted_password);
    const wifiQrPayload = buildWifiQrPayload(matchedWifi.ssid, matchedWifi.security_type, plainPassword);
    wifi = {
      id: matchedWifi.id,
      name: matchedWifi.name,
      ssid: matchedWifi.ssid,
      security_type: matchedWifi.security_type,
      password: plainPassword,
      captive_portal_url: matchedWifi.captive_portal_url,
      instructions: matchedWifi.instructions,
      bandwidth_mbps: matchedWifi.bandwidth_mbps,
      qrDataUrl: await generateQrDataUrl(wifiQrPayload, { width: 220 }),
    };
  }

  const linesByOrder = new Map<string, any[]>();
  for (const l of orderLines) {
    const k = String(l.order_id);
    linesByOrder.set(k, [...(linesByOrder.get(k) ?? []), l]);
  }

  let messages: any[] = [];
  const conv = convRows[0] ?? null;
  if (conv) {
    messages = await neonSql`
      select id, sender_type, sender_name, content, source_language, action_card, is_read, created_at
      from public.guest_messages
      where conversation_id = ${conv.id}::uuid and is_internal_note = false
      order by created_at asc
      limit 150
    `;
  }

  return {
    guest,
    wifi,
    orders: orders.map((o: any) => ({ ...o, lines: linesByOrder.get(String(o.id)) ?? [] })),
    requests,
    conversation: conv,
    messages,
    folio,
    checkoutRequest: checkoutRows[0] ?? null,
    review: reviewRows[0] ?? null,
  };
}

export async function placeGuestRoomOrder(params: {
  guest: VerifiedGuestContext;
  items: Array<{
    itemId: string;
    quantity: number;
    modifiers?: string[];
    specialInstructions?: string;
  }>;
  paymentMode: "ROOM_CHARGE" | "PAY_NOW_UPI" | "PAY_NOW_CARD";
  deliveryInstructions?: string;
  idempotencyKey: string;
}) {
  if (!params.items.length) throw new Error("Your cart is empty.");

  const replay = await neonSql`
    select * from public.pos_orders where idempotency_key = ${params.idempotencyKey} limit 1
  `;
  if (replay[0]) return { order: replay[0], isReplay: true };

  const property = await getPropertyById(params.guest.propertyId);
  if (!property) throw new Error("Property not found.");

  const itemIds = params.items.map((i) => i.itemId);
  const dbItems = await neonSql`
    select m.*, c.outlet_id, o.gst_pct, o.service_charge_pct, o.hsn_sac
    from public.pos_menu_items m
    join public.pos_menu_categories c on c.id = m.category_id
    join public.pos_outlets o on o.id = c.outlet_id
    where m.property_id = ${params.guest.propertyId}::uuid
      and m.id = any(${itemIds}::uuid[])
  `;

  const byId = new Map<string, any>();
  for (const row of dbItems) byId.set(String(row.id), row);

  let subtotalCents = 0;
  let taxCents = 0;
  let maxPrep = 15;
  const computedLines: Array<{
    itemId: string;
    name: string;
    unitPriceCents: number;
    quantity: number;
    modifiers: Array<{ name: string; extra_price_cents: number }>;
    lineTotalCents: number;
    kitchenStation: string;
    specialInstructions?: string;
    hsnCode: string;
  }> = [];

  for (const reqLine of params.items) {
    const dbItem = byId.get(reqLine.itemId);
    if (!dbItem) throw new Error("One or more menu items are no longer available.");
    if (!dbItem.is_available) throw new Error(`${dbItem.name} is currently sold out.`);
    const qty = Math.max(1, Math.min(50, Math.floor(reqLine.quantity)));

    const schemaMods = Array.isArray(dbItem.modifiers_schema) ? dbItem.modifiers_schema : [];
    const selectedMods: Array<{ name: string; extra_price_cents: number }> = [];
    let modExtra = 0;
    for (const mName of reqLine.modifiers ?? []) {
      const found = schemaMods.find((sm: any) => sm.name === mName);
      if (found) {
        const extra = Number(found.extra_price_cents || 0);
        modExtra += extra;
        selectedMods.push({ name: found.name, extra_price_cents: extra });
      }
    }

    const unitCents = Number(dbItem.base_price_cents) + modExtra;
    const lineTotal = unitCents * qty;
    const gstPct = Number(dbItem.tax_rate_pct ?? dbItem.gst_pct ?? 5);
    subtotalCents += lineTotal;
    taxCents += Math.round((lineTotal * gstPct) / 100);
    maxPrep = Math.max(maxPrep, Number(dbItem.prep_time_minutes || 20));

    computedLines.push({
      itemId: String(dbItem.id),
      name: String(dbItem.name),
      unitPriceCents: unitCents,
      quantity: qty,
      modifiers: selectedMods,
      lineTotalCents: lineTotal,
      kitchenStation: String(dbItem.kitchen_station || "ROOM_SERVICE_PACK"),
      specialInstructions: reqLine.specialInstructions,
      hsnCode: String(dbItem.hsn_code || dbItem.hsn_sac || "996331"),
    });
  }

  const firstItem = dbItems[0];
  const serviceChargePct = Number(firstItem?.service_charge_pct ?? 0);
  const serviceChargeCents = Math.round((subtotalCents * serviceChargePct) / 100);
  const totalCents = subtotalCents + taxCents + serviceChargeCents;
  const orderNumber = `RS-${params.guest.roomNumber}-${Date.now().toString().slice(-5)}`;
  const estDelivery = new Date(Date.now() + maxPrep * 60_000).toISOString();

  // Post to PMS folio_charges in Supabase when ROOM_CHARGE
  let folioChargeId: string | null = null;
  const paymentStatus = params.paymentMode === "ROOM_CHARGE" ? "ROOM_CHARGED" : "UNPAID";

  if (params.paymentMode === "ROOM_CHARGE") {
    const taxableUnits = Math.round((subtotalCents + serviceChargeCents)) / 100;
    const effectiveRate = subtotalCents > 0 ? Math.round(((taxCents / (subtotalCents + serviceChargeCents)) * 100) * 100) / 100 : 5;
    const summaryDesc = `In-Room Dining (${orderNumber}): ${computedLines.map((l) => `${l.quantity}x ${l.name}`).join(", ").slice(0, 140)}`;
    try {
      const { data: fc, error: fcErr } = await supabaseAdmin
        .from("folio_charges")
        .insert({
          reservation_id: params.guest.reservationId,
          guest_id: params.guest.guestId,
          category: "restaurant",
          description: summaryDesc,
          hsn_sac: computedLines[0]?.hsnCode ?? "996331",
          quantity: 1,
          unit_price: taxableUnits,
          rate: effectiveRate,
          amount: taxableUnits,
          charge_date: new Date().toISOString().slice(0, 10),
          notes: `Room QR Order ${orderNumber} · ${params.idempotencyKey}`,
        } as never)
        .select("id")
        .single();
      if (!fcErr && fc?.id) folioChargeId = String(fc.id);
    } catch {
      // If Supabase is momentarily unreachable, order still persists and can reconcile via folio_charge_id = null
    }
  }

  const insertedOrders = await neonSql`
    insert into public.pos_orders (
      order_number, property_id, outlet_id, order_type, reservation_id, guest_id, room_id,
      room_number, guest_name, order_status, payment_mode, payment_status,
      subtotal_cents, tax_cents, service_charge_cents, total_cents, idempotency_key,
      folio_charge_id, delivery_instructions, estimated_delivery_at
    )
    values (
      ${orderNumber}, ${params.guest.propertyId}::uuid, ${firstItem.outlet_id}::uuid, 'ROOM_SERVICE',
      ${params.guest.reservationId}::uuid, ${params.guest.guestId}::uuid, ${params.guest.roomId}::uuid,
      ${params.guest.roomNumber}, ${params.guest.guestName}, 'SENT_TO_KITCHEN',
      ${params.paymentMode}, ${paymentStatus}, ${subtotalCents}, ${taxCents}, ${serviceChargeCents},
      ${totalCents}, ${params.idempotencyKey}, ${folioChargeId},
      ${params.deliveryInstructions ?? null}, ${estDelivery}::timestamptz
    )
    returning *
  `;
  const order = insertedOrders[0];

  const stations = new Set<string>();
  for (const line of computedLines) {
    stations.add(line.kitchenStation);
    await neonSql`
      insert into public.pos_order_lines (
        order_id, item_id, item_name, unit_price_cents, quantity, modifiers, line_total_cents, kitchen_station, kot_status, special_instructions
      )
      values (
        ${order.id}::uuid, ${line.itemId}::uuid, ${line.name}, ${line.unitPriceCents}, ${line.quantity},
        ${JSON.stringify(line.modifiers)}::jsonb, ${line.lineTotalCents}, ${line.kitchenStation}, 'SENT', ${line.specialInstructions ?? null}
      )
    `;
  }

  for (const station of stations) {
    await neonSql`
      insert into public.kitchen_tickets (property_id, order_id, station, ticket_number, room_number, status, prep_time_minutes_target)
      values (${params.guest.propertyId}::uuid, ${order.id}::uuid, ${station}, ${`KOT-${orderNumber.slice(-5)}`}, ${params.guest.roomNumber}, 'QUEUED', ${maxPrep})
    `;
  }

  try {
    await supabaseAdmin.from("notifications").insert({
      title: `New Room ${params.guest.roomNumber} Dining Order (${orderNumber})`,
      body: computedLines.map((l) => `${l.quantity}x ${l.name}`).join(", "),
      type: "info",
    } as never);
    await writeAudit(supabaseAdmin, params.guest.guestId, "guest_qr.order", "pos_order", String(order.id), {
      roomNumber: params.guest.roomNumber,
      totalCents,
      paymentMode: params.paymentMode,
    });
  } catch {
    // Non-blocking notification/audit
  }

  return { order, isReplay: false };
}

export async function submitGuestServiceRequest(params: {
  guest: VerifiedGuestContext;
  title: string;
  description?: string;
  category?: ServiceReqCategory;
}) {
  const routed = classifyServiceRequest(params.title, params.description, params.category);
  const slaDueAt = new Date(Date.now() + routed.slaMinutes * 60_000).toISOString();

  let linkedHkId: string | null = null;
  let linkedMtId: string | null = null;

  try {
    if (routed.department === "HOUSEKEEPING") {
      const { data: hk } = await supabaseAdmin
        .from("housekeeping_tasks")
        .insert({
          room_id: params.guest.roomId,
          task_type: "other",
          status: "pending",
          priority: routed.priority.toLowerCase(),
          notes: `[Room ${params.guest.roomNumber} QR Request] ${params.title}${params.description ? ` — ${params.description}` : ""}`,
        } as never)
        .select("id")
        .single();
      if (hk?.id) linkedHkId = String(hk.id);
    } else if (routed.department === "MAINTENANCE" || routed.department === "IT_WIFI") {
      const { data: mt } = await supabaseAdmin
        .from("maintenance_tickets")
        .insert({
          room_id: params.guest.roomId,
          title: `[Room ${params.guest.roomNumber}] ${params.title}`,
          description: params.description || `Submitted by ${params.guest.guestName} via Room QR (${routed.department})`,
          priority: routed.priority.toLowerCase(),
          status: "open",
        } as never)
        .select("id")
        .single();
      if (mt?.id) linkedMtId = String(mt.id);
    }
  } catch {
    // Non-blocking downstream task creation
  }

  const rows = await neonSql`
    insert into public.guest_service_requests (
      property_id, reservation_id, guest_id, room_id, room_number, guest_name,
      category, department, routing_source, title, description, priority, status,
      linked_housekeeping_task_id, linked_maintenance_ticket_id, sla_due_at
    )
    values (
      ${params.guest.propertyId}::uuid, ${params.guest.reservationId}::uuid, ${params.guest.guestId}::uuid,
      ${params.guest.roomId}::uuid, ${params.guest.roomNumber}, ${params.guest.guestName},
      ${routed.category}, ${routed.department}, ${routed.routingSource}, ${params.title},
      ${params.description ?? null}, ${routed.priority}, 'OPEN', ${linkedHkId}, ${linkedMtId},
      ${slaDueAt}::timestamptz
    )
    returning *
  `;

  try {
    await supabaseAdmin.from("notifications").insert({
      title: `Room ${params.guest.roomNumber} Request → ${routed.department.replace(/_/g, " ")}`,
      body: params.title,
      type: routed.priority === "URGENT" || routed.priority === "HIGH" ? "warning" : "info",
    } as never);
  } catch {
    // Non-blocking
  }

  return rows[0];
}

export async function ensureGuestConversation(guest: VerifiedGuestContext) {
  const existing = await neonSql`
    select * from public.guest_conversations where reservation_id = ${guest.reservationId}::uuid limit 1
  `;
  if (existing[0]) return existing[0];

  const created = await neonSql`
    insert into public.guest_conversations (
      property_id, reservation_id, guest_id, room_id, room_number, guest_name, channel, preferred_language
    )
    values (
      ${guest.propertyId}::uuid, ${guest.reservationId}::uuid, ${guest.guestId}::uuid,
      ${guest.roomId}::uuid, ${guest.roomNumber}, ${guest.guestName}, 'QR_PORTAL', ${guest.preferredLanguage}
    )
    on conflict (reservation_id) do update set updated_at = now()
    returning *
  `;
  return created[0];
}

export async function sendGuestChatMessage(params: {
  guest: VerifiedGuestContext;
  content: string;
  language?: string;
}) {
  const property = await getPropertyById(params.guest.propertyId);
  if (!property) throw new Error("Property not found.");

  const conv = await ensureGuestConversation(params.guest);
  const lang = (params.language || conv.preferred_language || "en").slice(0, 12);

  const guestMsgRows = await neonSql`
    insert into public.guest_messages (
      conversation_id, property_id, sender_type, sender_id, sender_name, content, source_language, is_internal_note, is_read
    )
    values (
      ${conv.id}::uuid, ${params.guest.propertyId}::uuid, 'GUEST', ${params.guest.guestId},
      ${params.guest.guestName}, ${params.content}, ${lang}, false, false
    )
    returning *
  `;

  try {
    await supabaseAdmin.from("guest_communications").insert({
      guest_id: params.guest.guestId,
      channel: "in-person",
      direction: "inbound",
      subject: `Room ${params.guest.roomNumber} QR Message`,
      body: params.content,
      status: "delivered",
      metadata: { source: "room_qr", conversation_id: conv.id, language: lang },
    } as never);
  } catch {
    // Non-blocking CRM mirror
  }

  let aiMessage: any = null;
  if (conv.ai_enabled && !conv.human_takeover) {
    const history = await neonSql`
      select sender_type, content from public.guest_messages
      where conversation_id = ${conv.id}::uuid and is_internal_note = false
      order by created_at desc limit 8
    `;

    const aiRes = await runGroundedGuestConcierge({
      property,
      guest: params.guest,
      message: params.content,
      language: lang,
      history: history.reverse() as any,
    });

    // Save English translation on guest message for staff inbox readability
    if (aiRes.translatedEnglish && aiRes.translatedEnglish !== params.content) {
      await neonSql`
        update public.guest_messages set translated_content = ${aiRes.translatedEnglish}
        where id = ${guestMsgRows[0].id}::uuid
      `;
    }

    const insertedAi = await neonSql`
      insert into public.guest_messages (
        conversation_id, property_id, sender_type, sender_id, sender_name, content, source_language, action_card, is_internal_note
      )
      values (
        ${conv.id}::uuid, ${params.guest.propertyId}::uuid, 'AI_CONCIERGE', 'ai_concierge',
        'AI Concierge', ${aiRes.replyText}, ${lang},
        ${aiRes.actionCard ? JSON.stringify(aiRes.actionCard) : null}::jsonb, false
      )
      returning *
    `;
    aiMessage = insertedAi[0];

    await neonSql`
      update public.guest_conversations set
        preferred_language = ${lang},
        assigned_department = coalesce(${aiRes.department ?? null}, assigned_department),
        human_takeover = case when ${aiRes.triggerHumanTakeover} then true else human_takeover end,
        ai_enabled = case when ${aiRes.triggerHumanTakeover} then false else ai_enabled end,
        takeover_reason = coalesce(${aiRes.takeoverReason ?? null}, takeover_reason),
        status = case when ${aiRes.triggerHumanTakeover} then 'PENDING_STAFF' else 'AI_HANDLING' end,
        unread_staff_count = case when ${aiRes.triggerHumanTakeover} then unread_staff_count + 1 else unread_staff_count end,
        last_message_at = now(),
        updated_at = now()
      where id = ${conv.id}::uuid
    `;
  } else {
    await neonSql`
      update public.guest_conversations set
        preferred_language = ${lang},
        status = 'PENDING_STAFF',
        unread_staff_count = unread_staff_count + 1,
        last_message_at = now(),
        updated_at = now()
      where id = ${conv.id}::uuid
    `;
  }

  return { guestMessage: guestMsgRows[0], aiMessage };
}

export async function submitDigitalCheckout(params: {
  guest: VerifiedGuestContext;
  overallRating?: number;
  cleanlinessRating?: number;
  diningRating?: number;
  wifiRating?: number;
  comment?: string;
  notes?: string;
}) {
  if (params.overallRating) {
    await neonSql`
      insert into public.guest_stay_reviews (
        property_id, reservation_id, guest_id, room_id, room_number,
        overall_rating, cleanliness_rating, dining_rating, wifi_rating, comment
      )
      values (
        ${params.guest.propertyId}::uuid, ${params.guest.reservationId}::uuid, ${params.guest.guestId}::uuid,
        ${params.guest.roomId}::uuid, ${params.guest.roomNumber}, ${params.overallRating},
        ${params.cleanlinessRating ?? null}, ${params.diningRating ?? null}, ${params.wifiRating ?? null},
        ${params.comment ?? null}
      )
      on conflict (reservation_id) do update set
        overall_rating = excluded.overall_rating,
        cleanliness_rating = excluded.cleanliness_rating,
        dining_rating = excluded.dining_rating,
        wifi_rating = excluded.wifi_rating,
        comment = excluded.comment
    `;
  }

  const portal = await getVerifiedPortalState(params.guest);
  const balanceCents = Math.round((portal.folio?.totals?.balance ?? 0) * 100);
  const status = balanceCents > 0 ? "AWAITING_PAYMENT" : "READY_FOR_FRONT_DESK";

  const rows = await neonSql`
    insert into public.guest_checkout_requests (
      property_id, reservation_id, guest_id, room_id, room_number, folio_balance_cents, status, notes
    )
    values (
      ${params.guest.propertyId}::uuid, ${params.guest.reservationId}::uuid, ${params.guest.guestId}::uuid,
      ${params.guest.roomId}::uuid, ${params.guest.roomNumber}, ${balanceCents}, ${status}, ${params.notes ?? null}
    )
    returning *
  `;

  try {
    await supabaseAdmin.from("notifications").insert({
      title: `Digital Checkout Requested · Room ${params.guest.roomNumber}`,
      body: balanceCents > 0 ? `Pending folio balance: ${(balanceCents / 100).toFixed(2)}` : "Folio settled — ready for checkout.",
      type: "info",
    } as never);
  } catch {
    // Non-blocking
  }

  return { checkoutRequest: rows[0], balanceCents };
}
