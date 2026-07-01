import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listRooms, listRoomTypes, upsertRoom } from "@/lib/hotel.functions";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";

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
  const qc = useQueryClient();
  const { data: rooms } = useQuery({ queryKey: ["rooms"], queryFn: () => load() });
  const { data: types } = useQuery({ queryKey: ["room-types"], queryFn: () => loadTypes() });
  const [open, setOpen] = useState(false);

  const mut = useMutation({
    mutationFn: (d: any) => save({ data: d }),
    onSuccess: () => { toast.success("Room saved"); setOpen(false); qc.invalidateQueries({ queryKey: ["rooms"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Rooms" description="Manage room inventory and status."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Add room</Button></DialogTrigger>
            <RoomForm types={types ?? []} onSubmit={(d) => mut.mutate(d)} loading={mut.isPending} />
          </Dialog>
        }
      />
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Number</TableHead><TableHead>Type</TableHead><TableHead>Floor</TableHead>
              <TableHead>Price</TableHead><TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(rooms ?? []).map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.number}</TableCell>
                <TableCell>{r.room_types?.name ?? "—"}</TableCell>
                <TableCell>{r.floor ?? "—"}</TableCell>
                <TableCell>${r.room_types?.base_price ?? "—"}</TableCell>
                <TableCell><Badge className={STATUS_CLASS[r.status]}>{r.status.replace("_", " ")}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function RoomForm({ types, onSubmit, loading }: { types: any[]; onSubmit: (d: any) => void; loading: boolean }) {
  const [number, setNumber] = useState("");
  const [typeId, setTypeId] = useState<string | undefined>();
  const [floor, setFloor] = useState<string>("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("available");
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Add room</DialogTitle></DialogHeader>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit({ number, room_type_id: typeId ?? null, floor: floor ? Number(floor) : null, status }); }} className="space-y-3">
        <div><Label>Room number</Label><Input value={number} onChange={(e) => setNumber(e.target.value)} required /></div>
        <div><Label>Type</Label>
          <Select value={typeId} onValueChange={setTypeId}>
            <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
            <SelectContent>{types.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Floor</Label><Input type="number" value={floor} onChange={(e) => setFloor(e.target.value)} /></div>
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
