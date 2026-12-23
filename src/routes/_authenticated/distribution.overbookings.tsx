import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listOtaConflicts, resolveOtaConflict } from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldAlert, ArrowLeft, CheckCircle2, BedDouble, RefreshCcw, Home, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/distribution/overbookings")({
  head: () => ({
    meta: [
      { title: "Overbooking Resolution Desk — AI Hotel OS" },
      { name: "description", content: "Dedicated operational desk for managing and resolving OTA overbooking conflicts." },
    ],
  }),
  component: OverbookingsDeskPage,
});

function OverbookingsDeskPage() {
  const load = useServerFn(listOtaConflicts);
  const resolve = useServerFn(resolveOtaConflict);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"open" | "all" | "resolved">("open");
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  const q = useQuery({
    queryKey: ["ota-conflicts", filter],
    queryFn: () => load({ data: { status: filter } }),
    refetchInterval: 15_000,
  });

  const mut = useMutation({
    mutationFn: (d: any) => resolve({ data: d }),
    onSuccess: () => {
      toast.success("Incident updated and audit trail recorded");
      qc.invalidateQueries({ queryKey: ["ota-conflicts"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const rows = (q.data ?? []) as any[];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/ota">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to OTA Hub
          </Button>
        </Link>
      </div>

      <PageHeader
        title="Overbooking Resolution Desk"
        description="Investigate inventory collisions, provider auto-replenishment leaks, and execute authorized recovery workflows."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(["open", "resolved", "all"] as const).map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f} Cases
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          <span>Zero external overbookings cannot be guaranteed when OTAs buffer orders asynchronously; this desk ensures immediate operational recovery.</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 text-base font-semibold">No {filter === "all" ? "" : filter} overbooking cases</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Canonical inventory locks and safety buffers are currently holding at 100% integrity.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Channel & Booking</TableHead>
                <TableHead>Stay Dates</TableHead>
                <TableHead>Room Category</TableHead>
                <TableHead>Deficit / Status</TableHead>
                <TableHead>Resolution Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r: any) => {
                const isOpen = r.status === "open" || r.status === "auto_cancelled";
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-semibold">{r.ota_connections?.label ?? "External OTA"}</div>
                      <div className="font-mono text-xs text-muted-foreground">
                        Ext Ref: {r.external_booking_id || "N/A"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>{String(r.check_in || "").slice(0, 10)} to {String(r.check_out || "").slice(0, 10)}</div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>{r.room_types?.name ?? "Any Deluxe/Standard"}</div>
                      {r.rooms?.number && <div className="text-xs text-muted-foreground">Assigned: #{r.rooms.number}</div>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={isOpen ? "destructive" : "secondary"}>
                        {r.status.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {isOpen ? (
                        <div className="flex flex-col gap-2">
                          <Input
                            placeholder="Resolution notes / guest contact log..."
                            value={resolutionNotes[r.id] ?? ""}
                            onChange={(e) =>
                              setResolutionNotes({ ...resolutionNotes, [r.id]: e.target.value })
                            }
                            className="h-8 text-xs"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              size="sm"
                              variant="default"
                              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
                              onClick={() =>
                                mut.mutate({
                                  id: r.id,
                                  status: "resolved",
                                  resolution: resolutionNotes[r.id] || "Complimentary upgrade applied to higher room category.",
                                })
                              }
                            >
                              <Sparkles className="mr-1 h-3 w-3" /> Complimentary Upgrade
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() =>
                                mut.mutate({
                                  id: r.id,
                                  status: "relocated",
                                  resolution: resolutionNotes[r.id] || "Relocated guest to sister boutique partner property.",
                                })
                              }
                            >
                              <Home className="mr-1 h-3 w-3" /> Relocate Guest
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-xs text-muted-foreground"
                              onClick={() =>
                                mut.mutate({
                                  id: r.id,
                                  status: "ignored",
                                  resolution: resolutionNotes[r.id] || "Investigated: Cancelled on partner side.",
                                })
                              }
                            >
                              Dismiss
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">
                          <div>Resolved: {r.resolution || "Completed"}</div>
                          <div className="text-[11px] text-muted-foreground/80">{r.resolved_at?.slice(0, 16)}</div>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
