import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listGuests, upsertGuest } from "@/lib/hotel.functions";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/guests")({
  component: GuestsPage,
});

function GuestsPage() {
  const load = useServerFn(listGuests);
  const save = useServerFn(upsertGuest);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["guests"], queryFn: () => load() });
  const [open, setOpen] = useState(false);
  const mut = useMutation({
    mutationFn: (d: any) => save({ data: d }),
    onSuccess: () => { toast.success("Guest saved"); setOpen(false); qc.invalidateQueries({ queryKey: ["guests"] }); },
    onError: (e: any) => toast.error(e.message),
  });
  return (
    <div>
      <PageHeader title="Guests" description="Guest directory."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Add guest</Button></DialogTrigger>
            <GuestForm onSubmit={(d) => mut.mutate(d)} loading={mut.isPending} />
          </Dialog>
        }
      />
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead>Nationality</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {(data ?? []).map((g: any) => (
              <TableRow key={g.id}>
                <TableCell className="font-medium">{g.full_name}</TableCell>
                <TableCell className="text-muted-foreground">{g.email ?? "—"}</TableCell>
                <TableCell>{g.phone ?? "—"}</TableCell>
                <TableCell>{g.nationality ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function GuestForm({ onSubmit, loading }: { onSubmit: (d: any) => void; loading: boolean }) {
  const [full_name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nationality, setNat] = useState("");
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Add guest</DialogTitle></DialogHeader>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit({ full_name, email, phone, nationality }); }} className="space-y-3">
        <div><Label>Full name</Label><Input value={full_name} onChange={(e) => setName(e.target.value)} required /></div>
        <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <div><Label>Nationality</Label><Input value={nationality} onChange={(e) => setNat(e.target.value)} /></div>
        <DialogFooter><Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
