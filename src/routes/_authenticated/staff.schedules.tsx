// Staff schedules — weekly roster planner (Phase 6).
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listSchedules,
  upsertSchedule,
  deleteSchedule,
} from "@/lib/staff-scheduling.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Plus, Trash2, Calendar, User, ArrowLeft, ArrowRight } from "lucide-react";
import { ROLES, roleLabel, maxRoleRank, ROLE_RANK, type Role } from "@/lib/roles";
import { useMe } from "@/components/app-shell";

export const Route = createFileRoute("/_authenticated/staff/schedules")({
  head: () => ({
    meta: [
      { title: "Staff Schedules — AI Hotel OS" },
      { name: "description", content: "Weekly staff roster planner and shift management." },
    ],
  }),
  component: SchedulesPage,
});

const STATUS_BADGE: Record<string, string> = {
  scheduled: "default",
  worked: "outline",
  absent: "destructive",
  cancelled: "secondary",
  late: "secondary",
};

function dayLabel(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function startOfWeek(d: Date) {
  const r = new Date(d);
  const day = r.getDay();
  const diff = r.getDate() - day;
  r.setDate(diff);
  return r;
}

function SchedulesPage() {
  const { data: me } = useMe();
  const myRank = maxRoleRank(me?.roles ?? []);
  const canManage = myRank >= ROLE_RANK.general_manager;
  const list = useServerFn(listSchedules);
  const upsert = useServerFn(upsertSchedule);
  const remove = useServerFn(deleteSchedule);
  const qc = useQueryClient();

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [filterStaff, setFilterStaff] = useState<string | "">("");

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return { date: dayLabel(d), label: d.toLocaleDateString(undefined, { weekday: "short" }) };
  });

  const { data } = useQuery({
    queryKey: ["schedules", weekStart, filterStaff],
    queryFn: () =>
      list({ data: { from: days[0].date, to: days[6].date, staffId: filterStaff || undefined } }),
  });

  const rows = (data ?? []) as any[];
  const byStaffDate = new Map<string, any[]>();
  for (const r of rows) {
    const key = `${r.staff_id}|${r.shift_date}`;
    const list = byStaffDate.get(key) ?? [];
    list.push(r);
    byStaffDate.set(key, list);
  }

  const refresh = () => qc.invalidateQueries({ queryKey: ["schedules", weekStart, filterStaff] });

  const saveMut = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          staffId: form.staff_id,
          shiftDate: form.shift_date,
          startTime: form.start_time,
          endTime: form.end_time,
          status: form.status,
          notes: form.notes,
        },
      }),
    onSuccess: () => {
      toast.success(editing ? "Shift updated" : "Shift created");
      setOpen(false);
      setEditing(null);
      resetForm();
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not save shift"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Shift deleted");
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not delete shift"),
  });

  const [form, setForm] = useState<any>({
    staff_id: "",
    shift_date: "",
    start_time: "09:00",
    end_time: "17:00",
    status: "scheduled",
    notes: "",
  });
  const resetForm = () =>
    setForm({
      staff_id: "",
      shift_date: days[0].date,
      start_time: "09:00",
      end_time: "17:00",
      status: "scheduled",
      notes: "",
    });

  return (
    <div>
      <PageHeader
        title="Staff Schedules"
        description="Weekly shift roster. Create or edit shifts for each staff member."
        actions={
          <>
            <Button
              onClick={() => {
                setWeekStart(addDays(weekStart, -7));
              }}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Prev week
            </Button>
            <Button variant="outline" onClick={() => setWeekStart(startOfWeek(new Date()))}>
              Today
            </Button>
            <Button
              onClick={() => {
                setWeekStart(addDays(weekStart, 7));
              }}
            >
              Next week <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            {canManage && (
              <Button
                onClick={() => {
                  setEditing(null);
                  setOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" /> Add shift
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-2 md:grid-cols-2">
        {canManage && (
          <div className="rounded-xl border bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="font-medium">Filter staff</span>
            </div>
            <Select
            value={filterStaff}
            onValueChange={(v) => {
              setFilterStaff(v);
              qc.invalidateQueries({ queryKey: ["schedules", weekStart, v] });
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All staff</SelectItem>
              {Array.from(
                new Set(rows.map((r) => `${r.staff_id}`)),
              ).map((id) => {
                const r = rows.find((x) => x.staff_id === id)!;
                return (
                  <SelectItem key={id} value={id}>
                    {r.staff?.full_name || r.staff?.email || id}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
        )}
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span className="font-medium">Week</span>
          </div>
          <div className="space-y-1 text-sm text-muted-foreground">
            {days[0].date} — {days[6].date}
          </div>
        </div>
      </div>

      <div className="rounded-xl border overflow-hidden mt-4 bg-card">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium w-32">Staff</th>
              {days.map((d) => (
                <th key={d.date} className="border-b p-3 bg-muted/50 text-muted-foreground font-medium w-20">
                  {d.label}<br />
                  <span className="text-xs">{d.date.slice(5)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(new Set(rows.map((r) => `${r.staff_id}|${r.staff?.full_name || r.staff?.email || r.staff_id}`))).map((key) => {
              const [staffId, staffName] = key.split("|");
              const staffRows = rows.filter((r) => r.staff_id === staffId);
              return (
                <tr key={staffId} className="border-b hover:bg-muted/30">
                  <td className="p-3 font-medium text-sm">{staffName}</td>
                  {days.map((d) => {
                    const cell = staffRows.find((r) => r.shift_date === d.date);
                    return (
                      <td key={d.date} className="p-3 h-24 relative group">
                        <div className="flex h-full items-center justify-center gap-2 border border-dashed rounded-md transition-colors hover:bg-muted/50">
                          {cell ? (
                            <>
                              <div className="flex flex-col items-center gap-1 text-[10px]">
                                <span className="font-medium">{cell.start_time.slice(0, 5)}–{cell.end_time.slice(0, 5)}</span>
                                <Badge variant={(STATUS_BADGE[cell.status] ?? "secondary") as any} className="h-5 px-2">
                                  {cell.status}
                                </Badge>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditing(cell);
                                  setForm({
                                    staff_id: cell.staff_id,
                                    shift_date: cell.shift_date,
                                    start_time: cell.start_time,
                                    end_time: cell.end_time,
                                    status: cell.status,
                                    notes: cell.notes ?? "",
                                  });
                                  setOpen(true);
                                }}
                                className="absolute inset-0 opacity-0 hover:opacity-100"
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  delMut.mutate(cell.id);
                                }}
                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                                aria-label="Delete shift"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditing(null);
                                setForm({ staff_id: staffId, shift_date: d.date, start_time: "09:00", end_time: "17:00", status: "scheduled", notes: "" });
                                setOpen(true);
                              }}
                              className="text-xs text-muted-foreground hover:text-accent underline decoration-[1px] decoration-dashed"
                            >
                              Add shift
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit shift" : "Add shift"}</DialogTitle>
            <DialogDescription>Pick staff, date, times and status.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); saveMut.mutate(); }}>
            <div className="space-y-3">
              <Label>Staff</Label>
              <Input
                value={form.staff_id}
                readOnly
                placeholder="select staff from table above"
              />
              <Label>Date</Label>
              <Input type="date" value={form.shift_date} onChange={(e) => setForm({ ...form, shift_date: e.target.value })} />
              <div className="grid gap-3 md:grid-cols-2">
                <Label>Start time</Label>
                <Input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
                <Label>End time</Label>
                <Input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
              </div>
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["scheduled", "worked", "absent", "cancelled", "late"].map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editing ? "Update shift" : "Create shift"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
