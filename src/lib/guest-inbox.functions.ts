import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";
import { assertStaffRole, resolveStaffDisplayName } from "./staff-role-auth.server";

const INBOX_STAFF_ROLES = [
  "super_admin",
  "hotel_owner",
  "general_manager",
  "receptionist",
  "housekeeping",
  "maintenance",
  "restaurant_staff",
];

const uuid = z.string().uuid();

export const listGuestInboxFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { neonSql } = await import("./neon-db.server");
    const { getOrBootstrapDefaultProperty } = await import("./room-qr/property.server");
    const property = await getOrBootstrapDefaultProperty(context.supabase);

    const [conversations, messages, requests, checkouts, reviews, scanAgg, orderAgg] = await Promise.all([
      neonSql`select * from public.guest_conversations where property_id = ${property.id}::uuid order by last_message_at desc limit 100`,
      neonSql`select * from public.guest_messages where property_id = ${property.id}::uuid order by created_at asc limit 600`,
      neonSql`select * from public.guest_service_requests where property_id = ${property.id}::uuid order by created_at desc limit 150`,
      neonSql`select * from public.guest_checkout_requests where property_id = ${property.id}::uuid order by requested_at desc limit 50`,
      neonSql`select * from public.guest_stay_reviews where property_id = ${property.id}::uuid order by created_at desc limit 50`,
      neonSql`
        select
          count(*)::int as total_scans,
          count(*) filter (where auth_outcome = 'VERIFIED')::int as verified_scans,
          count(*) filter (where scanned_at > now() - interval '24 hours')::int as scans_24h
        from public.room_qr_scan_logs
        where property_id = ${property.id}::uuid
      `,
      neonSql`
        select
          count(*)::int as total_orders,
          coalesce(sum(total_cents) filter (where order_status != 'CANCELLED'), 0)::bigint as total_revenue_cents
        from public.pos_orders
        where property_id = ${property.id}::uuid
      `,
    ]);

    const messagesByConv = new Map<string, any[]>();
    for (const m of messages) {
      const k = String(m.conversation_id);
      messagesByConv.set(k, [...(messagesByConv.get(k) ?? []), m]);
    }

    return {
      property,
      conversations: conversations.map((c: any) => ({
        ...c,
        messages: messagesByConv.get(String(c.id)) ?? [],
      })),
      requests,
      checkouts,
      reviews,
      metrics: {
        totalScans: scanAgg[0]?.total_scans ?? 0,
        verifiedScans: scanAgg[0]?.verified_scans ?? 0,
        scans24h: scanAgg[0]?.scans_24h ?? 0,
        totalOrders: orderAgg[0]?.total_orders ?? 0,
        totalRevenueCents: Number(orderAgg[0]?.total_revenue_cents ?? 0),
        openRequests: requests.filter((r: any) => ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(r.status)).length,
        pendingCheckouts: checkouts.filter((c: any) => ["REQUESTED", "READY_FOR_FRONT_DESK", "AWAITING_PAYMENT"].includes(c.status)).length,
        avgRating:
          reviews.length > 0
            ? Number((reviews.reduce((s: number, r: any) => s + Number(r.overall_rating || 0), 0) / reviews.length).toFixed(2))
            : null,
      },
    };
  });

export const sendStaffMessageFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        conversationId: uuid,
        content: z.string().trim().min(1).max(2000),
        isInternalNote: z.boolean().default(false),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(context, INBOX_STAFF_ROLES, "Staff permission required to message guests.");
    const { supabase, userId } = context;
    const { neonSql } = await import("./neon-db.server");
    const convRows = await neonSql`
      select * from public.guest_conversations where id = ${data.conversationId}::uuid limit 1
    `;
    const conv = convRows[0];
    if (!conv) throw new Error("Conversation not found.");

    const senderName = resolveStaffDisplayName(context, "Hotel Staff");
    const inserted = await neonSql`
      insert into public.guest_messages (
        conversation_id, property_id, sender_type, sender_id, sender_name, content, is_internal_note, is_read
      )
      values (
        ${conv.id}::uuid, ${conv.property_id}::uuid, 'STAFF', ${userId}, ${senderName}, ${data.content}, ${data.isInternalNote}, false
      )
      returning *
    `;

    await neonSql`
      update public.guest_conversations set
        unread_staff_count = 0,
        unread_guest_count = case when ${data.isInternalNote} then unread_guest_count else unread_guest_count + 1 end,
        status = case when ${data.isInternalNote} then status else 'OPEN' end,
        last_message_at = now(),
        updated_at = now()
      where id = ${conv.id}::uuid
    `;

    if (!data.isInternalNote && conv.guest_id) {
      try {
        await supabase.from("guest_communications").insert({
          guest_id: conv.guest_id,
          channel: "in-person",
          direction: "outbound",
          subject: `Room ${conv.room_number} QR Concierge Reply`,
          body: data.content,
          status: "delivered",
          created_by: userId,
          metadata: { source: "room_qr", conversation_id: conv.id },
        } as never);
      } catch {
        // Non-blocking audit mirror to CRM touchpoints
      }
    }

    return inserted[0];
  });

