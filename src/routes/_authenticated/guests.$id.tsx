import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getGuest, setGuestFlags, deleteGuest, getGuestDocumentUrl, LOYALTY_TIERS } from "@/lib/guests.functions";
import { GuestFormDialog, type GuestRecord } from "@/components/guests/guest-form-dialog";
import { GuestFlags, TIER_LABEL } from "@/components/guests/guest-badges";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, Ban, Crown, Eye, FileText, Pencil, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/guests/$id")({
  component: GuestProfilePage,
  head: () => ({
    meta: [
      { title: "Guest profile · AI Hotel OS" },
      { name: "description", content: "Guest profile with stay history, invoices, preferences and loyalty status." },
      { property: "og:title", content: "Guest profile · AI Hotel OS" },
      { property: "og:description", content: "Full guest record: stays, billing, complaints and preferences." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const inr = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

function GuestProfilePage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const load = useServerFn(getGuest);
  const flags = useServerFn(setGuestFlags);
  const remove = useServerFn(deleteGuest);
  const signDoc = useServerFn(getGuestDocumentUrl);
  const [editOpen, setEditOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["guest", id],
    queryFn: () => load({ data: { id } }),
  });

  const flagMut = useMutation({
    mutationFn: (d: Record<string, unknown>) => flags({ data: { id, ...d } as never }),
    onSuccess: () => {
      toast.success("Guest updated");
      qc.invalidateQueries({ queryKey: ["guest", id] });
      qc.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: () => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Guest deleted");
      qc.invalidateQueries({ queryKey: ["guests"] });
      void navigate({ to: "/guests" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Could not load this guest</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>{(error as Error)?.message ?? "Unexpected error."}</p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>Try again</Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border bg-card p-10 text-center">
        <p className="font-medium">Guest not found</p>
        <p className="mt-1 text-sm text-muted-foreground">This guest may have been deleted.</p>
        <Button className="mt-4" asChild><Link to="/guests">Back to guests</Link></Button>
      </div>
    );
  }

  const g = data.guest as unknown as GuestRecord & {
    companies?: { id: string; name: string } | null;
    company_contacts?: { full_name: string; employee_id: string | null; department: string | null } | null;
    created_at?: string;
  };
  const prefs = (g.preferences ?? {}) as Record<string, unknown>;
  const prefRows = [
    ["Bed", prefs["bed_type"]],
    ["Floor", prefs["floor_preference"]],
    ["Dietary", prefs["dietary"]],
    ["Allergies", prefs["allergies"]],
    ["Smoking", prefs["smoking"] ? "Yes" : ""],
  ].filter(([, v]) => v) as [string, string][];

  async function viewDoc() {
    if (!g.id_document_url) return;
    try {
      const { url } = await signDoc({ data: { path: g.id_document_url } });
      window.open(url, "_blank", "noopener");
    } catch (e) {
      toast.error((e as Error).message || "Could not open document");
    }
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/guests"><ArrowLeft className="mr-2 h-4 w-4" /> All guests</Link>
      </Button>

      <header className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0">
          <h1 className="font-display truncate text-2xl font-semibold tracking-tight md:text-3xl">{g.full_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <GuestFlags vip={g.is_vip} blacklisted={g.is_blacklisted} corporate={!!g.company_id} />
            <Badge variant="secondary">{TIER_LABEL[g.loyalty_tier] ?? g.loyalty_tier}</Badge>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {[g.email, g.phone, g.nationality].filter(Boolean).join(" · ") || "No contact details on file"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={g.loyalty_tier} onValueChange={(v) => flagMut.mutate({ loyalty_tier: v })}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              {LOYALTY_TIERS.map((t) => <SelectItem key={t} value={t}>{TIER_LABEL[t]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => flagMut.mutate({ is_vip: !g.is_vip })}>
            <Crown className="mr-2 h-4 w-4" /> {g.is_vip ? "Remove VIP" : "VIP"}
          </Button>
          <Button
            variant={g.is_blacklisted ? "outline" : "destructive"}
            onClick={() => flagMut.mutate({ is_blacklisted: !g.is_blacklisted })}
          >
            <Ban className="mr-2 h-4 w-4" /> {g.is_blacklisted ? "Unblacklist" : "Blacklist"}
          </Button>
          <Button onClick={() => setEditOpen(true)}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Delete guest"><Trash2 className="h-4 w-4" /></Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this guest?</AlertDialogTitle>
                <AlertDialogDescription>
                  This cannot be undone. Guests with bookings or invoices are protected — blacklist them instead.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => delMut.mutate()}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>

      {g.is_blacklisted && (
        <Alert variant="destructive">
          <Ban className="h-4 w-4" />
          <AlertTitle>Blacklisted guest</AlertTitle>
          <AlertDescription>New bookings are blocked for this guest until the flag is removed.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Lifetime value" value={inr(data.stats.lifetimeValue)} />
        <Stat label="Completed stays" value={String(data.stats.stays)} />
        <Stat label="Upcoming bookings" value={String(data.stats.upcoming)} />
        <Stat label="Last stay" value={data.stats.lastStay ?? "—"} />
      </div>

      <Tabs defaultValue="stays">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="stays">Stays ({data.reservations.length})</TabsTrigger>
          <TabsTrigger value="invoices">Invoices ({data.invoices.length})</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="complaints">Complaints ({data.complaints.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="stays" className="mt-4">
          {data.reservations.length === 0 ? (
            <Empty text="No bookings yet for this guest." />
          ) : (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Check-in</TableHead><TableHead>Check-out</TableHead>
                    <TableHead>Room</TableHead><TableHead>Type</TableHead>
                    <TableHead>Status</TableHead><TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.reservations.map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.check_in}</TableCell>
                      <TableCell>{r.check_out}</TableCell>
                      <TableCell>{r.rooms?.number ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{r.companies?.name ?? r.booking_type}</TableCell>
                      <TableCell><Badge variant="outline">{String(r.status).replace("_", " ")}</Badge></TableCell>
                      <TableCell className="text-right">{inr(r.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="invoices" className="mt-4">
          {data.invoices.length === 0 ? (
            <Empty text="No invoices raised for this guest." />
          ) : (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead><TableHead>Issued</TableHead>
                    <TableHead>Billed to</TableHead><TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.invoices.map((i: any) => (
                    <TableRow key={i.id}>
                      <TableCell className="font-medium">
                        <Link to="/billing/invoices/$id" params={{ id: i.id }} className="hover:underline">
                          {i.invoice_number}
                        </Link>
                      </TableCell>
                      <TableCell>{String(i.issued_at).slice(0, 10)}</TableCell>
                      <TableCell className="text-muted-foreground">{i.bill_to_name ?? i.bill_to_type}</TableCell>
                      <TableCell><Badge variant="outline">{i.status}</Badge></TableCell>
                      <TableCell className="text-right">{inr(i.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="profile" className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Identity & corporate</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="ID number" value={g.id_document ?? "—"} />
              <Row
                label="ID document"
                value={
                  g.id_document_url ? (
                    <Button variant="outline" size="sm" onClick={viewDoc}>
                      <Eye className="mr-2 h-4 w-4" /> View scan
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <FileText className="h-4 w-4" /> Not uploaded
                    </span>
                  )
                }
              />
              <Separator />
              <Row label="Company" value={g.companies?.name ?? "—"} />
              <Row
                label="Employee record"
                value={
                  g.company_contacts
                    ? `${g.company_contacts.full_name}${g.company_contacts.employee_id ? ` · ${g.company_contacts.employee_id}` : ""}`
                    : "Not linked"
                }
              />
              <Row label="Guest since" value={g.created_at ? String(g.created_at).slice(0, 10) : "—"} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">Preferences & notes</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {prefRows.length === 0 ? (
                <p className="text-muted-foreground">No preferences recorded yet.</p>
              ) : (
                prefRows.map(([k, v]) => <Row key={k} label={k} value={v} />)
              )}
              <Separator />
              <div>
                <p className="mb-1 text-muted-foreground">Internal notes</p>
                <p className="whitespace-pre-wrap">{g.notes ?? "—"}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="complaints" className="mt-4">
          {data.complaints.length === 0 ? (
            <Empty text="No complaints logged for this guest." />
          ) : (
            <ul className="space-y-2">
              {data.complaints.map((c: any) => (
                <li key={c.id} className="rounded-xl border bg-card p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <p className="min-w-0 truncate font-medium">{c.subject}</p>
                    <Badge variant={c.severity === "high" || c.severity === "critical" ? "destructive" : "outline"}>
                      {c.severity}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {String(c.created_at).slice(0, 10)} · {c.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <GuestFormDialog open={editOpen} onOpenChange={setEditOpen} guest={g} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words">{value}</span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">{text}</div>;
}
