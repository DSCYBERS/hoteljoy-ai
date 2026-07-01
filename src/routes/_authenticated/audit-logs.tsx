import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listAuditLogs } from "@/lib/audit.functions";
import { PageHeader } from "@/components/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/audit-logs")({
  component: AuditPage,
});

function AuditPage() {
  const fn = useServerFn(listAuditLogs);
  const [q, setQ] = useState("");
  const { data } = useQuery({ queryKey: ["audit"], queryFn: () => fn({ data: { limit: 200 } }) });
  const rows = (data ?? []).filter((r: any) =>
    !q || r.action.includes(q) || (r.entity_type ?? "").includes(q) || (r.entity_id ?? "").includes(q),
  );
  return (
    <div>
      <PageHeader title="Audit logs" description="Every sensitive action, logged." />
      <Input placeholder="Filter by action / entity…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-md" />
      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity</TableHead>
              <TableHead>Metadata</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">No logs.</TableCell></TableRow>
            )}
            {rows.map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="whitespace-nowrap text-xs">{format(new Date(r.created_at), "PP p")}</TableCell>
                <TableCell className="text-xs">{r.actor_email ?? r.actor_id?.slice(0, 8) ?? "system"}</TableCell>
                <TableCell><span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium">{r.action}</span></TableCell>
                <TableCell className="text-xs">{r.entity_type}{r.entity_id ? ` · ${r.entity_id.slice(0, 8)}` : ""}</TableCell>
                <TableCell className="max-w-md truncate text-xs text-muted-foreground">{JSON.stringify(r.metadata)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
