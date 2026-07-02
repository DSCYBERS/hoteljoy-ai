import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listStaff, inviteStaff, updateStaff, assignRole, revokeRole } from "@/lib/staff.functions";
import { PageHeader } from "@/components/page-header";
import { RoleBadge } from "@/components/role-badge";
import { useMe } from "@/components/app-shell";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";
import { ROLES, ROLE_RANK, roleLabel, maxRoleRank, type Role } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/staff/")({
  component: StaffPage,
});

function StaffPage() {
  const list = useServerFn(listStaff);
  const invite = useServerFn(inviteStaff);
  const update = useServerFn(updateStaff);
  const grant = useServerFn(assignRole);
  const revoke = useServerFn(revokeRole);
  const qc = useQueryClient();
  const { data: me } = useMe();
  const myRank = maxRoleRank(me?.roles ?? []);
  const canManage = myRank >= ROLE_RANK.general_manager;
  // roles the current user is allowed to grant (must be strictly below their max rank)
  const grantableRoles = ROLES.filter((r) => ROLE_RANK[r] < myRank);

  const { data: staff } = useQuery({ queryKey: ["staff"], queryFn: () => list() });
  const [q, setQ] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [tempPass, setTempPass] = useState<{ email: string; password: string } | null>(null);

  const filtered = (staff ?? []).filter((s: any) => {
    const t = q.toLowerCase();
    return !t || s.full_name?.toLowerCase().includes(t) || s.email?.toLowerCase().includes(t) || s.department?.toLowerCase().includes(t);
  });

  const inviteMut = useMutation({
    mutationFn: (d: any) => invite({ data: d }),
    onSuccess: (r, vars) => {
      toast.success("Staff invited");
      setTempPass({ email: vars.email, password: r.tempPassword });
      setInviteOpen(false);
      qc.invalidateQueries({ queryKey: ["staff"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const grantMut = useMutation({
    mutationFn: (v: { userId: string; role: Role }) => grant({ data: v }),
    onSuccess: () => { toast.success("Role granted"); qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const revokeMut = useMutation({
    mutationFn: (v: { userId: string; role: Role }) => revoke({ data: v }),
    onSuccess: () => { toast.success("Role revoked"); qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: (e: any) => toast.error(e.message),
  });
  const statusMut = useMutation({
    mutationFn: (v: { id: string; status: any }) => update({ data: v }),
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["staff"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Staff"
        description="Manage your team, roles and access."
        actions={canManage ? (
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Invite staff</Button>
            </DialogTrigger>
            <InviteDialog grantableRoles={grantableRoles} onSubmit={(d) => inviteMut.mutate(d)} loading={inviteMut.isPending} />
          </Dialog>
        ) : null}
      />

      <div className="mb-4 flex items-center gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, department…" className="pl-9" />
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">No staff yet.</TableCell></TableRow>
            )}
            {filtered.map((s: any) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.full_name || "—"}</TableCell>
                <TableCell className="text-muted-foreground">{s.email || "—"}</TableCell>
                <TableCell>{s.department || "—"}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {s.roles?.map((r: string) => (
                      <div key={r} className="flex items-center gap-1">
                        <RoleBadge role={r} />
                        {canManage && s.id !== me?.userId && (
                          <button className="text-xs text-muted-foreground hover:text-destructive"
                            onClick={() => revokeMut.mutate({ userId: s.id, role: r as Role })}>×</button>
                        )}
                      </div>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="capitalize">{s.status}</TableCell>
                {canManage && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Select onValueChange={(r) => grantMut.mutate({ userId: s.id, role: r as Role })}>
                        <SelectTrigger className="h-8 w-40"><SelectValue placeholder="Add role" /></SelectTrigger>
                        <SelectContent>
                          {grantableRoles.filter((r) => !s.roles?.includes(r)).map((r) => (
                            <SelectItem key={r} value={r}>{roleLabel(r)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button size="sm" variant="ghost"
                        onClick={() => statusMut.mutate({ id: s.id, status: s.status === "active" ? "inactive" : "active" })}>
                        {s.status === "active" ? "Deactivate" : "Activate"}
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!tempPass} onOpenChange={(o) => !o && setTempPass(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Temporary password</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Share this one-time password with {tempPass?.email}. They should change it after signing in.</p>
            <div className="rounded-md border bg-muted p-3 font-mono text-sm">{tempPass?.password}</div>
          </div>
          <DialogFooter><Button onClick={() => setTempPass(null)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InviteDialog({ grantableRoles, onSubmit, loading }: { grantableRoles: Role[]; onSubmit: (d: any) => void; loading: boolean }) {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<Role>(grantableRoles[grantableRoles.length - 1] ?? "housekeeping");
  const [department, setDepartment] = useState("");

  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Invite a staff member</DialogTitle></DialogHeader>
      <form
        onSubmit={(e) => { e.preventDefault(); onSubmit({ email, fullName, role, department: department || undefined }); }}
        className="space-y-3"
      >
        <div><Label>Full name</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} /></div>
        <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><Label>Department</Label><Input value={department} onChange={(e) => setDepartment(e.target.value)} maxLength={80} /></div>
        <div>
          <Label>Role</Label>
          <Select value={role} onValueChange={(v) => setRole(v as Role)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {grantableRoles.map((r) => (
                <SelectItem key={r} value={r}>{roleLabel(r)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button type="submit" disabled={loading}>{loading ? "Inviting…" : "Create account"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
