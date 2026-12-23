import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { deleteRoomType, listRooms, listRoomTypes, upsertRoom, upsertRoomType } from "@/lib/hotel.functions";
import {
  listRoomQrDashboardFn,
  generateRoomQrFn,
  regenerateRoomPinFn,
  revokeRoomQrFn,
} from "@/lib/room-qr.functions";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, KeyRound, Layers, Pencil, Plus, Printer, QrCode, RefreshCw, ShieldOff, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/rooms")({
  component: RoomsPage,
});

const STATUSES = ["available", "occupied", "cleaning", "maintenance", "out_of_service"] as const;
const STATUS_CLASS: Record<string, string> = {
  available: "bg-success/15 text-success",
  occupied: "bg-primary/10 text-primary",
  cleaning: "bg-warning/20 text-warning-foreground",
  maintenance: "bg-muted text-muted-foreground",
  out_of_service: "bg-destructive/15 text-destructive",
};

function RoomsPage() {
  const load = useServerFn(listRooms);
  const loadTypes = useServerFn(listRoomTypes);
  const save = useServerFn(upsertRoom);
  const saveType = useServerFn(upsertRoomType);
  const removeType = useServerFn(deleteRoomType);
  const loadQrDash = useServerFn(listRoomQrDashboardFn);
  const genQr = useServerFn(generateRoomQrFn);
  const resetPin = useServerFn(regenerateRoomPinFn);
  const revokeQr = useServerFn(revokeRoomQrFn);

  const qc = useQueryClient();
  const { data: rooms, isError: roomsError } = useQuery({ queryKey: ["rooms"], queryFn: () => load() });
  const { data: types } = useQuery({ queryKey: ["room-types"], queryFn: () => loadTypes() });
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  const { data: qrDash, isLoading: qrLoading, isError: qrError, error: qrErrObj } = useQuery({
    queryKey: ["room-qr-dashboard"],
    queryFn: () => loadQrDash({ data: { origin } }),
  });

  const [open, setOpen] = useState(false);
  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<any | null>(null);
  const [defaultRoomTypeId, setDefaultRoomTypeId] = useState<string | undefined>(undefined);
  const [issuedModal, setIssuedModal] = useState<Array<{ roomNumber: string; pin: string | null; scanUrl: string; qrDataUrl: string }> | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const mut = useMutation({
    mutationFn: (d: any) => save({ data: d }),
    onSuccess: () => {
      toast.success("Room saved");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["rooms"] });
      qc.invalidateQueries({ queryKey: ["room-qr-dashboard"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const typeMut = useMutation({
    mutationFn: (d: any) => saveType({ data: d }),
    onSuccess: (saved: any) => {
      toast.success(editingType ? "Room type updated" : "Room type created");
      setTypeDialogOpen(false);
      setEditingType(null);
      if (saved?.id) setDefaultRoomTypeId(String(saved.id));
      qc.invalidateQueries({ queryKey: ["room-types"] });
      qc.invalidateQueries({ queryKey: ["rooms"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const delTypeMut = useMutation({
    mutationFn: (id: string) => removeType({ data: { id } }),
    onSuccess: () => {
      toast.success("Room type deleted");
      qc.invalidateQueries({ queryKey: ["room-types"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const genMut = useMutation({
    mutationFn: (args: { roomIds: string[]; rotateExisting?: boolean }) =>
      genQr({ data: { roomIds: args.roomIds, rotateExisting: Boolean(args.rotateExisting), issuePin: true, origin } }),
    onSuccess: (res) => {
      toast.success(`Processed ${res.issued.length} room QR code(s)`);
      if (res.issued.some((i: any) => i.pin)) {
        setIssuedModal(res.issued);
      }
      qc.invalidateQueries({ queryKey: ["room-qr-dashboard"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const pinMut = useMutation({
    mutationFn: (qrId: string) => resetPin({ data: { qrId } }),
    onSuccess: (res) => {
      toast.success(`New PIN issued for Room ${res.roomNumber}: ${res.pin}`);
      setIssuedModal([{ roomNumber: res.roomNumber, pin: res.pin, scanUrl: "", qrDataUrl: "" }]);
      qc.invalidateQueries({ queryKey: ["room-qr-dashboard"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const revokeMut = useMutation({
    mutationFn: (qrId: string) => revokeQr({ data: { qrId } }),
    onSuccess: () => {
      toast.success("Room QR revoked and active guest sessions cleared");
      qc.invalidateQueries({ queryKey: ["room-qr-dashboard"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const qrRooms = qrDash?.rooms ?? [];
  const missingQrRoomIds = qrRooms.filter((r: any) => !r.qr).map((r: any) => r.room.id);
  const activeQrRooms = qrRooms.filter((r: any) => Boolean(r.qr));

  return (
    <div>
      <PageHeader
        title="Rooms & Smart QR Codes"
        description="Manage room types, physical room inventory, status, and unique guest concierge QR codes."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setEditingType(null);
                setTypeDialogOpen(true);
              }}
            >
              <Layers className="mr-2 h-4 w-4" /> Add room type
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4" /> Add room</Button>
              </DialogTrigger>
              <RoomForm
                types={types ?? []}
                defaultTypeId={defaultRoomTypeId}
                onAddRoomType={() => {
                  setEditingType(null);
                  setTypeDialogOpen(true);
                }}
                onSubmit={(d) => mut.mutate(d)}
                loading={mut.isPending}
              />
            </Dialog>
          </div>
        }
      />

      <Tabs defaultValue="inventory" className="space-y-4">
        <TabsList>
          <TabsTrigger value="inventory">Room Inventory ({rooms?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="types">
            <Layers className="mr-1.5 h-3.5 w-3.5" /> Room Types ({types?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="qr">
            <QrCode className="mr-1.5 h-3.5 w-3.5" /> Smart Room QR Studio ({activeQrRooms.length}/{qrRooms.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inventory">
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Number</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Floor</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(rooms ?? []).map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.number}</TableCell>
                    <TableCell>{r.room_types?.name ?? "—"}</TableCell>
                    <TableCell>{r.floor ?? "—"}</TableCell>
                    <TableCell>₹{r.room_types?.base_price ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge className={STATUS_CLASS[r.status]}>{r.status.replace("_", " ")}</Badge>
                        <Select
                          value={r.status}
                          disabled={mut.isPending}
                          onValueChange={(nextStatus) =>
                            mut.mutate({
                              id: r.id,
                              number: r.number,
                              room_type_id: r.room_type_id ?? null,
                              floor: r.floor ?? null,
                              status: nextStatus,
                            })
                          }
                        >
                          <SelectTrigger className="h-7 w-[130px] text-xs" aria-label={`Change status for Room ${r.number}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUSES.map((s) => (
                              <SelectItem key={s} value={s} className="text-xs capitalize">
                                {s.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {roomsError && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-destructive py-6">
                      Failed to load room inventory. Please refresh.
                    </TableCell>
                  </TableRow>
                )}
                {!roomsError && (rooms ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                      No rooms configured yet. {(types ?? []).length === 0 ? "Add a room type first, then create your rooms." : "Click Add room to add your first room."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="types">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Room Types & Base Rates</CardTitle>
                <CardDescription className="text-xs">
                  Define room categories (e.g., Standard, Deluxe, Suite), nightly base rates, and guest capacities before adding rooms.
                </CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEditingType(null);
                  setTypeDialogOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add room type
              </Button>
            </CardHeader>
            <CardContent>
              {(types ?? []).length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <p className="font-medium text-sm">No room types configured yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Create your first room type with base rate and occupancy capacity to assign when adding rooms.
                  </p>
                  <Button
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      setEditingType(null);
                      setTypeDialogOpen(true);
                    }}
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Create Room Type
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Base Rate</TableHead>
                        <TableHead>Capacity</TableHead>
                        <TableHead>Rooms</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(types ?? []).map((t: any) => {
                        const usedCount = (rooms ?? []).filter((r: any) => r.room_type_id === t.id).length;
                        return (
                          <TableRow key={t.id}>
                            <TableCell className="font-medium">{t.name}</TableCell>
                            <TableCell>₹{Number(t.base_price || 0).toLocaleString("en-IN")}</TableCell>
                            <TableCell>{t.capacity ?? 2} guests</TableCell>
                            <TableCell>{usedCount}</TableCell>
                            <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                              {t.description || "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Edit ${t.name}`}
                                  onClick={() => {
                                    setEditingType(t);
                                    setTypeDialogOpen(true);
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive"
                                  disabled={delTypeMut.isPending}
                                  aria-label={`Delete ${t.name}`}
                                  onClick={() => delTypeMut.mutate(t.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qr" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Unique Room QR Registry</CardTitle>
                <CardDescription className="text-xs">
                  Each room receives a cryptographic QR URL (`/r/code`) for Wi-Fi reveal, in-room dining, explore nearby, live chat, and digital checkout.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {missingQrRoomIds.length > 0 && (
                  <Button
                    size="sm"
                    disabled={genMut.isPending}
                    onClick={() => genMut.mutate({ roomIds: missingQrRoomIds })}
                  >
                    <QrCode className="mr-1.5 h-3.5 w-3.5" />
                    Generate Missing ({missingQrRoomIds.length})
                  </Button>
                )}
                {activeQrRooms.length > 0 && (
                  <Button size="sm" variant="outline" onClick={() => setPrintOpen(true)}>
                    <Printer className="mr-1.5 h-3.5 w-3.5" /> Print Tent Cards
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {qrLoading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Loading room QR registry…</p>
              ) : qrError ? (
                <p className="py-8 text-center text-sm text-destructive">
                  {qrErrObj instanceof Error ? qrErrObj.message : "Unable to load room QR registry."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Room</TableHead>
                        <TableHead>QR Preview</TableHead>
                        <TableHead>Active Stay</TableHead>
                        <TableHead>Scans / Sessions</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {qrRooms.map((item: any) => (
                        <TableRow key={item.room.id}>
                          <TableCell>
                            <div className="font-semibold">Room {item.room.number}</div>
                            <div className="text-xs text-muted-foreground">{item.room.room_types?.name ?? "Standard"}</div>
                          </TableCell>
                          <TableCell>
                            {item.qr ? (
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.qr.qrDataUrl}
                                  alt={`QR for Room ${item.room.number}`}
                                  className="h-14 w-14 rounded border bg-white p-1"
                                />
                                <div className="space-y-1 text-xs">
                                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 border-emerald-500/20">
                                    Active
                                  </Badge>
                                  <div className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                    <span>/r/{item.qr.public_code.slice(0, 8)}…</span>
                                    <button
                                      type="button"
                                      aria-label="Copy QR URL"
                                      className="hover:text-foreground"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(item.qr.scanUrl);
                                        toast.success(`Copied Room ${item.room.number} QR link`);
                                      }}
                                    >
                                      <Copy className="h-3 w-3" />
                                    </button>
                                    <a
                                      href={item.qr.scanUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label="Open guest portal"
                                      className="hover:text-foreground"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={genMut.isPending}
                                onClick={() => genMut.mutate({ roomIds: [item.room.id] })}
                              >
                                <QrCode className="mr-1.5 h-3.5 w-3.5" /> Generate QR
                              </Button>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.activeStay ? (
                              <div>
                                <div className="font-medium">{item.activeStay.guestName}</div>
                                <div className="text-muted-foreground">
                                  {item.activeStay.checkIn} → {item.activeStay.checkOut}
                                </div>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">No checked-in stay</span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div>{item.qr?.scan_count ?? 0} total scans</div>
                            <div className="text-muted-foreground">{item.activeSessions} verified device(s)</div>
                          </TableCell>
                          <TableCell className="text-right">
                            {item.qr && (
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  disabled={pinMut.isPending}
                                  onClick={() => pinMut.mutate(item.qr.id)}
                                >
                                  <KeyRound className="mr-1 h-3 w-3" /> New PIN
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  disabled={genMut.isPending}
                                  onClick={() => genMut.mutate({ roomIds: [item.room.id], rotateExisting: true })}
                                >
                                  <RefreshCw className="mr-1 h-3 w-3" /> Rotate
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-xs text-destructive"
                                  disabled={revokeMut.isPending}
                                  onClick={() => revokeMut.mutate(item.qr.id)}
                                >
                                  <ShieldOff className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* PIN / Issued QR Confirmation Modal */}
      <Dialog open={Boolean(issuedModal)} onOpenChange={(o) => !o && setIssuedModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Room QR & Access PIN Issued</DialogTitle>
            <DialogDescription>
              Share the 4-digit Room PIN with the guest at check-in (they can also verify using their Last Name or Booking Reference).
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 space-y-3 overflow-y-auto">
            {(issuedModal ?? []).map((row, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <div>
                  <div className="font-semibold">Room {row.roomNumber}</div>
                  {row.pin && (
                    <div className="text-xs text-muted-foreground">
                      Room PIN: <span className="font-mono font-bold text-foreground">{row.pin}</span>
                    </div>
                  )}
                </div>
                {row.qrDataUrl && <img src={row.qrDataUrl} alt="QR" className="h-14 w-14 rounded border bg-white p-1" />}
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setIssuedModal(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Room Type Create / Edit Dialog */}
      <Dialog
        open={typeDialogOpen}
        onOpenChange={(isOpen) => {
          setTypeDialogOpen(isOpen);
          if (!isOpen) setEditingType(null);
        }}
      >
        <RoomTypeForm
          key={editingType?.id ?? "new-type"}
          initial={editingType}
          loading={typeMut.isPending}
          onSubmit={(payload) => typeMut.mutate(payload)}
          onCancel={() => {
            setTypeDialogOpen(false);
            setEditingType(null);
          }}
        />
      </Dialog>

      {/* Printable Tent Cards Modal */}
      <Dialog open={printOpen} onOpenChange={setPrintOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Printable Room QR Tent Cards</DialogTitle>
            <DialogDescription>
              Use your browser's Print dialog (`Ctrl+P`) to save as PDF or print desk cards for each room.
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[65vh] grid-cols-1 gap-4 overflow-y-auto sm:grid-cols-2 md:grid-cols-3 print:grid-cols-2">
            {activeQrRooms.map((item: any) => (
              <div key={item.room.id} className="flex flex-col items-center rounded-xl border bg-white p-5 text-center text-slate-900">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  {qrDash?.property?.name ?? "Hotel Concierge"}
                </p>
                <h3 className="mt-1 text-lg font-bold">Room {item.room.number}</h3>
                <img src={item.qr.qrDataUrl} alt={`Room ${item.room.number} QR`} className="my-3 h-36 w-36" />
                <p className="text-xs font-medium text-slate-700">Scan for Wi-Fi · Dining · Explore · Concierge</p>
                <p className="mt-1 text-[10px] text-slate-400 break-all">{item.qr.scanUrl}</p>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPrintOpen(false)}>Close</Button>
            <Button onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Print Cards
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RoomForm({
  types,
  defaultTypeId,
  onAddRoomType,
  onSubmit,
  loading,
}: {
  types: any[];
  defaultTypeId?: string;
  onAddRoomType: () => void;
  onSubmit: (d: any) => void;
  loading: boolean;
}) {
  const [number, setNumber] = useState("");
  const [typeId, setTypeId] = useState<string | undefined>(defaultTypeId);
  const [floor, setFloor] = useState<string>("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("available");
  const selectedTypeId = typeId ?? (defaultTypeId && types.some((t) => t.id === defaultTypeId) ? defaultTypeId : undefined);
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Add room</DialogTitle></DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ number, room_type_id: selectedTypeId ?? null, floor: floor ? Number(floor) : null, status });
          setNumber("");
          setFloor("");
          setTypeId(undefined);
          setStatus("available");
        }}
        className="space-y-3"
      >
        <div><Label>Room number</Label><Input value={number} onChange={(e) => setNumber(e.target.value)} required placeholder="e.g. 101" /></div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <Label>Type</Label>
            <button
              type="button"
              onClick={onAddRoomType}
              className="text-xs font-medium text-primary hover:underline"
            >
              + New room type
            </button>
          </div>
          {types.length === 0 ? (
            <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground flex items-center justify-between gap-2">
              <span>No room types yet.</span>
              <Button type="button" size="sm" variant="outline" onClick={onAddRoomType}>
                <Plus className="mr-1 h-3 w-3" /> Add Room Type
              </Button>
            </div>
          ) : (
            <Select value={selectedTypeId} onValueChange={setTypeId}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name} (₹{Number(t.base_price || 0).toLocaleString("en-IN")})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div><Label>Floor</Label><Input type="number" value={floor} onChange={(e) => setFloor(e.target.value)} placeholder="e.g. 1" /></div>
        <div><Label>Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as any)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function RoomTypeForm({
  initial,
  onSubmit,
  onCancel,
  loading,
}: {
  initial: any | null;
  onSubmit: (d: any) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [basePrice, setBasePrice] = useState(initial?.base_price != null ? String(initial.base_price) : "2500");
  const [capacity, setCapacity] = useState(initial?.capacity != null ? String(initial.capacity) : "2");
  const [description, setDescription] = useState(initial?.description ?? "");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{initial ? "Edit room type" : "Add room type"}</DialogTitle>
        <DialogDescription>Configure nightly base tariff and guest occupancy for this room category.</DialogDescription>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({
            ...(initial?.id ? { id: initial.id } : {}),
            name: name.trim(),
            base_price: Number(basePrice || 0),
            capacity: Number(capacity || 2),
            description: description.trim() || null,
          });
        }}
        className="space-y-3"
      >
        <div>
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Deluxe King" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Base Rate (₹ / night)</Label>
            <Input type="number" min="0" step="0.01" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} required />
          </div>
          <div>
            <Label>Max Guests</Label>
            <Input type="number" min="1" max="20" value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
          </div>
        </div>
        <div>
          <Label>Description (optional)</Label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="King bed, balcony, breakfast included" />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={loading || !name.trim()}>{loading ? "Saving…" : "Save room type"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
