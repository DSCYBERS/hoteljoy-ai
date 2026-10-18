import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listLoyaltyProgram, upsertLoyaltyProgram, listLoyaltyTransactions, upsertLoyaltyTransaction,
} from "@/lib/crm.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Plus, Loader2, CreditCard } from "lucide-react";

export const Route = createFileRoute("/_authenticated/crm/loyalty")({
  head: () => ({
    meta: [
      { title: "Loyalty Program — AI Hotel OS" },
      { name: "description", content: "Manage loyalty tiers, points and guest loyalty balances." },
    ],
  }),
  component: LoyaltyPage,
});

function LoyaltyPage() {
  const list = useServerFn(listLoyaltyProgram);
  const upsert = useServerFn(upsertLoyaltyProgram);
  const transactions = useServerFn(listLoyaltyTransactions);
  const addTx = useServerFn(upsertLoyaltyTransaction);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["crm-loyalty"], queryFn: () => list() });
  const { data: txs } = useQuery({ queryKey: ["crm-loyalty-tx"], queryFn: () => transactions() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [txOpen, setTxOpen] = useState(false);
  const [txForm, setTxForm] = useState<any>({ guest_id: "", type: "earn", points: 0, balance_after: 0, reason: "" });

  const tiers = (data ?? []) as any[];
  const txList = (txs ?? []) as any[];
  const refresh = () => { qc.invalidateQueries({ queryKey: ["crm-loyalty"] }); qc.invalidateQueries({ queryKey: ["crm-loyalty-tx"] }); };

  const saveMut = useMutation({
    mutationFn: () => upsert({ data: {
      id: editing?.id, tier_name: form.tier_name, tier_level: Number(form.tier_level),
      min_points: Number(form.min_points), benefits: form.benefits, perks: form.perks,
    } }),
    onSuccess: () => { toast.success(editing ? "Tier updated" : "Tier created"); setOpen(false); setEditing(null); resetForm(); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not save tier"),
  });
  const txMut = useMutation({
    mutationFn: () => addTx({ data: {
      guest_id: txForm.guest_id, type: txForm.type, points: Number(txForm.points),
      balance_after: Number(txForm.balance_after), reason: txForm.reason || null,
    } }),
    onSuccess: () => { toast.success("Loyalty transaction recorded"); setTxOpen(false); resetTxForm(); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not record transaction"),
  });

  const [form, setForm] = useState<any>({ tier_name: "", tier_level: "", min_points: "", benefits: [], perks: [] });
  const resetForm = () => setForm({ tier_name: "", tier_level: "", min_points: "", benefits: [], perks: [] });
  const resetTxForm = () => setTxForm({ guest_id: "", type: "earn", points: 0, balance_after: 0, reason: "" });

  const identity = `${open}:${editing?.id ?? "new"}`;
  const [key, setKey] = useState("");
  if (open && key !== identity) {
    setKey(identity);
    setForm({ tier_name: editing?.tier_name ?? "", tier_level: String(editing?.tier_level ?? ""), min_points: String(editing?.min_points ?? ""), benefits: editing?.benefits ?? [], perks: editing?.perks ?? [] });
  }

  return (
    <div>
      <PageHeader
        title="Loyalty Program"
        description="Manage loyalty tiers, points balances and rewards for returning guests."
        actions={
          <>
            <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="mr-2 h-4 w-4" /> New tier</Button>
            <Button variant="outline" onClick={() => { resetTxForm(); setTxOpen(true); }}><CreditCard className="mr-2 h-4 w-4" /> Add points</Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tiers.map((t) => (
          <div key={t.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-medium">{t.tier_name}</div>
                <div className="text-xs text-muted-foreground">Tier {t.tier_level} · min {t.min_points} points</div>
              </div>
              <Badge variant="outline">{t.tier_name}</Badge>
            </div>
            <div className="mt-3 text-sm text-muted-foreground">
              {Array.isArray(t.perks) && t.perks.length ? t.perks.map((p: string) => <span key={p} className="mr-2 inline-block rounded bg-muted px-2 py-1 text-[11px]">{p}</span>) : "No perks"}
            </div>
            <div className="mt-4 flex gap-2">
              <Button size="sm" onClick={() => { setEditing(t); setOpen(true); }}>Edit</Button>
              <Button size="sm" variant="outline" onClick={() => refresh()}>Refresh</Button>
            </div>
          </div>
        ))}
        {tiers.length === 0 && (
          <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">No loyalty tiers yet.</div>
        )}
      </div>

      <div className="mt-8 rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Guest</TableHead><TableHead className="text-center">Type</TableHead>
            <TableHead className="text-right">Points</TableHead><TableHead className="text-right">Balance after</TableHead>
            <TableHead>Reason</TableHead><TableHead className="text-right">Date</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {txList.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="text-sm">{t.guests?.full_name ?? "—"}</TableCell>
                <TableCell className="text-sm text-center"><Badge variant={t.type === "earn" ? "default" : "secondary"}>{t.type}</Badge></TableCell>
                <TableCell className="text-right text-sm">{t.points}</TableCell>
                <TableCell className="text-right text-sm">{t.balance_after}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{t.reason ?? "—"}</TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">{new Date(t.created_at).toLocaleDateString("en-IN")}</TableCell>
              </TableRow>
            ))}
            {txList.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No loyalty transactions yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); setEditing(null); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit tier" : "New loyalty tier"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Tier name</Label><Input value={form.tier_name} onChange={(e) => setForm({ ...form, tier_name: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Tier level</Label><Input type="number" value={form.tier_level} onChange={(e) => setForm({ ...form, tier_level: e.target.value })} /></div>
              <div><Label>Min points</Label><Input type="number" value={form.min_points} onChange={(e) => setForm({ ...form, min_points: e.target.value })} /></div>
            </div>
            <div><Label>Benefits (comma-separated)</Label><Input value={form.benefits.join(",")} onChange={(e) => setForm({ ...form, benefits: e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean) })} /></div>
            <div><Label>Perks (comma-separated)</Label><Input value={form.perks.join(",")} onChange={(e) => setForm({ ...form, perks: e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean) })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!form.tier_name.trim() || saveMut.isPending} onClick={() => saveMut.mutate()}>
              {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save tier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={txOpen} onOpenChange={(o) => !o && setTxOpen(o)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add loyalty transaction</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Guest ID</Label><Input value={txForm.guest_id} onChange={(e) => setTxForm({ ...txForm, guest_id: e.target.value })} /></div>
            <div><Label>Type</Label><select value={txForm.type} onChange={(e) => setTxForm({ ...txForm, type: e.target.value as any })}>
              <option value="earn">Earn</option>
              <option value="burn">Burn</option>
              <option value="adjust">Adjust</option>
              <option value="expire">Expire</option>
            </select></div>
            <div><Label>Points</Label><Input type="number" value={txForm.points} onChange={(e) => setTxForm({ ...txForm, points: e.target.value })} /></div>
            <div><Label>Balance after</Label><Input type="number" value={txForm.balance_after} onChange={(e) => setTxForm({ ...txForm, balance_after: e.target.value })} /></div>
            <div><Label>Reason</Label><Input value={txForm.reason} onChange={(e) => setTxForm({ ...txForm, reason: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTxOpen(false)}>Cancel</Button>
            <Button disabled={!txForm.guest_id.trim() || txMut.isPending} onClick={() => txMut.mutate()}>
              {txMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
