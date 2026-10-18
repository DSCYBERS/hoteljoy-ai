import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listGuestSegments, upsertGuestSegment, deleteGuestSegment, evaluateSegmentMembership,
  listGuestSegmentMemberships,
} from "@/lib/crm.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Plus, Trash2, Loader2, RefreshCw, Users, Target } from "lucide-react";

export const Route = createFileRoute("/_authenticated/crm/segments")({
  head: () => ({
    meta: [
      { title: "Guest Segments — AI Hotel OS" },
      { name: "description", content: "Build and evaluate dynamic guest segments (VIP, business, leisure, corporate, at-risk, loyal)." },
    ],
  }),
  component: SegmentsPage,
});

const CATEGORIES = [
  "vip", "business", "leisure", "wedding", "corporate", "at-risk", "loyal", "dynamic",
] as const;

function SegmentsPage() {
  const list = useServerFn(listGuestSegments);
  const upsert = useServerFn(upsertGuestSegment);
  const remove = useServerFn(deleteGuestSegment);
  const evaluate = useServerFn(evaluateSegmentMembership);
  const memberships = useServerFn(listGuestSegmentMemberships);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["crm-segments"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [evalOpen, setEvalOpen] = useState<string | null>(null);

  const segments = (data ?? []) as any[];

  const refresh = () => qc.invalidateQueries({ queryKey: ["crm-segments"] });

  const saveMut = useMutation({
    mutationFn: () => upsert({ data: {
      id: editing?.id, name: form.name, slug: form.slug, description: form.description,
      category: form.category, rules: form.rules, is_ai_driven: form.is_ai_driven,
    } }),
    onSuccess: () => { toast.success(editing ? "Segment updated" : "Segment created"); setOpen(false); setEditing(null); resetForm(); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not save segment"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => { toast.success("Segment deleted"); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not delete segment"),
  });
  const evalMut = useMutation({
    mutationFn: (id: string) => evaluate({ data: { segment_id: id } }),
    onSuccess: (r: any) => { toast.success(`Segment evaluated — ${r.matches ?? 0} guest(s) matched`); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Evaluation failed"),
  });

  const [form, setForm] = useState<any>({ name: "", slug: "", description: "", category: "dynamic", rules: {}, is_ai_driven: true });
  const resetForm = () => setForm({ name: "", slug: "", description: "", category: "dynamic", rules: {}, is_ai_driven: true });

  const identity = `${open}:${editing?.id ?? "new"}`;
  const [key, setKey] = useState("");
  if (open && key !== identity) {
    setKey(identity);
    setForm({
      name: editing?.name ?? "", slug: editing?.slug ?? "", description: editing?.description ?? "",
      category: editing?.category ?? "dynamic", rules: editing?.rules ?? {}, is_ai_driven: editing?.is_ai_driven ?? true,
    });
  }

  return (
    <div>
      <PageHeader
        title="Guest Segments"
        description="Group guests into dynamic segments for targeted marketing and personalised service."
        actions={
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New segment
          </Button>
        }
      />

      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Segment</TableHead><TableHead className="text-center">Category</TableHead>
            <TableHead className="text-center">Members</TableHead><TableHead className="text-center">AI-driven</TableHead>
            <TableHead className="text-right">Updated</TableHead><TableHead className="text-right"></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {segments.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="text-sm font-medium">{s.name}</TableCell>
                <TableCell className="text-sm text-center"><Badge variant="outline" className="text-[11px] capitalize">{s.category}</Badge></TableCell>
                <TableCell className="text-sm text-center">{s.member_count}</TableCell>
                <TableCell className="text-sm text-center"><Badge variant={s.is_ai_driven ? "default" : "secondary"}>{s.is_ai_driven ? "AI" : "Manual"}</Badge></TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">{new Date(s.updated_at).toLocaleDateString("en-IN")}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" onClick={() => { setEditing(s); setOpen(true); }}>Edit</Button>
                  <Button size="sm" variant="outline" disabled={!s.is_ai_driven} onClick={() => { setEvalOpen(s.id); }}>
                    <RefreshCw className="mr-1 h-3.5 w-3.5" /> Evaluate
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm(`Delete "${s.name}"?`)) delMut.mutate(s.id); }}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {segments.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No segments yet. Create your first segment.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); setEditing(null); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit segment" : "New segment"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Slug</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="vip-guests" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div><Label>Category</Label><Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select></div>
            <div className="flex items-center justify-between rounded-lg border p-3"><span className="text-sm">AI-driven membership</span><Select value={String(form.is_ai_driven)} onValueChange={(v) => setForm({ ...form, is_ai_driven: v === "true" })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="true">Yes</SelectItem><SelectItem value="false">No</SelectItem></SelectContent>
            </Select></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!form.name.trim() || !form.slug.trim() || saveMut.isPending} onClick={() => saveMut.mutate()}>
              {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save segment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!evalOpen} onOpenChange={(o) => { if (!o) setEvalOpen(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Evaluate segment membership</DialogTitle></DialogHeader>
          <DialogDescription>
            Re-run the segment rule against all guests and refresh membership. Guests matching the rule are added; others are removed.
          </DialogDescription>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => { evalMut.mutate(evalOpen!); setEvalOpen(null); }}>Evaluate now</Button>
            <Button variant="outline" onClick={() => setEvalOpen(null)}>Cancel</Button>
          </div>
        </DialogContent>
      </Dialog>

      <MembershipDrawer open={!!editing} segment={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function MembershipDrawer({ open, segment, onClose }: { open: boolean; segment: any | null; onClose: () => void }) {
  const load = useServerFn(listGuestSegmentMemberships);
  const { data } = useQuery({ queryKey: ["crm-memberships", segment?.id], queryFn: () => load({ data: { segment_id: segment!.id } }), enabled: !!segment });
  const rows = (data ?? []) as any[];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>{segment ? `Members: ${segment.name}` : ""}</DialogTitle></DialogHeader>
        <div className="mt-4 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-medium">{rows.length} member(s)</h3>
              <span className="text-xs text-muted-foreground">Evaluate to refresh membership based on the segment rule.</span>
            </div>
            <Table>
              <TableHeader><TableRow><TableHead>Guest</TableHead><TableHead>Email</TableHead><TableHead>Tier</TableHead><TableHead className="text-center">Confidence</TableHead><TableHead className="text-right">Assigned</TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm">{r.guests?.full_name ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.guests?.email ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.guests?.loyalty_tier ?? "—"}</TableCell>
                    <TableCell className="text-sm text-center">{r.confidence}%</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">{new Date(r.assigned_at).toLocaleDateString("en-IN")}</TableCell>
                  </TableRow>
                ))}
                {rows.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No members yet. Run an evaluation to populate the segment.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        <DialogFooter><Button onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
