import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listReservations, upsertReservation, listGuests, listRooms } from "@/lib/hotel.functions";
import { listCompanies } from "@/lib/corporate.functions";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { DeskBookingDialog } from "@/components/booking/desk-booking-dialog";


export const Route = createFileRoute("/_authenticated/reservations")({
  component: ReservationsPage,
});

const STATUSES = ["pending", "confirmed", "checked_in", "checked_out", "cancelled", "no_show"] as const;
const S_CLASS: Record<string, string> = {
  pending: "bg-warning/20 text-warning-foreground",
  confirmed: "bg-primary/10 text-primary",
  checked_in: "bg-success/15 text-success",
  checked_out: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/15 text-destructive",
  no_show: "bg-destructive/10 text-destructive",
};

function ReservationsPage() {
  const load = useServerFn(listReservations);
  const guests = useServerFn(listGuests);
  const rooms = useServerFn(listRooms);
  const companies = useServerFn(listCompanies);
  const save = useServerFn(upsertReservation);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["reservations"], queryFn: () => load() });
  const { data: guestList } = useQuery({ queryKey: ["guests"], queryFn: () => guests() });
  const { data: roomList } = useQuery({ queryKey: ["rooms"], queryFn: () => rooms() });
  const { data: companyList } = useQuery({ queryKey: ["companies"], queryFn: () => companies({ data: { active: true } }) });
  const [open, setOpen] = useState(false);


  const mut = useMutation({
    mutationFn: (d: any) => save({ data: d }),
    onSuccess: () => { toast.success("Reservation saved"); setOpen(false); qc.invalidateQueries({ queryKey: ["reservations"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title="Reservations" description="Bookings across your rooms."
        actions={
          <div className="flex flex-wrap gap-2">
          <DeskBookingDialog />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> New booking</Button></DialogTrigger>
            <ResForm guests={guestList ?? []} rooms={roomList ?? []} companies={companyList ?? []} onSubmit={(d) => mut.mutate(d)} loading={mut.isPending} />

          </Dialog>
          </div>
        }
      />
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Guest</TableHead><TableHead>Room</TableHead>
            <TableHead>Check-in</TableHead><TableHead>Check-out</TableHead>
            <TableHead>Total</TableHead><TableHead>Source</TableHead><TableHead>Status</TableHead>
            <TableHead className="text-right">Quick action</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {(data ?? []).map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.guests?.full_name ?? "—"}</TableCell>
                <TableCell>{r.rooms?.number ?? "—"}</TableCell>
                <TableCell>{r.check_in}</TableCell>
                <TableCell>{r.check_out}</TableCell>
                <TableCell>₹{Number(r.total).toLocaleString("en-IN")}</TableCell>
                <TableCell className="capitalize text-xs text-muted-foreground">{String(r.source ?? "front_desk").replace(/_/g, " ")}{r.booking_reference ? ` · ${r.booking_reference}` : ""}</TableCell>
                <TableCell><Badge className={S_CLASS[r.status]}>{r.status.replace("_", " ")}</Badge></TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    {(r.status === "confirmed" || r.status === "pending") && (
                      <Button size="sm" variant="outline" className="h-7 text-xs border-success/40 text-success hover:bg-success/10"
                        onClick={() => mut.mutate({
                          id: r.id,
                          guest_id: r.guest_id,
                          room_id: r.room_id,
                          check_in: r.check_in,
                          check_out: r.check_out,
                          total: Number(r.total || 0),
                          status: "checked_in",
                        })}>
                        Check in
                      </Button>
                    )}
                    {r.status === "checked_in" && (
                      <Button size="sm" variant="outline" className="h-7 text-xs border-primary/40 text-primary hover:bg-primary/10"
                        onClick={() => mut.mutate({
                          id: r.id,
                          guest_id: r.guest_id,
                          room_id: r.room_id,
                          check_in: r.check_in,
                          check_out: r.check_out,
                          total: Number(r.total || 0),
                          status: "checked_out",
                        })}>
                        Check out
                      </Button>
                    )}
                    {(r.status === "confirmed" || r.status === "pending") && (
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive hover:bg-destructive/10"
                        onClick={() => mut.mutate({ id: r.id, status: "cancelled" })}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ResForm({ guests, rooms, companies, onSubmit, loading }:
  { guests: any[]; rooms: any[]; companies: any[]; onSubmit: (d: any) => void; loading: boolean }) {
  const [guest_id, setG] = useState<string | undefined>();
  const [room_id, setR] = useState<string | undefined>();
  const [check_in, setIn] = useState("");
  const [check_out, setOut] = useState("");
  const [total, setTotal] = useState("0");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("pending");
  const [booking_type, setBT] = useState<"individual" | "corporate">("individual");
  const [company_id, setCo] = useState<string | undefined>();
  const [po_number, setPo] = useState("");
  const [cost_center, setCC] = useState("");
  const [department, setDept] = useState("");
  const [employee_name, setEmp] = useState("");
  const [billing_instructions, setBI] = useState("");
  return (
    <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
      <DialogHeader><DialogTitle>New booking</DialogTitle></DialogHeader>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!guest_id) return toast.error("Pick a guest");
        if (booking_type === "corporate" && !company_id) return toast.error("Select a company for corporate booking");
        onSubmit({
          guest_id, room_id: room_id ?? null, check_in, check_out, total: Number(total), status,
          booking_type, company_id: booking_type === "corporate" ? company_id : null,
          po_number: po_number || null, cost_center: cost_center || null, department: department || null,
          employee_name: employee_name || null, billing_instructions: billing_instructions || null,
        });
      }} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Guest</Label>
            <Select value={guest_id} onValueChange={setG}>
              <SelectTrigger><SelectValue placeholder="Select guest" /></SelectTrigger>
              <SelectContent>{guests.map((g) => <SelectItem key={g.id} value={g.id}>{g.full_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Room</Label>
            <Select value={room_id} onValueChange={setR}>
              <SelectTrigger><SelectValue placeholder="Select room" /></SelectTrigger>
              <SelectContent>{rooms.map((r) => <SelectItem key={r.id} value={r.id}>#{r.number} · {r.room_types?.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Check-in</Label><Input type="date" value={check_in} onChange={(e) => setIn(e.target.value)} required /></div>
          <div><Label>Check-out</Label><Input type="date" value={check_out} onChange={(e) => setOut(e.target.value)} required /></div>
          <div><Label>Total</Label><Input type="number" step="0.01" min="0" value={total} onChange={(e) => setTotal(e.target.value)} /></div>
          <div><Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="rounded-lg border p-3 space-y-3">
          <div className="flex items-center gap-3">
            <Label>Booking type</Label>
            <Select value={booking_type} onValueChange={(v) => setBT(v as any)}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="individual">Individual</SelectItem>
                <SelectItem value="corporate">Corporate</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {booking_type === "corporate" && (
            <div className="space-y-3">
              <div><Label className="text-xs">Company</Label>
                <Select value={company_id} onValueChange={setCo}>
                  <SelectTrigger><SelectValue placeholder="Select corporate client" /></SelectTrigger>
                  <SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">PO number</Label><Input value={po_number} onChange={(e) => setPo(e.target.value)} /></div>
                <div><Label className="text-xs">Cost center</Label><Input value={cost_center} onChange={(e) => setCC(e.target.value)} /></div>
                <div><Label className="text-xs">Department</Label><Input value={department} onChange={(e) => setDept(e.target.value)} /></div>
                <div><Label className="text-xs">Employee name</Label><Input value={employee_name} onChange={(e) => setEmp(e.target.value)} /></div>
              </div>
              <div><Label className="text-xs">Billing instructions</Label><Textarea rows={2} value={billing_instructions} onChange={(e) => setBI(e.target.value)} /></div>
            </div>
          )}
        </div>
        <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

