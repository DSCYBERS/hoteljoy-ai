import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listHousekeepingTasks,
  upsertHousekeepingTask,
  deleteHousekeepingTask,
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
import { Plus, Trash2, Loader2, RefreshCw, Calendar, User, MoreHorizontal } from "lucide-react";

export const Route = createFileRoute("/_authenticated/housekeeping")({
  head: () => ({
    meta: [
      { title: "Housekeeping — AI Hotel OS" },
      { name: "description", content: "Manage room cleaning tasks, assignments, and checklists." },
    ],
  }),
  component: HousekeepingPage,
});

const STATUSES = ["pending", "in_progress", "completed", "skipped"] as const;
const PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const TASK_TYPES = ["cleaning", "turndown", "deep_clean", "inspection", "other"] as const;

function HousekeepingPage() {
  const list = useServerFn(listHousekeepingTasks);
  const upsert = useServerFn(upsertHousekeepingTask);
  const remove = useServerFn(deleteHousekeepingTask);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["hk-tasks"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [filter, setFilter] = useState<{ status?: string; priority?: string }>({});

  const rows = (data ?? []) as any[];
  const filtered = rows.filter((r) => {
    if (filter.status && r.status !== filter.status) return false;
    if (filter.priority && r.priority !== filter.priority) return false;
    return true;
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["hk-tasks"] });

  const saveMut = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          id: editing?.id,
          room_id: form.room_id?.trim() || undefined,
          assignee_id: form.assignee_id?.trim() || undefined,
          task_type: form.task_type,
          status: form.status,
          priority: form.priority,
          notes: form.notes?.trim() || null,
          scheduled_for: form.scheduled_for || null,
        },
      }),
    onSuccess: () => {
      toast.success(editing ? "Task updated" : "Task created");
      setOpen(false);
      setEditing(null);
      resetForm();
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not save task"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Task deleted");
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not delete task"),
  });

  const [form, setForm] = useState<any>({
    room_id: "",
    assignee_id: "",
    task_type: "cleaning",
    status: "pending",
    priority: "normal",
    notes: "",
    scheduled_for: "",
  });
  const resetForm = () =>
    setForm({
      room_id: "",
      assignee_id: "",
      task_type: "cleaning",
      status: "pending",
      priority: "normal",
      notes: "",
      scheduled_for: "",
    });

  const statusBadge = (s: string) => (
    <Badge
      variant={
        s === "completed"
          ? "default"
          : s === "in_progress"
            ? "outline"
            : s === "skipped"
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
        title="Housekeeping"
        description="Room cleaning task board, assignments, and checklists."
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
              <Plus className="mr-2 h-4 w-4" /> New task
            </Button>
          </>
        }
      />

      <div className="grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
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
            <User className="h-4 w-4" />
            <span className="font-medium">Quick stats</span>
          </div>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span>Total</span>
              <span className="font-medium">{rows.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Pending</span>
              <span className="font-medium text-muted-foreground">
                {rows.filter((r) => r.status === "pending").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>In progress</span>
              <span className="font-medium text-primary">
                {rows.filter((r) => r.status === "in_progress").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Completed</span>
              <span className="font-medium text-muted-foreground">
                {rows.filter((r) => r.status === "completed").length}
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
              <TableHead className="text-center">Type</TableHead>
              <TableHead className="text-center">Priority</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Assignee</TableHead>
              <TableHead className="text-right">Scheduled</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-sm font-medium">{r.rooms?.number ?? "—"}</TableCell>
                <TableCell className="text-sm text-center">
                  <Badge variant="outline" className="text-[11px] capitalize">
                    {r.task_type}
                  </Badge>
                </TableCell>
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
                  {r.scheduled_for ? new Date(r.scheduled_for).toLocaleDateString("en-IN") : "—"}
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
                      if (confirm(`Delete task "${r.id.slice(0, 6)}"?`)) delMut.mutate(r.id);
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
                  No tasks match the filters.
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
            <DialogTitle>{editing ? "Edit task" : "New task"}</DialogTitle>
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
              <Label>Assignee</Label>
              <Input
                value={form.assignee_id}
                onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}
                placeholder="user id"
              />
            </div>
            <div>
              <Label>Task type</Label>
              <Select
                value={form.task_type}
                onValueChange={(v) => setForm({ ...form, task_type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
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
            </div>
            <div>
              <Label>Scheduled for</Label>
              <Input
                type="date"
                value={form.scheduled_for}
                onChange={(e) => setForm({ ...form, scheduled_for: e.target.value })}
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={!form.room_id || saveMut.isPending} onClick={() => saveMut.mutate()}>
              {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
