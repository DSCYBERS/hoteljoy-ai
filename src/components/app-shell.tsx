import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { authClient } from "@/lib/better-auth-client";
import { useUnifiedSession, type UnifiedUser } from "@/lib/unified-auth";
import { getMe } from "@/lib/auth.functions";
import {
  ChevronRight,
  Search,
  type LucideIcon,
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
  Wrench,
  Package,
  Activity,
  Globe,
  Building2,
  UtensilsCrossed,
  QrCode,
  ConciergeBell,
} from "lucide-react";
import { NotificationBell } from "./notification-bell";
import { AiChatFloating } from "./ai-chat-floating";
import { HospitalityBrand } from "./hospitality-brand";
import { EdgeSecurityBadge } from "./turnstile-widget";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ROLE_RANK, roleLabel, maxRoleRank, type Role } from "@/lib/roles";
import type { AccessProfile } from "@/components/onboarding/first-login-onboarding";

type NavItem = { to: string; label: string; icon: LucideIcon; minRole?: Role; module?: string };

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, minRole: "maintenance" },
  { to: "/ai-manager", label: "AI Manager", icon: Sparkles, minRole: "receptionist" },
  { to: "/ai/studio", label: "AI Workflow Nodes", icon: Activity, minRole: "general_manager" },
  { to: "/dashboard/ai-agents", label: "AI Agent Approvals", icon: ShieldCheck, minRole: "general_manager" },
  { to: "/reservations", label: "Reservations", icon: CalendarDays, minRole: "receptionist" },
  { to: "/rooms", label: "Rooms & QR", icon: QrCode, minRole: "housekeeping" },
  { to: "/fnb/menu", label: "In-Room Dining & KDS", icon: UtensilsCrossed, minRole: "restaurant_staff" },
  { to: "/concierge/inbox", label: "Concierge Inbox", icon: ConciergeBell, minRole: "receptionist" },
  { to: "/guests", label: "Guests", icon: UserRound, minRole: "receptionist" },
  { to: "/billing/invoices", label: "Invoices", icon: Receipt, minRole: "receptionist" },
  { to: "/corporate/companies", label: "Corporate", icon: Briefcase, minRole: "receptionist" },
  {
    to: "/operations/command",
    label: "Operations Command",
    icon: Activity,
    minRole: "receptionist",
  },
  {
    to: "/revenue/command",
    label: "Revenue Command",
    icon: TrendingUp,
    minRole: "general_manager",
    module: "revenue",
  },
  { to: "/market", label: "Market Intel", icon: Radar, minRole: "receptionist" },
  {
    to: "/crm/segments",
    label: "Segments",
    icon: Users,
    minRole: "receptionist",
    module: "guestExperience",
  },
  {
    to: "/crm/campaigns",
    label: "Campaigns",
    icon: Mail,
    minRole: "receptionist",
    module: "guestExperience",
  },
  {
    to: "/crm/loyalty",
    label: "Loyalty",
    icon: Award,
    minRole: "receptionist",
    module: "guestExperience",
  },
  {
    to: "/crm/communications",
    label: "Communications",
    icon: MessageCircle,
    minRole: "receptionist",
    module: "guestExperience",
  },
  { to: "/housekeeping", label: "Housekeeping", icon: BedDouble, minRole: "housekeeping" },
  { to: "/maintenance", label: "Maintenance", icon: Wrench, minRole: "maintenance" },
  { to: "/assets", label: "Assets", icon: Package, minRole: "maintenance" },
  {
    to: "/ota",
    label: "OTA Channels",
    icon: Plug,
    minRole: "general_manager",
    module: "distribution",
  },
  {
    to: "/corporate/kpis",
    label: "Corporate KPIs",
    icon: LineChart,
    minRole: "accountant",
    module: "analytics",
  },
  { to: "/reports", label: "Reports", icon: BarChart3, minRole: "accountant", module: "analytics" },
  { to: "/staff", label: "Staff", icon: Users, minRole: "general_manager", module: "staff" },
  { to: "/staff/roles", label: "Roles & Permissions", icon: ShieldCheck, minRole: "super_admin" },
  { to: "/audit-logs", label: "Audit logs", icon: ScrollText, minRole: "general_manager" },
  { to: "/setup", label: "Hotel Setup Center", icon: Sparkles, minRole: "hotel_owner" },
  { to: "/saas/white-label", label: "White Label & Brand", icon: Globe, minRole: "hotel_owner" },
  { to: "/saas/tenants", label: "SaaS Tenant Fleet", icon: Building2, minRole: "super_admin" },
  { to: "/settings/gst", label: "GST Settings", icon: Percent, minRole: "hotel_owner" },
  { to: "/settings/concierge", label: "Room QR & Wi-Fi", icon: Sparkles, minRole: "general_manager" },
  { to: "/settings", label: "Settings", icon: Settings, minRole: "maintenance" },
];

export function useMe() {
  const fetchMe = useServerFn(getMe);
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await fetchMe();
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
    retry: false,
  });
}

