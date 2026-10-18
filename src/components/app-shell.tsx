import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMe } from "@/lib/auth.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  Building2,
  LayoutDashboard,
  Users,
  ShieldCheck,
  ScrollText,
  BedDouble,
  UserRound,
  CalendarDays,
  Settings,
  LogOut,
  Menu,
  Sparkles,
  Receipt,
  Percent,
  Briefcase,
  BarChart3,
  LineChart,
  Plug,
  TrendingUp,
  Radar,
  Mail,
  Award,
  MessageCircle,
  Clock,
  Wrench,
  Package,
  CalendarClock,
} from "lucide-react";
import { NotificationBell } from "./notification-bell";
import { AiChatFloating } from "./ai-chat-floating";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROLE_RANK, roleLabel, maxRoleRank, type Role } from "@/lib/roles";

type NavItem = { to: string; label: string; icon: any; minRole?: Role };

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, minRole: "maintenance" },
  { to: "/ai-manager", label: "AI Manager", icon: Sparkles, minRole: "receptionist" },
  { to: "/reservations", label: "Reservations", icon: CalendarDays, minRole: "receptionist" },
  { to: "/rooms", label: "Rooms", icon: BedDouble, minRole: "housekeeping" },
  { to: "/guests", label: "Guests", icon: UserRound, minRole: "receptionist" },
  { to: "/billing/invoices", label: "Invoices", icon: Receipt, minRole: "receptionist" },
  { to: "/corporate/companies", label: "Corporate", icon: Briefcase, minRole: "receptionist" },
  { to: "/revenue", label: "Revenue", icon: TrendingUp, minRole: "general_manager" },
  { to: "/market", label: "Market Intel", icon: Radar, minRole: "receptionist" },
  { to: "/crm/segments", label: "Segments", icon: Users, minRole: "receptionist" },
  { to: "/crm/campaigns", label: "Campaigns", icon: Mail, minRole: "receptionist" },
  { to: "/crm/loyalty", label: "Loyalty", icon: Award, minRole: "receptionist" },
  {
    to: "/crm/communications",
    label: "Communications",
    icon: MessageCircle,
    minRole: "receptionist",
  },
  { to: "/housekeeping", label: "Housekeeping", icon: BedDouble, minRole: "housekeeping" },
  { to: "/maintenance", label: "Maintenance", icon: Wrench, minRole: "maintenance" },
  { to: "/assets", label: "Assets", icon: Package, minRole: "maintenance" },
  { to: "/ota", label: "OTA Channels", icon: Plug, minRole: "general_manager" },
  { to: "/dashboard/corporate", label: "Corporate KPIs", icon: LineChart, minRole: "accountant" },
  { to: "/reports", label: "Reports", icon: BarChart3, minRole: "accountant" },
  { to: "/staff", label: "Staff", icon: Users, minRole: "general_manager" },
  { to: "/staff/roles", label: "Roles & Permissions", icon: ShieldCheck, minRole: "super_admin" },
  { to: "/staff/schedules", label: "Schedules", icon: CalendarClock, minRole: "general_manager" },
  { to: "/staff/attendance", label: "Attendance", icon: Clock, minRole: "general_manager" },
  { to: "/audit-logs", label: "Audit logs", icon: ScrollText, minRole: "general_manager" },
  { to: "/settings/gst", label: "GST Settings", icon: Percent, minRole: "hotel_owner" },
  { to: "/settings", label: "Settings", icon: Settings, minRole: "maintenance" },
];

export function useMe() {
  const fetchMe = useServerFn(getMe);
  return useQuery({ queryKey: ["me"], queryFn: () => fetchMe(), staleTime: 60_000 });
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me, isLoading: meLoading } = useMe();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useRouterState({ select: (s) => s.location.pathname });

  const rank = maxRoleRank(me?.roles ?? []);
  const items = NAV.filter((i) => !i.minRole || rank >= ROLE_RANK[i.minRole]);
  const primaryRole = (me?.roles ?? [])
    .slice()
    .sort((a, b) => (ROLE_RANK[b as Role] ?? 0) - (ROLE_RANK[a as Role] ?? 0))[0];

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-sidebar-border">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <div className="font-display font-semibold leading-tight">AI Hotel OS</div>
          <div className="text-[11px] uppercase tracking-wider text-sidebar-foreground/60">
            Front desk
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {meLoading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="mx-1 my-2 h-5 animate-pulse rounded bg-sidebar-accent/70" />
          ))}
        {items.map((it) => {
          const active =
            location === it.to || (it.to !== "/dashboard" && location.startsWith(it.to));
          const Icon = it.icon;
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4" /> {it.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3 text-sm">
          {meLoading ? (
            <div className="space-y-1.5">
              <div className="h-4 w-32 animate-pulse rounded bg-sidebar-accent/70" />
              <div className="h-3 w-20 animate-pulse rounded bg-sidebar-accent/50" />
            </div>
          ) : (
            <>
              <div className="font-medium truncate">{me?.profile?.full_name ?? "Signed in"}</div>
              <div className="text-xs text-sidebar-foreground/60">
                {primaryRole ? roleLabel(primaryRole) : "—"}
              </div>
            </>
          )}
        </div>
        <Button variant="secondary" size="sm" className="w-full" onClick={signOut}>
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">{sidebar}</div>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="flex items-center justify-between gap-3 border-b bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-display font-semibold lg:hidden">AI Hotel OS</span>
          </div>
          <NotificationBell />
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
      <AiChatFloating />
    </div>
  );
}
