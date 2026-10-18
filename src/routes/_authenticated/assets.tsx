import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { listAssets, upsertAsset, deleteAsset } from "@/lib/operations.functions";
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
import { Plus, Trash2, Loader2, Package, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/assets")({
  head: () => ({
    meta: [
      { title: "Assets — AI Hotel OS" },
      {
        name: "description",
        content: "Hotel asset inventory: condition, warranty, and location tracking.",
      },
    ],
  }),
  component: AssetsPage,
});

const STATUSES = ["active", "in_repair", "retired", "lost"] as const;
const CONDITIONS = ["excellent", "good", "fair", "poor"] as const;

function AssetsPage() {
  const list = useServerFn(listAssets);
  const upsert = useServerFn(upsertAsset);
  const remove = useServerFn(deleteAsset);
  const qc = useQueryClient();

  const { data } = useQuery({ queryKey: ["assets"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [filter, setFilter] = useState<{ category?: string; status?: string }>({});

  const rows = (data ?? []) as any[];
  const filtered = rows.filter((r) => {
    if (filter.category && r.category !== filter.category) return false;
    if (filter.status && r.status !== filter.status) return false;
    return true;
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["assets"] });

  const saveMut = useMutation({
    mutationFn: () =>
      upsert({
        data: {
          id: editing?.id,
          name: form.name,
          category: form.category,
          location: form.location,
          room_id: form.room_id,
          serial_number: form.serial_number,
          purchase_date: form.purchase_date,
          purchase_cost: form.purchase_cost,
          warranty_expiry: form.warranty_expiry,
          status: form.status,
          condition: form.condition,
          notes: form.notes,
        },
      }),
    onSuccess: () => {
      toast.success(editing ? "Asset updated" : "Asset created");
      setOpen(false);
      setEditing(null);
      resetForm();
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not save asset"),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      toast.success("Asset deleted");
      refresh();
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not delete asset"),
  });

  const [form, setForm] = useState<any>({
    name: "",
    category: "",
    location: "",
    room_id: "",
    serial_number: "",
    purchase_date: "",
    purchase_cost: undefined,
    warranty_expiry: "",
    status: "active",
    condition: "good",
    notes: "",
  });
  const resetForm = () =>
    setForm({
      name: "",
      category: "",
      location: "",
      room_id: "",
      serial_number: "",
      purchase_date: "",
      purchase_cost: undefined,
      warranty_expiry: "",
      status: "active",
      condition: "good",
      notes: "",
    });

  const statusBadge = (s: string) => (
    <Badge
      variant={
        s === "active"
          ? "default"
          : s === "in_repair"
            ? "outline"
            : s === "lost"
              ? "destructive"
              : "secondary"
      }
      className="text-[11px] capitalize"
    >
      {s.replace("_", " ")}
    </Badge>
  );

  return (
    <div>
      <PageHeader
        title="Asset Inventory"
        description="Track hotel assets: condition, warranty, purchase cost, and room location."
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
              <Plus className="mr-2 h-4 w-4" /> New asset
            </Button>
          </>
        }
      />

      <div className="grid gap-2 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Package className="h-4 w-4" />
            <span className="font-medium">Filters</span>
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Input
              value={filter.category ?? ""}
              onChange={(e) => setFilter({ ...filter, category: e.target.value || undefined })}
              placeholder="e.g. HVAC"
            />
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
                    {s.replace("_", " ")}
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
              <span>Total assets</span>
              <span className="font-medium">{rows.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Active</span>
              <span className="font-medium text-muted-foreground">
                {rows.filter((r) => r.status === "active").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>In repair</span>
              <span className="font-medium text-primary">
                {rows.filter((r) => r.status === "in_repair").length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Lost</span>
              <span className="font-medium text-destructive">
                {rows.filter((r) => r.status === "lost").length}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Asset</TableHead>
              <TableHead className="text-center">Category</TableHead>
              <TableHead className="text-center">Condition</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Room</TableHead>
              <TableHead className="text-right">Warranty</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="text-sm font-medium">{r.name}</TableCell>
                <TableCell className="text-sm text-center">
                  <Badge variant="outline" className="text-[11px]">
                    {r.category}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-center">
                  <Badge variant="secondary" className="text-[11px]">
                    {r.condition}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-center">{statusBadge(r.status)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {r.rooms?.number ?? "—"}
                </TableCell>
                <TableCell className="text-right text-xs text-muted-foreground">
                  {r.warranty_expiry
                    ? new Date(r.warranty_expiry).toLocaleDateString("en-IN")
                    : "—"}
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
                      if (confirm(`Delete asset "${r.name}"?`)) delMut.mutate(r.id);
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
                  No assets match the filters.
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
            <DialogTitle>{editing ? "Edit asset" : "New asset"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. HVAC, TV, Minibar"
              />
            </div>
            <div>
              <Label>Location</Label>
              <Input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Room</Label>
                <Input
                  value={form.room_id}
                  onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  placeholder="room id"
                />
              </div>
              <div>
                <Label>Serial number</Label>
                <Input
                  value={form.serial_number}
                  onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Purchase date</Label>
                <Input
                  type="date"
                  value={form.purchase_date}
                  onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Warranty expiry</Label>
                <Input
                  type="date"
                  value={form.warranty_expiry}
                  onChange={(e) => setForm({ ...form, warranty_expiry: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Purchase cost</Label>
                <Input
                  type="number"
                  value={String(form.purchase_cost ?? "")}
                  onChange={(e) =>
                    setForm({ ...form, purchase_cost: Number(e.target.value) || undefined })
                  }
                />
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
                        {s.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Condition</Label>
              <Select
                value={form.condition}
                onValueChange={(v) => setForm({ ...form, condition: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONDITIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            <Button
              disabled={!form.name.trim() || !form.category.trim() || saveMut.isPending}
              onClick={() => saveMut.mutate()}
            >
              {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save asset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