export function AppShell({
  children,
  accessProfile,
  unifiedUser,
}: {
  children: ReactNode;
  accessProfile?: AccessProfile;
  unifiedUser?: UnifiedUser;
}) {
  const { data: me, isLoading: meLoading } = useMe();
  const { data: session } = authClient.useSession();
  const { session: unifiedSession, isDemo, logout: unifiedLogout } = useUnifiedSession();
  const effectiveUser = unifiedUser || unifiedSession?.user;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useRouterState({ select: (s) => s.location.pathname });

  const roleMapping: Record<string, Role[]> = {
    super_admin: ["super_admin", "hotel_owner", "general_manager", "receptionist", "accountant", "housekeeping", "restaurant_staff", "maintenance"],
    hotel_owner: ["hotel_owner", "general_manager", "receptionist", "accountant", "housekeeping", "restaurant_staff", "maintenance"],
    general_manager: ["general_manager", "receptionist", "accountant", "housekeeping", "restaurant_staff", "maintenance"],
    receptionist: ["receptionist"],
    accountant: ["accountant"],
    housekeeping: ["housekeeping"],
    restaurant_staff: ["restaurant_staff"],
    maintenance: ["maintenance"],
  };

  const sessionUserRole = (session?.user as { role?: string } | undefined)?.role;
  const userRoleKey = effectiveUser?.role || sessionUserRole || "maintenance";
  const mappedRoles = roleMapping[userRoleKey] || ["maintenance"];
  const combinedRoles = Array.from(new Set([...(me?.roles ?? []), ...mappedRoles])) as Role[];
  const rank = maxRoleRank(combinedRoles);
  const items = NAV.filter(
    (i) =>
      (!i.minRole || rank >= ROLE_RANK[i.minRole]) &&
      (!i.module || !accessProfile || accessProfile.enabledModules.includes(i.module)),
  );
  const currentItem = items
    .filter((item) => location === item.to || location.startsWith(item.to + "/"))
    .sort((a, b) => b.to.length - a.to.length)[0];
  const visibleItems = items.filter((item) =>
    item.label.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const primaryRole = combinedRoles
    .slice()
    .sort((a, b) => (ROLE_RANK[b as Role] ?? 0) - (ROLE_RANK[a as Role] ?? 0))[0];

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await unifiedLogout();
    navigate({ to: "/auth", replace: true });
  }

  const sidebar = (
    <div className="hotel-workspace-sidebar flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="hotel-sidebar-brand">
        <HospitalityBrand />
      </div>
      <div className="hotel-nav-search">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          aria-label="Filter workspace navigation"
          placeholder="Find a workspace"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Hotel workspaces">
        {meLoading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="mx-1 my-2 h-5 animate-pulse rounded bg-sidebar-accent/70" />
          ))}
        {visibleItems.map((it) => {
          const active = currentItem?.to === it.to;
          const Icon = it.icon;
          return (
            <Link
              key={it.to}
              to={it.to}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                setOpen(false);
                setSearch("");
              }}
              className={cn(
                "hotel-nav-link flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4" /> {it.label}
            </Link>
          );
        })}
        {!meLoading && search.trim() && visibleItems.length === 0 && (
          <p role="status" className="px-3 py-2 text-sm text-sidebar-foreground/70">
            No matching workspaces.
          </p>
        )}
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
              <div className="font-medium truncate">
                {effectiveUser?.name ||
                  session?.user?.name ||
                  effectiveUser?.email ||
                  session?.user?.email ||
                  me?.profile?.full_name ||
                  "Signed in"}
              </div>
              <div className="text-xs text-sidebar-foreground/60">
                {primaryRole ? roleLabel(primaryRole) : "Hotel Administrator"}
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
    <div className="hotel-workspace hospitality-surface min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>
      <div className="lg:pl-64">
        <header className="hotel-workspace-toolbar sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open workspace navigation"
                  className="lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                aria-describedby={undefined}
                className="hotel-nav-sheet w-72 p-0"
              >
                <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
                {sidebar}
              </SheetContent>
            </Sheet>
            <span className="text-xs font-medium text-muted-foreground">Workspace</span>
            {currentItem && (
              <>
                <ChevronRight className="h-3 w-3 text-muted-foreground" />
                <span className="text-sm font-medium">{currentItem.label}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <EdgeSecurityBadge />
            <NotificationBell />
            <span className="hidden rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground md:inline-flex">{effectiveUser?.email || session?.user?.email}</span>
          </div>
        </header>
        {isDemo && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200 md:px-8 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>View-Only Demo Mode:</strong> You can explore every workspace and feature, but actions, saves, and edits are disabled.
            </span>
            <Button size="sm" variant="outline" className="h-7 text-xs border-amber-600/40" onClick={signOut}>
              Sign in for full access
            </Button>
          </div>
        )}
        <main
          className="p-4 md:p-8"
          onSubmitCapture={(e) => {
            if (!isDemo) return;
            e.preventDefault();
            e.stopPropagation();
            toast.info("Demo mode is read-only. Sign in with a role account to save changes.");
          }}
          onClickCapture={(e) => {
            if (!isDemo) return;
            const btn = (e.target as HTMLElement | null)?.closest("button");
            if (!btn) return;
            if (btn.getAttribute("role") === "tab" || btn.closest("[role='tablist']")) return;
            const txt = (btn.textContent || "").trim().toLowerCase();
            const isAction =
              btn.type === "submit" ||
              /\b(save|create|delete|remove|check in|check out|cancel|update|submit|approve|reject|provision|sync|send|launch|add |new )\b/i.test(txt);
            if (isAction) {
              e.preventDefault();
              e.stopPropagation();
              toast.info("Demo mode is read-only. Sign in with a role account to perform actions.");
            }
          }}
        >
          {children}
        </main>
      </div>
      <AiChatFloating />
    </div>
  );
}
