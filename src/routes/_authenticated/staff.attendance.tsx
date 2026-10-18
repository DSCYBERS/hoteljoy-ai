// Staff time attendance — clock in/out and timesheets (Phase 6).
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listAttendance,
  clockIn,
  clockOut,
  upsertAttendance,
} from "@/lib/staff-scheduling.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Plus, Clock, User, Calendar, LogOut, RefreshCw } from "lucide-react";
import { maxRoleRank, ROLE_RANK } from "@/lib/roles";
import { useMe } from "@/components/app-shell";

export const Route = createFileRoute("/_authenticated/staff/attendance")({
  head: () => ({
    meta: [
      { title: "Staff Attendance — AI Hotel OS" },
        { name: "description", content: "Clock in/out time tracking and staff timesheets." },
    ],
  }),
  component: AttendancePage,
});

function fmtTime(v: string | null) {
  if (!v) return "—";
  return v.slice(11, 16);
}

function fmtDate(v: string | null) {
  if (!v) return "—";
  return v.slice(0, 10);
}

const ATTENDANCE_STATUSES = ["present", "late", "absent", "partial", "missed_clock_out"] as const;

function AttendancePage() {
  const { data: me } = useMe();
  const myRank = maxRoleRank(me?.roles ?? []);
  const canManage = myRank >= ROLE_RANK.general_manager;
  const list = useServerFn(listAttendance);
  const ci = useServerFn(clockIn);
  const co = useServerFn(clockOut);
  const upsert = useServerFn(upsertAttendance);
  const qc = useQueryClient();

  const [from, setFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  const { data } = useQuery({
    queryKey: ["attendance", from, to],
    queryFn: () => list({ data: { from, to } }),
  });

  const rows = (data ?? []) as any[];
  const refreshed = () => qc.invalidateQueries({ queryKey: ["attendance", from, to] });

  const clockInMut = useMutation({
    mutationFn: () => ci({ data: {} }),
    onSuccess: () => { toast.success("Clocked in"); refreshed(); },
    onError: (e: any) => toast.error(e?.message ?? "Clock in failed"),
  });
  const clockOutMut = useMutation({
    mutationFn: (id: string) => co({ data: { attendanceId: id } }),
    onSuccess: () => { toast.success("Clocked out"); refreshed(); },
    onError: (e: any) => toast.error(e?.message ?? "Clock out failed"),
  });

  const saveMut = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          id: editing?.id,
          staffId: form.staff_id,
          clockIn: form.clock_in,
          clockOut: form.clock_out,
          breakMinutes: form.break_minutes,
          status: form.status,
          notes: form.notes,
        },
      }),
    onSuccess: () => { toast.success("Attendance saved"); setOpen(false); setEditing(null); resetForm(); refreshed(); },
    onError: (e: any) => toast.error(e?.message ?? "Could not save attendance"),
  });

  const [form, setForm] = useState<any>({
    staff_id: "",
    clock_in: "",
    clock_out: "",
    break_minutes: 0,
    status: "present",
    notes: "",
  });
  const resetForm = () => setForm({ staff_id: "", clock_in: "", clock_out: "", break_minutes: 0, status: "present", notes: "" });

const statusBadge = (s: string) => (
  <Badge variant={s === "present" ? "default" : s === "late" ? "secondary" : s === "absent" ? "destructive" : "outline"} className="text-[11px] capitalize">{s}</Badge>
);

  const latest = rows.length ? rows[rows.length - 1] : null;
  const latestUnclocked = latest && !latest.clock_out;

  return (
    <div>
      <PageHeader
        title="Staff Attendance"
        description="Clock in/out tracking and timesheets for staff."
        actions={
          <>
            <Button
              onClick={() => {
                setFrom(new Date().toISOString().slice(0, 10));
                setTo(new Date().toISOString().slice(0, 10));
                qc.invalidateQueries({ queryKey: ["attendance", from, to] });
              }}
            >
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            {latestUnclocked ? (
              <Button
                variant="destructive"
                onClick={() => clockOutMut.mutate(latest.id)}
              >
                <LogOut className="mr-2 h-4 w-4" /> Clock out latest
              </Button>
            ) : (
              <Button onClick={() => clockInMut.mutate()}>
                <Clock className="mr-2 h-4 w-4" /> Clock in
              </Button>
            )}
            {canManage && (
              <Button onClick={() => { setEditing(null); resetForm(); setOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" /> Add record
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-2 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span className="font-medium">Date range</span>
          </div>
          <div className="space-y-2">
            <Label>From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Label>To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <User className="h-4 w-4" />
            <span className="font-medium">Summary</span>
          </div>
          <div className="space-y-1 text-sm">
            <div className="text-muted-foreground">Total records</div>
            <div className="font-medium">{rows.length}</div>
            <div className="text-muted-foreground mt-2">Hours logged</div>
            <div className="font-medium">
              {rows.reduce((s, r) => s + Number(r.work_hours ?? 0), 0).toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border overflow-hidden mt-4 bg-card">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b">
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium">Staff</th>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium">Date</th>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium">Clock in</th>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium">Clock out</th>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium">Hours</th>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium">Status</th>
              <th className="border-b p-3 bg-muted/50 text-muted-foreground font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b hover:bg-muted/30">
                <td className="p-3 font-medium text-sm">{r.staff?.full_name || r.staff?.email || r.staff_id}</td>
                <td className="p-3 text-sm">{fmtDate(r.clock_in)}</td>
                <td className="p-3 text-sm font-mono">{fmtTime(r.clock_in)}</td>
                <td className="p-3 text-sm font-mono">{fmtTime(r.clock_out)}</td>
                <td className="p-3 text-sm font-mono">{Number(r.work_hours ?? 0).toFixed(2)}</td>
                <td className="p-3 text-sm">{statusBadge(r.status)}</td>
                <td className="p-3 text-right">
                  {canManage && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditing(r); setForm({ staff_id: r.staff_id, clock_in: r.clock_in, clock_out: r.clock_out, break_minutes: r.break_minutes ?? 0, status: r.status, notes: r.notes ?? "" }); setOpen(true); }}
                      className="text-xs text-primary underline decoration-[1px] decoration-dashed hover:opacity-80"
                    >
                      Edit
                    </button>
                  )}
                  {r.clock_out ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); clockOutMut.mutate(r.id); }}
                      className="text-xs text-destructive underline decoration-[1px] decoration-dashed hover:opacity-80"
                    >
                      Clock out
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground text-sm">No attendance records.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit attendance" : "Add attendance record"}</DialogTitle>
            <DialogDescription>Record clock times and status for a staff member.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); saveMut.mutate(); }}>
            <div className="space-y-3">
              <Label>Staff</Label>
              <Input value={form.staff_id} readOnly placeholder="select a record first" />
              <div className="grid gap-3 md:grid-cols-2">
                <Label>Clock in</Label>
                <Input type="datetime-local" value={form.clock_in} onChange={(e) => setForm({ ...form, clock_in: e.target.value })} />
                <Label>Clock out</Label>
                <Input type="datetime-local" value={form.clock_out} onChange={(e) => setForm({ ...form, clock_out: e.target.value })} />
              </div>
              <Label>Break (minutes)</Label>
              <Input type="number" value={form.break_minutes} onChange={(e) => setForm({ ...form, break_minutes: Number(e.target.value) || 0 })} />
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ATTENDANCE_STATUSES.map((s) => (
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
              <Button type="submit">{editing ? "Update record" : "Create record"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
