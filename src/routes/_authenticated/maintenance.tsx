import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listMaintenanceTickets,
  upsertMaintenanceTicket,
  deleteMaintenanceTicket,
} from "@/lib/operations.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Plus, Trash2, Loader2, Wrench, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/maintenance")({
  head: () => ({
    meta: [
      { title: "Maintenance — AI Hotel OS" },
      { name: "description", content: "Track maintenance tickets, vendors, and SLAs." },
    ],
  }),
  component: MaintenancePage,
});

const STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

function MaintenancePage() {
  const list = useServerFn(listMaintenanceTickets);
  const upsert = useServerFn(upsertMaintenanceTicket);
  const remove = useServerFn(deleteMaintenanceTicket);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["mt-tickets"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [filter, setFilter] = useState<{ status?: string; priority?: string }>({});

  const rows = (data ?? []) as any[];
  const filtered = rows.filter((r) => {
    if (filter.status && r.status !== filter.status) return false;
    if (filter.priority && r.priority !== filter.priority) return false;
    return true;
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["mt-tickets"] });

  const saveMut = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          id: editing?.id,
          room_id: form.room_id?.trim() || undefined,
          title: form.title,
          description: form.description?.trim() || null,
          priority: form.priority,
          status: form.status,
          assignee_id: form.assignee_id?.trim() || undefined,
        },
      }),
    onSuccess: () => {
      toast.success(editing ? "Ticket updated" : "Ticket created");
      setOpen(false);
      setEditing(null);
      resetForm();
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not save ticket"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Ticket deleted");
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not delete ticket"),
  });

  const [form, setForm] = useState<any>({
    room_id: "",
    title: "",
    description: "",
    priority: "normal",
    status: "open",
    assignee_id: "",
  });
  const resetForm = () =>
    setForm({
      room_id: "",
      title: "",
      description: "",
      priority: "normal",
      status: "open",
      assignee_id: "",
    });

  const statusBadge = (s: string) => (
    <Badge
      variant={
        s === "resolved"
          ? "default"
          : s === "in_progress"
            ? "outline"
            : s === "closed"
              ? "secondary"
              : "outline"
      }
      className="text-[11px] capitalize"
    >
      {s}
    </Badge>
  );

  return (
    <div>
      <PageHeader
        title="Maintenance"
        description="Track maintenance tickets, vendors, SLAs, and work orders."
        actions={
          <>
            <Button
              onClick={() => {
                setFilter({});
              }}
            >
              Reset
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> New ticket
            </Button>
          </>
        }
      />

      <div className="grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            <span className="font-medium">Filters</span>
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={filter.status ?? ""}
              onValueChange={(v) => setFilter({ ...filter, status: v || undefined })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Label>Priority</Label>
            <Select
              value={filter.priority ?? ""}
              onValueChange={(v) => setFilter({ ...filter, priority: v || undefined })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            <span className="font-medium">Quick stats</span>
          </div>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Total</span>
              <span className="font-medium">{rows.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Open</span>
              <span className="font-medium text-muted-foreground">
                {rows.filter((r) => r.status === "open").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>In progress</span>
              <span className="font-medium text-primary">
                {rows.filter((r) => r.status === "in_progress").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Resolved</span>
              <span className="font-medium text-muted-foreground">
                {rows.filter((r) => r.status === "resolved").length}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="text-center">Priority</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Assignee</TableHead>
              <TableHead className="text-right">Created</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-sm font-medium">{r.rooms?.number ?? "—"}</TableCell>
                <TableCell className="text-sm">{r.title}</TableCell>
                <TableCell className="text-sm text-center">
                  <Badge
                    variant={
                      r.priority === "urgent"
                        ? "destructive"
                        : r.priority === "high"
                          ? "outline"
                          : "secondary"
                    }
                    className="text-[11px] capitalize"
                  >
                    {r.priority}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-center">{statusBadge(r.status)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {r.profiles?.full_name ?? "—"}
                </TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleDateString("en-IN")}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditing(r);
                      setOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => {
                      if (confirm(`Delete ticket "${r.id.slice(0, 6)}"?`)) delMut.mutate(r.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                  No tickets match the filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={open}
        onOpenChange={(o) => {
          if (!o) {
            setOpen(false);
            setEditing(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit ticket" : "New ticket"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Room</Label>
              <Input
                value={form.room_id}
                onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                placeholder="room id"
              />
            </div>
            <div>
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Priority</Label>
                <Select
                  value={form.priority}
                  onValueChange={(v) => setForm({ ...form, priority: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Assignee</Label>
              <Input
                value={form.assignee_id}
                onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}
                placeholder="user id"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!form.title.trim() || saveMut.isPending}
              onClick={() => saveMut.mutate()}
            >
              {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
