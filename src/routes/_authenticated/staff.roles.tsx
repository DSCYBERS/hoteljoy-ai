import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listPermissionMatrix, setRolePermission } from "@/lib/permissions.functions";
import { PageHeader } from "@/components/page-header";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { ROLES, roleLabel } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/staff/roles")({
  component: RolesPage,
});

function RolesPage() {
  const load = useServerFn(listPermissionMatrix);
  const setPerm = useServerFn(setRolePermission);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["perm-matrix"], queryFn: () => load() });

  const mut = useMutation({
    mutationFn: (v: any) => setPerm({ data: v }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["perm-matrix"] }); qc.invalidateQueries({ queryKey: ["me"] }); },
    onError: (e: any) => toast.error(e.message),
  });

  const has = (role: string, permId: string) =>
    !!data?.rolePermissions?.find((rp: any) => rp.role === role && rp.permission_id === permId);

  return (
    <div>
      <PageHeader title="Roles & Permissions" description="Super admins toggle fine-grained permissions per role. Super admin & hotel owner always have full access." />
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[240px]">Permission</TableHead>
              {ROLES.map((r) => <TableHead key={r} className="text-center whitespace-nowrap text-xs">{roleLabel(r)}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.permissions ?? []).map((p: any) => (
              <TableRow key={p.id}>
                <TableCell>
                  <div className="font-medium">{p.label}</div>
                  <div className="text-xs text-muted-foreground">{p.description}</div>
                </TableCell>
                {ROLES.map((role) => {
                  const locked = role === "super_admin" || role === "hotel_owner";
                  return (
                    <TableCell key={role} className="text-center">
                      <Switch
                        checked={locked || has(role, p.id)}
                        disabled={locked}
                        onCheckedChange={(v) => mut.mutate({ role, permissionId: p.id, enabled: v })}
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
