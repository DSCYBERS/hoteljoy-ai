import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { writeAudit } from "./audit.server";

const uuid = z.string().uuid();

// --------------------------------------------------------------- housekeeping tasks
export const listHousekeepingTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        status: z.string().optional(),
        room_id: uuid.optional(),
        assignee_id: uuid.optional(),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = supabase
      .from("housekeeping_tasks")
      .select("*, rooms(number), profiles(full_name)")
      .order("created_at", { ascending: false });
    if (data?.status) q = q.eq("status", data.status);
    if (data?.room_id) q = q.eq("room_id", data.room_id);
    if (data?.assignee_id) q = q.eq("assignee_id", data.assignee_id);
    const { data: rows, error } = await q;
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return rows ?? [];
  });

export const upsertHousekeepingTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        id: uuid.optional(),
        room_id: uuid.optional(),
        assignee_id: uuid.optional(),
        task_type: z
          .enum(["cleaning", "turndown", "deep_clean", "inspection", "other"])
          .default("cleaning"),
        status: z.enum(["pending", "in_progress", "completed", "skipped"]).default("pending"),
        priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
        notes: z.string().nullable().optional(),
        scheduled_for: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase
          .from("housekeeping_tasks")
          .update(rest as never)
          .eq("id", id)
          .select()
          .single()
      : supabase
          .from("housekeeping_tasks")
          .insert({ ...rest, created_by: userId } as never)
          .select()
          .single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(
      supabase,
      userId,
      id ? "hk.task.update" : "hk.task.create",
      "housekeeping_task",
      row.id,
      { room_id: data.room_id, status: data.status },
    );
    return row;
  });

export const deleteHousekeepingTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("housekeeping_tasks").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "hk.task.delete", "housekeeping_task", data.id, {});
    return { ok: true };
  });

// --------------------------------------------------------------- maintenance tickets
export const listMaintenanceTickets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        status: z.string().optional(),
        priority: z.string().optional(),
        room_id: uuid.optional(),
        assignee_id: uuid.optional(),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = supabase
      .from("maintenance_tickets")
      .select("*, rooms(number), profiles(full_name)")
      .order("created_at", { ascending: false });
    if (data?.status) q = q.eq("status", data.status);
    if (data?.priority) q = q.eq("priority", data.priority);
    if (data?.room_id) q = q.eq("room_id", data.room_id);
    if (data?.assignee_id) q = q.eq("assignee_id", data.assignee_id);
    const { data: rows, error } = await q;
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return rows ?? [];
  });

export const upsertMaintenanceTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        id: uuid.optional(),
        room_id: uuid.optional(),
        title: z.string().trim().min(2).max(200),
        description: z.string().nullable().optional(),
        priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
        status: z.enum(["open", "in_progress", "resolved", "closed"]).default("open"),
        assignee_id: uuid.optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase
          .from("maintenance_tickets")
          .update(rest as never)
          .eq("id", id)
          .select()
          .single()
      : supabase
          .from("maintenance_tickets")
          .insert({ ...rest, reported_by: userId } as never)
          .select()
          .single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(
      supabase,
      userId,
      id ? "mt.ticket.update" : "mt.ticket.create",
      "maintenance_ticket",
      row.id,
      { title: data.title, status: data.status },
    );
    return row;
  });

export const deleteMaintenanceTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("maintenance_tickets").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "mt.ticket.delete", "maintenance_ticket", data.id, {});
    return { ok: true };
  });

// --------------------------------------------------------------- assets
export const listAssets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        category: z.string().optional(),
        status: z.string().optional(),
        room_id: uuid.optional(),
      })
      .parse(d ?? {}),
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    let q = supabase
      .from("asset_inventory")
      .select("*, rooms(number)")
      .order("created_at", { ascending: false });
    if (data?.category) q = q.eq("category", data.category);
    if (data?.status) q = q.eq("status", data.status);
    if (data?.room_id) q = q.eq("room_id", data.room_id);
    const { data: rows, error } = await q;
    if (error) {
      if (error.code === "PGRST205") return [];
      throw error;
    }
    return rows ?? [];
  });

export const upsertAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        id: uuid.optional(),
        name: z.string().trim().min(2).max(200),
        category: z.string().trim().min(1).max(80),
        location: z.string().nullable().optional(),
        room_id: uuid.optional(),
        serial_number: z.string().nullable().optional(),
        purchase_date: z.string().nullable().optional(),
        purchase_cost: z.number().nonnegative().optional(),
        warranty_expiry: z.string().nullable().optional(),
        status: z.enum(["active", "in_repair", "retired", "lost"]).default("active"),
        condition: z.enum(["excellent", "good", "fair", "poor"]).default("good"),
        notes: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase
          .from("asset_inventory")
          .update(rest as never)
          .eq("id", id)
          .select()
          .single()
      : supabase
          .from("asset_inventory")
          .insert({ ...rest, created_by: userId } as never)
          .select()
          .single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(
      supabase,
      userId,
      id ? "asset.update" : "asset.create",
      "asset_inventory",
      row.id,
      { name: data.name, category: data.category },
    );
    return row;
  });

export const deleteAsset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("asset_inventory").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "asset.delete", "asset_inventory", data.id, {});
    return { ok: true };
  });

// --------------------------------------------------------------- housekeeping checklists
export const listHousekeepingChecklists = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("housekeeping_checklists")
      .select("*")
      .order("name");
    if (error) throw error;
    return data ?? [];
  });

export const upsertHousekeepingChecklist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) =>
    z
      .object({
        id: uuid.optional(),
        room_type: z.string().trim().min(1).max(80),
        name: z.string().trim().min(1).max(200),
        items: z.array(z.string()).default([]),
        is_active: z.boolean().default(true),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { id, ...rest } = data;
    const q = id
      ? supabase
          .from("housekeeping_checklists")
          .update(rest as never)
          .eq("id", id)
          .select()
          .single()
      : supabase
          .from("housekeeping_checklists")
          .insert({ ...rest, created_by: userId } as never)
          .select()
          .single();
    const { data: row, error } = await q;
    if (error) throw error;
    await writeAudit(
      supabase,
      userId,
      id ? "hkcl.update" : "hkcl.create",
      "housekeeping_checklist",
      row.id,
      { name: data.name },
    );
    return row;
  });

export const deleteHousekeepingChecklist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("housekeeping_checklists").delete().eq("id", data.id);
    if (error) throw error;
    await writeAudit(supabase, userId, "hkcl.delete", "housekeeping_checklist", data.id, {});
    return { ok: true };
  });
