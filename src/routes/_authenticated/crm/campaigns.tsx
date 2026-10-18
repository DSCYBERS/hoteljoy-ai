import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listMarketingCampaigns, upsertMarketingCampaign, deleteMarketingCampaign,
  setCampaignStatus, listCampaignRecipients, listCampaignMetrics,
} from "@/lib/crm.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Plus, Trash2, Loader2, RefreshCw, Mail, Send, BarChart3 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/crm/campaigns")({
  head: () => ({
    meta: [
      { title: "Marketing Campaigns — AI Hotel OS" },
      { name: "description", content: "Create and manage email, SMS and WhatsApp campaigns targeted at guest segments." },
    ],
  }),
  component: CampaignsPage,
});

const CHANNELS = ["email", "sms", "whatsapp"] as const;
const STATUSES = ["draft", "scheduled", "sending", "sent", "paused", "archived"] as const;

function CampaignsPage() {
  const list = useServerFn(listMarketingCampaigns);
  const upsert = useServerFn(upsertMarketingCampaign);
  const remove = useServerFn(deleteMarketingCampaign);
  const setStatus = useServerFn(setCampaignStatus);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["crm-campaigns"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  const campaigns = (data ?? []) as any[];
  const refresh = () => qc.invalidateQueries({ queryKey: ["crm-campaigns"] });

  const saveMut = useMutation({
    mutationFn: () => upsert({ data: {
      id: editing?.id, name: form.name, slug: form.slug, description: form.description,
      channel: form.channel, status: form.status, segment_ids: form.segment_ids,
      template: form.template, subject: form.subject, body: form.body, send_at: form.send_at,
    } }),
    onSuccess: () => { toast.success(editing ? "Campaign updated" : "Campaign created"); setOpen(false); setEditing(null); resetForm(); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not save campaign"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => { toast.success("Campaign deleted"); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not delete campaign"),
  });
  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => setStatus({ data: { id, status } }),
    onSuccess: () => { toast.success("Campaign status updated"); refresh(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not update status"),
  });

  const [form, setForm] = useState<any>({ name: "", slug: "", description: "", channel: "email", status: "draft", segment_ids: [], template: "", subject: "", body: "", send_at: "" });
  const resetForm = () => setForm({ name: "", slug: "", description: "", channel: "email", status: "draft", segment_ids: [], template: "", subject: "", body: "", send_at: "" });

  const identity = `${open}:${editing?.id ?? "new"}`;
  const [key, setKey] = useState("");
  if (open && key !== identity) {
    setKey(identity);
    setForm({
      name: editing?.name ?? "", slug: editing?.slug ?? "", description: editing?.description ?? "",
      channel: editing?.channel ?? "email", status: editing?.status ?? "draft",
      segment_ids: editing?.segment_ids ?? [], template: editing?.template ?? "", subject: editing?.subject ?? "",
      body: editing?.body ?? "", send_at: editing?.send_at ?? "",
    });
  }

  return (
    <div>
      <PageHeader
        title="Marketing Campaigns"
        description="Create and send email, SMS and WhatsApp campaigns targeted at your guest segments."
        actions={
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New campaign
          </Button>
        }
      />

      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Campaign</TableHead><TableHead className="text-center">Channel</TableHead>
            <TableHead className="text-center">Status</TableHead><TableHead className="text-center">Segments</TableHead>
            <TableHead className="text-right">Send at</TableHead><TableHead className="text-right"></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {campaigns.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm font-medium">{c.name}</TableCell>
                <TableCell className="text-sm text-center"><Badge variant="outline" className="text-[11px] capitalize">{c.channel}</Badge></TableCell>
                <TableCell className="text-sm text-center">
                  <Badge variant="secondary" className={STATUS_TONE[c.status]}>{c.status}</Badge>
                </TableCell>
                <TableCell className="text-sm text-center">{Array.isArray(c.segment_ids) ? c.segment_ids.length : 0}</TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">{c.send_at ? new Date(c.send_at).toLocaleString("en-IN") : "—"}</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" onClick={() => { setEditing(c); setOpen(true); }}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => statusMut.mutate({ id: c.id, status: c.status === "archived" ? "draft" : "archived" })}>
                    {c.status === "archived" ? "Restore" : "Archive"}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { if (confirm(`Delete "${c.name}"?`)) delMut.mutate(c.id); }}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {campaigns.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No campaigns yet. Create your first campaign.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); setEditing(null); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? "Edit campaign" : "New campaign"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Channel</Label><Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select></div>
              <div><Label>Status</Label><Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select></div>
            </div>
            <div><Label>Slug</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="welcome-email" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Template</Label><Input value={form.template} onChange={(e) => setForm({ ...form, template: e.target.value })} /></div>
              <div><Label>Subject</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
            </div>
            <div><Label>Body</Label><Textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={3} /></div>
            <div><Label>Send at (optional)</Label><Input type="datetime-local" value={form.send_at} onChange={(e) => setForm({ ...form, send_at: e.target.value })} /></div>
            <div><Label>Target segment IDs (comma-separated)</Label><Input value={form.segment_ids.join(",")} onChange={(e) => setForm({ ...form, segment_ids: e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean) })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!form.name.trim() || !form.slug.trim() || saveMut.isPending} onClick={() => saveMut.mutate()}>
              {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="mt-8 flex gap-2">
        <Button asChild><a href="/crm/segments"><Mail className="mr-2 h-4 w-4" /> Manage segments</a></Button>
      </div>
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-sky-500/15 text-sky-600",
  sending: "bg-primary/10 text-primary",
  sent: "bg-emerald-500/15 text-emerald-600",
  paused: "bg-amber-500/15 text-amber-600",
  archived: "bg-destructive/15 text-destructive",
};