export const toggleConversationTakeoverFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        conversationId: uuid,
        humanTakeover: z.boolean(),
        assignedDepartment: z.string().optional(),
        reason: z.string().max(300).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(context, INBOX_STAFF_ROLES, "Staff permission required for conversation control.");
    const { neonSql } = await import("./neon-db.server");
    const staffName = resolveStaffDisplayName(context, "Front Desk");
    const rows = await neonSql`
      update public.guest_conversations set
        human_takeover = ${data.humanTakeover},
        ai_enabled = ${!data.humanTakeover},
        takeover_by = ${data.humanTakeover ? staffName : null},
        takeover_reason = ${data.reason ?? null},
        assigned_department = coalesce(${data.assignedDepartment ?? null}, assigned_department),
        status = ${data.humanTakeover ? "PENDING_STAFF" : "AI_HANDLING"},
        updated_at = now()
      where id = ${data.conversationId}::uuid
      returning *
    `;
    const conv = rows[0];
    if (!conv) throw new Error("Conversation not found.");

    await neonSql`
      insert into public.guest_messages (
        conversation_id, property_id, sender_type, sender_id, sender_name, content, is_internal_note
      )
      values (
        ${conv.id}::uuid, ${conv.property_id}::uuid, 'SYSTEM', ${context.userId}, 'System',
        ${data.humanTakeover ? `${staffName} took over this conversation from AI Concierge.` : `AI Concierge resumed automated assistance.`},
        false
      )
    `;
    return conv;
  });

export const updateServiceRequestStatusFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        requestId: uuid,
        status: z.enum(["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "CANCELLED"]),
        department: z.enum(["FRONT_DESK", "HOUSEKEEPING", "MAINTENANCE", "KITCHEN", "CONCIERGE", "BELL_DESK", "IT_WIFI"]).optional(),
        resolutionNotes: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertStaffRole(context, INBOX_STAFF_ROLES, "Staff permission required to update service requests.");
    const { supabase, userId } = context;
    const { neonSql } = await import("./neon-db.server");
    const staffName = resolveStaffDisplayName(context, "Staff");

    const rows = await neonSql`
      update public.guest_service_requests set
        status = ${data.status},
        department = coalesce(${data.department ?? null}, department),
        assigned_staff_id = ${userId},
        assigned_staff_name = ${staffName},
        resolution_notes = coalesce(${data.resolutionNotes ?? null}, resolution_notes),
        resolved_at = case when ${data.status} in ('RESOLVED', 'CLOSED') then now() else resolved_at end,
        updated_at = now()
      where id = ${data.requestId}::uuid
      returning *
    `;
    const req = rows[0];
    if (!req) throw new Error("Service request not found.");

    // Sync linked Housekeeping or Maintenance ticket in Supabase
    if (req.linked_housekeeping_task_id) {
      const hkStatus =
        data.status === "IN_PROGRESS"
          ? "in_progress"
          : data.status === "RESOLVED" || data.status === "CLOSED"
            ? "completed"
            : data.status === "CANCELLED"
              ? "skipped"
              : "pending";
      await supabase
        .from("housekeeping_tasks")
        .update({ status: hkStatus } as never)
        .eq("id", req.linked_housekeeping_task_id);
    }
    if (req.linked_maintenance_ticket_id) {
      const mtStatus =
        data.status === "IN_PROGRESS"
          ? "in_progress"
          : data.status === "RESOLVED"
            ? "resolved"
            : data.status === "CLOSED" || data.status === "CANCELLED"
              ? "closed"
              : "open";
      await supabase
        .from("maintenance_tickets")
        .update({ status: mtStatus } as never)
        .eq("id", req.linked_maintenance_ticket_id);
    }

    await writeAudit(supabase, userId, "guest_request.status", "guest_service_request", req.id, {
      status: data.status,
      department: req.department,
      roomNumber: req.room_number,
    });
    return req;
  });

export const completeGuestCheckoutRequestFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ checkoutRequestId: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    await assertStaffRole(
      context,
      ["super_admin", "hotel_owner", "general_manager", "receptionist"],
      "Front Desk, GM, Owner, or Admin role required to complete guest checkouts.",
    );
    const { supabase, userId } = context;
    const { neonSql } = await import("./neon-db.server");
    const rows = await neonSql`
      update public.guest_checkout_requests set
        status = 'COMPLETED',
        completed_at = now()
      where id = ${data.checkoutRequestId}::uuid
      returning *
    `;
    const req = rows[0];
    if (!req) throw new Error("Checkout request not found.");

    await supabase
      .from("reservations")
      .update({ status: "checked_out" } as never)
      .eq("id", req.reservation_id);

    await supabase
      .from("rooms")
      .update({ status: "cleaning" } as never)
      .eq("id", req.room_id);

    await neonSql`
      update public.guest_access_sessions set is_active = false where reservation_id = ${req.reservation_id}::uuid
    `;

    await writeAudit(supabase, userId, "guest_checkout.complete", "reservation", req.reservation_id, {
      roomNumber: req.room_number,
    });
    return req;
  });
