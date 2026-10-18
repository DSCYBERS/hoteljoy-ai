import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getExecutiveDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const supabase = context.supabase;
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const start30 = new Date(today.getTime() - 29 * 86400000).toISOString().slice(0, 10);
    const startMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString();

    const [
      roomsAll,
      roomsAvail,
      roomsCleaning,
      roomsMaint,
      todayCheckins,
      todayCheckouts,
      todayPayments,
      monthPayments,
      revenueSeries,
      restaurantToday,
      maintOpen,
      hkPending,
      recentAudit,
      insights,
      complaintsOpen,
    ] = await Promise.all([
      supabase.from("rooms").select("id, status"),
      supabase.from("rooms").select("*", { count: "exact", head: true }).eq("status", "available"),
      supabase.from("rooms").select("*", { count: "exact", head: true }).eq("status", "cleaning"),
      supabase
        .from("rooms")
        .select("*", { count: "exact", head: true })
        .eq("status", "maintenance"),
      supabase
        .from("reservations")
        .select("*, guests(full_name), rooms(number)")
        .eq("check_in", todayStr),
      supabase
        .from("reservations")
        .select("*, guests(full_name), rooms(number)")
        .eq("check_out", todayStr),
      supabase
        .from("payments")
        .select("amount, tax")
        .eq("status", "completed")
        .gte("created_at", `${todayStr}T00:00:00Z`),
      supabase
        .from("payments")
        .select("amount")
        .eq("status", "completed")
        .gte("created_at", startMonth),
      supabase
        .from("payments")
        .select("amount, created_at")
        .eq("status", "completed")
        .gte("created_at", `${start30}T00:00:00Z`),
      supabase
        .from("restaurant_orders")
        .select("total")
        .in("status", ["served", "paid"])
        .gte("created_at", `${todayStr}T00:00:00Z`),
      supabase
        .from("maintenance_tickets")
        .select("id, title, priority, status, created_at")
        .in("status", ["open", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("housekeeping_tasks")
        .select("*", { count: "exact", head: true })
        .in("status", ["pending", "in_progress"]),
      supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(8),
      supabase
        .from("ai_insights")
        .select("*")
        .eq("for_date", todayStr)
        .order("created_at", { ascending: false }),
      supabase
        .from("complaints")
        .select("*", { count: "exact", head: true })
        .in("status", ["open", "investigating"]),
    ]);

    const rooms = roomsAll.data ?? [];
    const totalRooms = rooms.length;
    const occupied = rooms.filter((r: any) => r.status === "occupied").length;
    const occupancyPct = totalRooms > 0 ? Math.round((occupied / totalRooms) * 100) : 0;

    const todayRevenue = (todayPayments.data ?? []).reduce(
      (s: number, p: any) => s + Number(p.amount || 0),
      0,
    );
    const monthRevenue = (monthPayments.data ?? []).reduce(
      (s: number, p: any) => s + Number(p.amount || 0),
      0,
    );
    const restaurantSales = (restaurantToday.data ?? []).reduce(
      (s: number, p: any) => s + Number(p.total || 0),
      0,
    );

    // Bucket the 30-day series by day
    const buckets = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today.getTime() - (29 - i) * 86400000).toISOString().slice(0, 10);
      buckets.set(d, 0);
    }
    for (const p of revenueSeries.data ?? []) {
      const d = new Date(p.created_at).toISOString().slice(0, 10);
      if (buckets.has(d)) buckets.set(d, (buckets.get(d) ?? 0) + Number(p.amount || 0));
    }
    const revenue30d = Array.from(buckets.entries()).map(([date, amount]) => ({ date, amount }));

    return {
      kpis: {
        occupancyPct,
        occupied,
        totalRooms,
        availableRooms: roomsAvail.count ?? 0,
        cleaningRooms: roomsCleaning.count ?? 0,
        maintenanceRooms: roomsMaint.count ?? 0,
        todayRevenue,
        monthRevenue,
        restaurantSales,
        checkinsToday: todayCheckins.data?.length ?? 0,
        checkoutsToday: todayCheckouts.data?.length ?? 0,
        pendingHousekeeping: hkPending.count ?? 0,
        openComplaints: complaintsOpen.count ?? 0,
      },
      revenue30d,
      todayCheckins: todayCheckins.data ?? [],
      todayCheckouts: todayCheckouts.data ?? [],
      maintenanceAlerts: maintOpen.data ?? [],
      recentActivity: recentAudit.data ?? [],
      insights: insights.data ?? [],
    };
  });
