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
  ChevronRight,
  Circle,
  Bell,
  BookOpen,
  HardHat,
  Layers,
  Pill,
  Stethoscope,
  Phone,
  MapPin,
  CreditCard,
  Building,
} from "lucide-react";
import { NotificationBell } from "./notification-bell";
import { AiChatFloating } from "./ai-chat-floating";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROLE_RANK, roleLabel, maxRoleRank, type Role } from "@/lib/roles";

type NavSection = { label: string; items: NavItem[] };
type NavItem = { to: string; label: string; icon: any; minRole?: Role };

const NAV: NavSection[] = [
  {
    label: "Operations",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, minRole: "maintenance" },
      { to: "/reservations", label: "Reservations", icon: CalendarDays, minRole: "receptionist" },
      { to: "/rooms", label: "Rooms", icon: BedDouble, minRole: "housekeeping" },
      { to: "/guests", label: "Guests", icon: UserRound, minRole: "receptionist" },
      { to: "/housekeeping", label: "Housekeeping", icon: HardHat, minRole: "housekeeping" },
      { to: "/maintenance", label: "Maintenance", icon: Wrench, minRole: "maintenance" },
      { to: "/assets", label: "Assets", icon: Package, minRole: "maintenance" },
    ],
  },
  {
    label: "Revenue & Commercial",
    items: [
      { to: "/revenue", label: "Revenue", icon: TrendingUp, minRole: "general_manager" },
      { to: "/billing/invoices", label: "Invoices", icon: Receipt, minRole: "receptionist" },
      { to: "/corporate/companies", label: "Corporate", icon: Briefcase, minRole: "receptionist" },
      { to: "/market", label: "Market Intel", icon: Radar, minRole: "receptionist" },
      { to: "/ota", label: "OTA Channels", icon: Plug, minRole: "general_manager" },
    ],
  },
  {
    label: "CRM",
    items: [
      { to: "/crm/segments", label: "Segments", icon: Users, minRole: "receptionist" },
      { to: "/crm/campaigns", label: "Campaigns", icon: Mail, minRole: "receptionist" },
      { to: "/crm/loyalty", label: "Loyalty", icon: Award, minRole: "receptionist" },
      {
        to: "/crm/communications",
        label: "Communications",
        icon: MessageCircle,
        minRole: "receptionist",
      },
    ],
  },
  {
    label: "Staff",
    items: [
      { to: "/staff", label: "Team", icon: Users, minRole: "general_manager" },
      { to: "/staff/roles", label: "Roles & Permissions", icon: ShieldCheck, minRole: "super_admin" },
      { to: "/staff/schedules", label: "Schedules", icon: CalendarClock, minRole: "general_manager" },
      { to: "/staff/attendance", label: "Attendance", icon: Clock, minRole: "general_manager" },
    ],
  },
  {
    label: "Reports & Settings",
    items: [
      { to: "/reports", label: "Reports", icon: BarChart3, minRole: "accountant" },
      { to: "/audit-logs", label: "Audit Logs", icon: ScrollText, minRole: "general_manager" },
      { to: "/settings/gst", label: "GST Settings", icon: Percent, minRole: "hotel_owner" },
      { to: "/settings", label: "Settings", icon: Settings, minRole: "maintenance" },
    ],
  },
];

const ICON_BY_ROUTE: Record<string, any> = {};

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
  const items = NAV.filter((s) =>
    s.items.some((i) => !i.minRole || rank >= ROLE_RANK[i.minRole]),
  );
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
      <div className="flex items-center gap-2 px-5 py-5 border-b border-sidebar-border bg-sidebar/80 backdrop-blur">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="font-display font-semibold leading-tight tracking-tight">AI Hotel OS</div>
          <div className="text-[10px] uppercase tracking-wider text-sidebar-foreground/50">
            Front desk
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {meLoading &&
          items.map((s) =>
            s.items.map((_, i) => (
              <div key={`${s.label}-${i}`} className="mx-1 my-1.5 h-9 rounded-lg animate-pulse bg-sidebar-accent/60" />
            )),
          )}
        {!meLoading &&
          items.map((section) => (
            <div key={section.label} className="mb-3">
              <h3 className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                {section.label}
              </h3>
              {section.items.map((it) => {
                const active =
                  location === it.to ||
                  (it.to !== "/dashboard" && location.startsWith(it.to));
                const Icon = it.icon;
                return (
                  <Link
                    key={it.to}
                    to={it.to}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 border border-transparent",
                      active
                        ? "bg-sidebar-accent text-sidebar-accent-foreground border-sidebar-accent/40 shadow-sm"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" /> {it.label}
                  </Link>
                );
              })}
            </div>
          ))}
      </nav>
      <div className="border-t border-sidebar-border p-4">
        <div className="mb-3">
          {meLoading ? (
            <div className="space-y-1.5">
              <div className="h-5 w-24 animate-pulse rounded bg-sidebar-accent/60" />
              <div className="h-4 w-16 animate-pulse rounded bg-sidebar-accent/50" />
            </div>
          ) : (
            <>
              <div className="font-medium truncate">
                {me?.profile?.full_name ?? "Signed in"}
              </div>
              <div className="text-[10px] text-sidebar-foreground/50">
                {primaryRole ? roleLabel(primaryRole) : "—"}
              </div>
            </>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={signOut}
        >
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 lg:block border-r border-sidebar-border bg-sidebar/90 backdrop-blur-md">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 border-r border-sidebar-border bg-sidebar/95 backdrop-blur">{sidebar}</div>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="flex items-center justify-between gap-3 border-b border-border bg-background/80 backdrop-blur px-4 py-3 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <span className="font-display font-semibold lg:hidden tracking-tight">AI Hotel OS</span>
          </div>
          <NotificationBell />
        </header>
        <main className="p-4 md:p-6">{children}</main>
      </div>
      <AiChatFloating />
    </div>
  );
}
