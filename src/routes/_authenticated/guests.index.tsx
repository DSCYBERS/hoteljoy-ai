import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listGuestsRich, setGuestFlags, LOYALTY_TIERS } from "@/lib/guests.functions";
import { PageHeader } from "@/components/page-header";
import { GuestFormDialog, type GuestRecord } from "@/components/guests/guest-form-dialog";
import { GuestFlags, LoyaltyBadge, TIER_LABEL } from "@/components/guests/guest-badges";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext } from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Ban, Crown, MoreHorizontal, Pencil, Plus, Search, UserRound } from "lucide-react";

export const Route = createFileRoute("/_authenticated/guests/")({
  component: GuestsPage,
  head: () => ({
    meta: [
      { title: "Guest CRM · AI Hotel OS" },
      { name: "description", content: "Guest directory with stay history, loyalty tiers, VIP and blacklist controls." },
      { property: "og:title", content: "Guest CRM · AI Hotel OS" },
      { property: "og:description", content: "Search guests, manage loyalty, VIP status and corporate links." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Segment = "all" | "vip" | "blacklisted" | "corporate" | "loyalty";

function GuestsPage() {
  const load = useServerFn(listGuestsRich);
  const flags = useServerFn(setGuestFlags);
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [tier, setTier] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GuestRecord | null>(null);
  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);


  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["guests", search, segment, tier, limit, page],
    queryFn: () => load({ data: { search, segment, tier: tier as never, limit, offset: (page - 1) * limit } }),
  });

  const flagMut = useMutation({
    mutationFn: (d: Record<string, unknown>) => flags({ data: d as never }),
    onSuccess: () => {
      toast.success("Guest updated");
      qc.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data?.rows ?? []) as unknown as (GuestRecord & { companies?: { name: string } | null })[];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));



  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(g: GuestRecord) {
    setEditing(g);
    setFormOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Guest CRM"
        description="Directory, stay history, loyalty, VIP and blacklist."
        actions={
          <Button onClick={openCreate} className="w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add guest
          </Button>
        }
      />

      <div className="mb-4 space-y-3">
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative min-w-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search name, email, phone or ID…"
              className="pl-9"
              aria-label="Search guests"
            />
          </div>
          <Select value={tier} onValueChange={(v) => { setTier(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tiers</SelectItem>
              {LOYALTY_TIERS.map((t) => (
                <SelectItem key={t} value={t}>{TIER_LABEL[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Tabs value={segment} onValueChange={(v) => { setSegment(v as Segment); setPage(1); }}>
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="vip">VIP</TabsTrigger>
            <TabsTrigger value="loyalty">Loyalty</TabsTrigger>
            <TabsTrigger value="corporate">Corporate</TabsTrigger>
            <TabsTrigger value="blacklisted">Blacklisted</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Pagination controls */}
      {!isLoading && !isError && totalCount > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground">
            {totalCount} guests · Page {page} of {totalPages}
          </div>
          <div className="flex items-center gap-3">
            <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1); }}>
              <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent>{[10, 20, 50, 100].map((s) => (<SelectItem key={s} value={String(s)}>{s} / page</SelectItem>))}</SelectContent>
            </Select>
            <Pagination className="mx-0 w-auto">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#prev"
                    aria-disabled={page <= 1}
                    className={page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) setPage((p) => p - 1);
                    }}
                  />
                </PaginationItem>
                <PaginationItem>
                  <PaginationNext
                    href="#next"
                    aria-disabled={page >= totalPages}
                    className={page >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    onClick={(e) => {
                      e.preventDefault();
                      if (page < totalPages) setPage((p) => p + 1);
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      )}
      {isError && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Could not load guests</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{(error as Error)?.message ?? "Unexpected error."}</p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>Try again</Button>
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : rows.length === 0 && !isError ? (
        <div className="rounded-xl border bg-card p-10 text-center">
          <UserRound className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-medium">{search || segment !== "all" || tier !== "all" ? "No guests match your filters" : "No guests yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {search || segment !== "all" || tier !== "all"
              ? "Try a different search or clear the filters."
              : "Add your first guest to start building the CRM."}
          </p>
          <Button className="mt-4" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" /> Add guest
          </Button>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="space-y-2 md:hidden" aria-busy={isFetching}>
            {rows.map((g) => (
              <li key={g.id} className="rounded-xl border bg-card p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <Link to="/guests/$id" params={{ id: g.id }} className="block truncate font-medium hover:underline">
                      {g.full_name}
                    </Link>
                    <p className="truncate text-sm text-muted-foreground">{g.email ?? g.phone ?? "No contact details"}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <GuestFlags vip={g.is_vip} blacklisted={g.is_blacklisted} corporate={!!g.company_id} />
                      <LoyaltyBadge tier={g.loyalty_tier} />
                    </div>
                  </div>
                  <RowMenu g={g} onEdit={openEdit} onFlag={(d) => flagMut.mutate(d)} />
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Nationality</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Loyalty</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="font-medium">
                      <Link to="/guests/$id" params={{ id: g.id }} className="hover:underline">
                        {g.full_name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <div className="truncate">{g.email ?? "—"}</div>
                      <div className="text-xs">{g.phone ?? ""}</div>
                    </TableCell>
                    <TableCell>{g.nationality ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{g.companies?.name ?? "—"}</TableCell>
                    <TableCell><LoyaltyBadge tier={g.loyalty_tier} /></TableCell>
                    <TableCell>
                      <GuestFlags vip={g.is_vip} blacklisted={g.is_blacklisted} />
                    </TableCell>
                    <TableCell>
                      <RowMenu g={g} onEdit={openEdit} onFlag={(d) => flagMut.mutate(d)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <GuestFormDialog open={formOpen} onOpenChange={setFormOpen} guest={editing} />
    </div>
  );
}

function RowMenu({
  g,
  onEdit,
  onFlag,
}: {
  g: GuestRecord;
  onEdit: (g: GuestRecord) => void;
  onFlag: (d: Record<string, unknown>) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions for ${g.full_name}`}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/guests/$id" params={{ id: g.id }}>View profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(g)}>
          <Pencil className="mr-2 h-4 w-4" /> Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => onFlag({ id: g.id, is_vip: !g.is_vip })}>
          <Crown className="mr-2 h-4 w-4" /> {g.is_vip ? "Remove VIP" : "Mark as VIP"}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          onClick={() => onFlag({ id: g.id, is_blacklisted: !g.is_blacklisted })}
        >
          <Ban className="mr-2 h-4 w-4" /> {g.is_blacklisted ? "Remove blacklist" : "Blacklist guest"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
