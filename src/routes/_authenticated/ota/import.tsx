import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  listOtaConnections, importOtaBookings,
} from "@/lib/ota.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Plus, Loader2, Upload, FileText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/ota/import")({
  head: () => ({
    meta: [
      { title: "Import OTA Bookings — AI Hotel OS" },
      { name: "description", content: "Manually import OTA bookings from a JSON or CSV export into a connected channel." },
    ],
  }),
  component: ImportPage,
});

function ImportPage() {
  const list = useServerFn(listOtaConnections);
  const importMut = useServerFn(importOtaBookings);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["ota-connections"], queryFn: () => list() });
  const [connectionId, setConnectionId] = useState("");
  const [payload, setPayload] = useState("");
  const [format, setFormat] = useState("json");

  const conns = (data ?? []) as any[];
  const refresh = () => qc.invalidateQueries({ queryKey: ["ota-connections"] });

  const mut = useMutation({
    mutationFn: () => importMut({ data: { connection_id: connectionId, payload } }),
    onSuccess: (r: any) => {
      toast.success(`Imported ${r.created ?? 0} booking(s) (${r.rows ?? 0} row(s))`);
      setPayload("");
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Import failed"),
  });

  return (
    <div>
      <PageHeader
        title="Import OTA Bookings"
        description="Paste a JSON array or CSV export of bookings from a channel to import them into AI Hotel OS."
        actions={
          <Button variant="outline" size="sm" asChild>
            <a href="/ota"><FileText className="mr-2 h-4 w-4" /> Back to channels</a>
          </Button>
        }
      />

      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Channel</TableHead><TableHead className="text-center">Status</TableHead>
            <TableHead className="text-center">Health</TableHead><TableHead className="text-right">Last sync</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {conns.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="text-sm font-medium">{c.label}</TableCell>
                <TableCell className="text-sm text-center"><Badge variant={c.status === "connected" ? "default" : "secondary"}>{c.status}</Badge></TableCell>
                <TableCell className="text-sm text-center"><Badge variant={c.health === "healthy" ? "default" : c.health === "degraded" ? "secondary" : "destructive"}>{c.health}</Badge></TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">{c.last_sync_at ?? "—"}</TableCell>
              </TableRow>
            ))}
            {conns.length === 0 && (
              <TableRow><TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">No connected channels. Connect a channel first.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="mt-8 rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Upload className="h-4 w-4" />
          <h2 className="font-medium">Paste booking data</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Channel</Label>
            <Select value={connectionId} onValueChange={setConnectionId}>
              <SelectTrigger><SelectValue placeholder="Select a channel" /></SelectTrigger>
              <SelectContent>
                {conns.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="json">JSON</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-4">
          <Label>Booking data (JSON array or CSV)</Label>
          <Textarea
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            rows={12}
            className="font-mono text-sm"
            placeholder={format === "json"
              ? '[{"external_booking_id":"EXT-1","guest_name":"Aarav Sharma","check_in":"2026-11-01","check_out":"2026-11-03","gross_amount":9400,"currency":"INR","external_room_code":"RT-1"}]'
              : 'external_booking_id,guest_name,guest_email,check_in,check_out,gross_amount,currency,external_room_code\nEXT-1,Aarav Sharma,aarav@example.com,2026-11-01,2026-11-03,9400,INR,RT-1'}
          />
        </div>
        <div className="mt-4 text-xs text-muted-foreground">
          Columns supported: external_booking_id, external_status, guest_name, guest_email, guest_phone, check_in, check_out, rooms_count, adults, children, external_room_code, gross_amount, currency.
        </div>
        <div className="mt-6 flex gap-3">
          <Button
            disabled={!connectionId || !payload.trim() || mut.isPending}
            onClick={() => mut.mutate()}
          >
            {mut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Import bookings
          </Button>
          <Button variant="outline" onClick={() => setPayload("")}>Discard</Button>
        </div>
      </div>
    </div>
  );
}
