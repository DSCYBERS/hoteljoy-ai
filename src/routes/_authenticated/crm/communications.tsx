import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listGuestCommunications, createGuestCommunication,
} from "@/lib/crm.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Plus, Loader2, User } from "lucide-react";

export const Route = createFileRoute("/_authenticated/crm/communications")({
  head: () => ({
    meta: [
      { title: "Guest Communications — AI Hotel OS" },
      { name: "description", content: "Log and view all guest touchpoints — email, SMS, WhatsApp, calls and in-person." },
    ],
  }),
  component: CommunicationsPage,
});

const CHANNELS = ["email", "sms", "whatsapp", "call", "in-person"];
const DIRECTIONS = ["inbound", "outbound"];
const STATUSES = ["sent", "delivered", "read", "failed"];

function CommunicationsPage() {
  const list = useServerFn(listGuestCommunications);
  const create = useServerFn(createGuestCommunication);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["crm-communications"], queryFn: () => list({ data: { limit: 200 } }) });
  const [open, setOpen] = useState(false);

  const rows = (data ?? []) as any[];
  const refresh = () => qc.invalidateQueries({ queryKey: ["crm-communications"] });

  const createMut = useMutation({
    mutationFn: () => create({ data: {
      guest_id: form.guest_id, channel: form.channel, direction: form.direction,
      subject: form.subject || null, body: form.body || null, status: form.status,
      campaign_id: form.campaign_id || null, external_message_id: form.external_message_id || null,
      metadata: form.metadata,
    } }),
    onSuccess: () => { toast.success("Communication logged"); setOpen(false); resetForm(); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not log communication"),
  });

  const [form, setForm] = useState<any>({ guest_id: "", channel: "email", direction: "outbound", subject: "", body: "", status: "sent", campaign_id: "", external_message_id: "", metadata: null });
  const resetForm = () => setForm({ guest_id: "", channel: "email", direction: "outbound", subject: "", body: "", status: "sent", campaign_id: "", external_message_id: "", metadata: null });

  return (
    <div>
      <PageHeader
        title="Guest Communications"
        description="Log and view every guest touchpoint across email, SMS, WhatsApp, calls and in-person."
        actions={
          <Button onClick={() => { resetForm(); setOpen(true); }}><Plus className="mr-2 h-4 w-4" /> Log interaction</Button>
        }
      />

      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Guest</TableHead><TableHead className="text-center">Channel</TableHead>
            <TableHead className="text-center">Direction</TableHead><TableHead className="text-center">Status</TableHead>
            <TableHead>Subject</TableHead><TableHead className="text-right">Date</TableHead><TableHead className="text-right"></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-sm">{r.guests?.full_name ?? "—"}</TableCell>
                <TableCell className="text-sm text-center"><Badge variant="outline" className="text-[11px] capitalize">{r.channel}</Badge></TableCell>
                <TableCell className="text-sm text-center"><Badge variant="outline" className="text-[11px]">{r.direction}</Badge></TableCell>
                <TableCell className="text-sm text-center"><Badge variant={r.status === "failed" ? "destructive" : "secondary"}>{r.status}</Badge></TableCell>
                <TableCell className="text-sm text-muted-foreground">{r.subject ?? "—"}</TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("en-IN")}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline">Preferences</Button>
                </TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">No communications yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(o) => !o && setOpen(o)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Log guest interaction</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Guest ID</Label><Input value={form.guest_id} onChange={(e) => setForm({ ...form, guest_id: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><Label>Channel</Label><select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as any })}>
                {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></div>
              <div><Label>Direction</Label><select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as any })}>
                {DIRECTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select></div>
              <div><Label>Status</Label><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as any })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select></div>
            </div>
            <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label>Body</Label><Textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={3} /></div>
            <div><Label>Campaign ID (optional)</Label><Input value={form.campaign_id} onChange={(e) => setForm({ ...form, campaign_id: e.target.value })} /></div>
            <div><Label>External message ID (optional)</Label><Input value={form.external_message_id} onChange={(e) => setForm({ ...form, external_message_id: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!form.guest_id.trim() || createMut.isPending} onClick={() => createMut.mutate()}>
              {createMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Log interaction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
