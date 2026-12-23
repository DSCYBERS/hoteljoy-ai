import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import {
  advanceKitchenOrderStatusFn,
  deleteMenuItemFn,
  getFnbMenuAdminFn,
  listRoomServiceOrdersAdminFn,
  toggleMenuItemAvailabilityFn,
  upsertMenuCategoryFn,
  upsertMenuItemFn,
  upsertPosOutletFn,
} from "@/lib/fnb-menu.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ChefHat, Clock, Pencil, Plus, Trash2, UtensilsCrossed } from "lucide-react";

export const Route = createFileRoute("/_authenticated/fnb/menu")({
  component: FnbMenuAdminPage,
});

const STATIONS = ["ROOM_SERVICE_PACK", "HOT_LINE", "PANTRY_COLD", "BAKERY", "BAR"] as const;

function FnbMenuAdminPage() {
  const qc = useQueryClient();
  const loadMenu = useServerFn(getFnbMenuAdminFn);
  const loadOrders = useServerFn(listRoomServiceOrdersAdminFn);
  const saveOutlet = useServerFn(upsertPosOutletFn);
  const saveCategory = useServerFn(upsertMenuCategoryFn);
  const saveItem = useServerFn(upsertMenuItemFn);
  const toggleAvail = useServerFn(toggleMenuItemAvailabilityFn);
  const deleteItem = useServerFn(deleteMenuItemFn);
  const advanceOrder = useServerFn(advanceKitchenOrderStatusFn);

  const { data: menuData, isLoading } = useQuery({ queryKey: ["fnb-menu-admin"], queryFn: () => loadMenu() });
  const { data: ordersData } = useQuery({
    queryKey: ["fnb-orders-admin"],
    queryFn: () => loadOrders(),
    refetchInterval: 8000,
  });

  const outlets = (menuData?.outlets ?? []) as any[];
  const categories = (menuData?.categories ?? []) as any[];
  const items = (menuData?.items ?? []) as any[];
  const orders = (ordersData?.orders ?? []) as any[];
  const currency = menuData?.property?.currency || "INR";

  const [catOpen, setCatOpen] = useState(false);
  const [catForm, setCatForm] = useState({ outlet_id: "", name: "", description: "", display_order: 0, available_from: "", available_to: "" });

  const [outletOpen, setOutletOpen] = useState(false);
  const [outletForm, setOutletForm] = useState({
    name: "",
    outlet_type: "RESTAURANT" as "RESTAURANT" | "BAR" | "CAFE" | "ROOM_SERVICE" | "BANQUET",
    description: "",
    gst_pct: "5",
    service_charge_pct: "0",
    hsn_sac: "996331",
    room_service_enabled: true,
  });

  const [itemOpen, setItemOpen] = useState(false);
  const [itemForm, setItemForm] = useState({
    id: "" as string | undefined,
    category_id: "",
    name: "",
    description: "",
    price: "299",
    tax_rate_pct: "",
    dietary_tags: "Veg",
    prep_time_minutes: "20",
    kitchen_station: "ROOM_SERVICE_PACK" as (typeof STATIONS)[number],
    hsn_code: "996331",
    is_featured: false,
    is_available: true,
    modifiers_text: "",
  });

  const catMut = useMutation({
    mutationFn: () =>
      saveCategory({
        data: {
          outlet_id: catForm.outlet_id || outlets[0]?.id,
          name: catForm.name,
          description: catForm.description || null,
          display_order: Number(catForm.display_order || 0),
          available_from: catForm.available_from || null,
          available_to: catForm.available_to || null,
          is_active: true,
        },
      }),
    onSuccess: () => {
      toast.success("Menu category saved");
      setCatOpen(false);
      setCatForm({ outlet_id: "", name: "", description: "", display_order: 0, available_from: "", available_to: "" });
      qc.invalidateQueries({ queryKey: ["fnb-menu-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const itemMut = useMutation({
    mutationFn: () => {
      const modifiers_schema = itemForm.modifiers_text
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((entry) => {
          const [name, priceStr] = entry.split(":");
          return { name: name.trim(), extra_price: Number(priceStr || 0) };
        });
      return saveItem({
        data: {
          id: itemForm.id || undefined,
          category_id: itemForm.category_id || categories[0]?.id,
          name: itemForm.name,
          description: itemForm.description || null,
          price: Number(itemForm.price || 0),
          tax_rate_pct: itemForm.tax_rate_pct ? Number(itemForm.tax_rate_pct) : null,
          dietary_tags: itemForm.dietary_tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          prep_time_minutes: Number(itemForm.prep_time_minutes || 20),
          kitchen_station: itemForm.kitchen_station,
          hsn_code: itemForm.hsn_code || "996331",
          is_featured: itemForm.is_featured,
          is_available: itemForm.is_available,
          modifiers_schema,
        },
      });
    },
    onSuccess: () => {
      toast.success("Menu item saved");
      setItemOpen(false);
      qc.invalidateQueries({ queryKey: ["fnb-menu-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const availMut = useMutation({
    mutationFn: (d: { id: string; is_available: boolean }) => toggleAvail({ data: d }),
    onSuccess: () => {
      toast.success("Availability updated");
      qc.invalidateQueries({ queryKey: ["fnb-menu-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: (id: string) => deleteItem({ data: { id } }),
    onSuccess: () => {
      toast.success("Item deleted");
      qc.invalidateQueries({ queryKey: ["fnb-menu-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const outletMut = useMutation({
    mutationFn: (payload: any) => saveOutlet({ data: payload }),
    onSuccess: () => {
      toast.success("Outlet saved");
      setOutletOpen(false);
      setOutletForm({
        name: "",
        outlet_type: "RESTAURANT",
        description: "",
        gst_pct: "5",
        service_charge_pct: "0",
        hsn_sac: "996331",
        room_service_enabled: true,
      });
      qc.invalidateQueries({ queryKey: ["fnb-menu-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const orderMut = useMutation({
    mutationFn: (d: { orderId: string; orderStatus: any }) => advanceOrder({ data: d }),
    onSuccess: () => {
      toast.success("Order status updated");
      qc.invalidateQueries({ queryKey: ["fnb-orders-admin"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  function openEditItem(it: any) {
    const mods = Array.isArray(it.modifiers_schema)
      ? it.modifiers_schema
          .map((m: any) => `${m.name}:${(Number(m.extra_price_cents || 0) / 100).toString()}`)
          .join(", ")
      : "";
    setItemForm({
      id: it.id,
      category_id: it.category_id,
      name: it.name || "",
      description: it.description || "",
      price: (Number(it.base_price_cents || 0) / 100).toFixed(2),
      tax_rate_pct: it.tax_rate_pct != null ? String(it.tax_rate_pct) : "",
      dietary_tags: Array.isArray(it.dietary_tags) ? it.dietary_tags.join(", ") : "",
      prep_time_minutes: String(it.prep_time_minutes || 20),
      kitchen_station: it.kitchen_station || "ROOM_SERVICE_PACK",
      hsn_code: it.hsn_code || "996331",
      is_featured: Boolean(it.is_featured),
      is_available: it.is_available !== false,
      modifiers_text: mods,
    });
    setItemOpen(true);
  }

  function openNewItem(categoryId?: string) {
    setItemForm({
      id: undefined,
      category_id: categoryId || categories[0]?.id || "",
      name: "",
      description: "",
      price: "299",
      tax_rate_pct: "",
      dietary_tags: "Veg",
      prep_time_minutes: "20",
      kitchen_station: "ROOM_SERVICE_PACK",
      hsn_code: "996331",
      is_featured: false,
      is_available: true,
      modifiers_text: "",
    });
    setItemOpen(true);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="In-Room Dining Menu & Kitchen Queue"
        description="Configure digital menus shown on Room QR scans and track live room-service kitchen orders."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setCatOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Category
            </Button>
            <Button disabled={categories.length === 0} onClick={() => openNewItem()}>
              <Plus className="mr-1.5 h-4 w-4" /> Add Menu Item
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="menu" className="space-y-4">
        <TabsList>
          <TabsTrigger value="menu">
            <UtensilsCrossed className="mr-1.5 h-3.5 w-3.5" /> Menu Builder ({items.length})
          </TabsTrigger>
          <TabsTrigger value="orders">
            <ChefHat className="mr-1.5 h-3.5 w-3.5" /> Live Room Service KDS ({orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.order_status)).length})
          </TabsTrigger>
          <TabsTrigger value="outlets">Outlets & Tax ({outlets.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="menu" className="space-y-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading menu…</p>
          ) : categories.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="font-medium">No menu categories yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Create your first category (e.g., Breakfast, Starters, Beverages) so guests can order via Room QR.</p>
                <Button className="mt-4" onClick={() => setCatOpen(true)}>
                  <Plus className="mr-1.5 h-4 w-4" /> Create First Category
                </Button>
              </CardContent>
            </Card>
          ) : (
            categories.map((cat) => {
              const catItems = items.filter((i) => i.category_id === cat.id);
              return (
                <Card key={cat.id}>
                  <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <div>
                      <CardTitle className="text-base">{cat.name}</CardTitle>
                      <CardDescription className="text-xs">
                        {cat.description || "Visible on Room QR portal"}
                        {cat.available_from && cat.available_to ? ` · ${cat.available_from}–${cat.available_to}` : ""}
                      </CardDescription>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => openNewItem(cat.id)}>
                      <Plus className="mr-1 h-3.5 w-3.5" /> Item
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {catItems.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No items in this category yet.</p>
                    ) : (
                      catItems.map((it) => (
                        <div key={it.id} className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-sm">{it.name}</span>
                              <span className="font-mono text-xs font-semibold text-primary">
                                {currency} {(Number(it.base_price_cents) / 100).toFixed(2)}
                              </span>
                              {(it.dietary_tags ?? []).map((tag: string) => (
                                <Badge key={tag} variant="outline" className="text-[10px]">{tag}</Badge>
                              ))}
                              <Badge variant="secondary" className="text-[10px]">{it.kitchen_station}</Badge>
                            </div>
                            {it.description && <p className="text-xs text-muted-foreground">{it.description}</p>}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 text-xs">
                              <span className={it.is_available ? "text-emerald-600" : "text-muted-foreground"}>
                                {it.is_available ? "Available" : "Sold Out"}
                              </span>
                              <Switch
                                checked={it.is_available}
                                onCheckedChange={(checked) => availMut.mutate({ id: it.id, is_available: checked })}
                              />
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Edit ${it.name}`}
                              onClick={() => openEditItem(it)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              aria-label={`Delete ${it.name}`}
                              onClick={() => delMut.mutate(it.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="orders" className="space-y-3">
          {orders.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                No room-service QR orders yet. Orders placed by guests will appear here live.
              </CardContent>
            </Card>
          ) : (
            orders.map((o) => (
              <Card key={o.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{o.order_number}</span>
                      <Badge>Room {o.room_number}</Badge>
                      <Badge variant="outline">{o.order_status.replace(/_/g, " ")}</Badge>
                      <Badge variant="secondary">{o.payment_status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {o.guest_name} · {o.lines.map((l: any) => `${l.quantity}x ${l.item_name}`).join(", ")}
                    </p>
                    {o.delivery_instructions && (
                      <p className="text-xs text-amber-600">Note: {o.delivery_instructions}</p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> {new Date(o.created_at).toLocaleString()} · Total: {currency}{" "}
                      {(Number(o.total_cents) / 100).toFixed(2)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {o.order_status === "SENT_TO_KITCHEN" && (
                      <Button size="sm" onClick={() => orderMut.mutate({ orderId: o.id, orderStatus: "PREPARING" })}>
                        Start Preparing
                      </Button>
                    )}
                    {o.order_status === "PREPARING" && (
                      <Button size="sm" onClick={() => orderMut.mutate({ orderId: o.id, orderStatus: "READY" })}>
                        Mark Ready
                      </Button>
                    )}
                    {o.order_status === "READY" && (
                      <Button size="sm" onClick={() => orderMut.mutate({ orderId: o.id, orderStatus: "OUT_FOR_DELIVERY" })}>
                        Out for Delivery
                      </Button>
                    )}
                    {o.order_status === "OUT_FOR_DELIVERY" && (
                      <Button size="sm" onClick={() => orderMut.mutate({ orderId: o.id, orderStatus: "DELIVERED" })}>
                        Mark Delivered
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="outlets" className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setOutletOpen(true)}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Outlet
            </Button>
          </div>
          {outlets.map((o) => (
            <Card key={o.id}>
              <CardContent className="flex items-center justify-between p-4 text-sm">
                <div>
                  <div className="font-semibold">{o.name} ({o.outlet_type})</div>
                  <div className="text-xs text-muted-foreground">
                    GST {o.gst_pct}% · Service Charge {o.service_charge_pct}% · SAC {o.hsn_sac}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={outletMut.isPending}
                  onClick={() =>
                    outletMut.mutate({
                      id: o.id,
                      name: o.name,
                      outlet_type: o.outlet_type,
                      room_service_enabled: !o.room_service_enabled,
                      gst_pct: Number(o.gst_pct),
                      service_charge_pct: Number(o.service_charge_pct),
                      hsn_sac: o.hsn_sac,
                      is_active: o.is_active,
                    })
                  }
                >
                  {o.room_service_enabled ? "QR Ordering: Enabled" : "QR Ordering: Paused"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Add Category Dialog */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Menu Category</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Category Name</Label>
              <Input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="e.g. All-Day Dining" />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Available From (optional)</Label><Input type="time" value={catForm.available_from} onChange={(e) => setCatForm({ ...catForm, available_from: e.target.value })} /></div>
              <div><Label>Available To (optional)</Label><Input type="time" value={catForm.available_to} onChange={(e) => setCatForm({ ...catForm, available_to: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatOpen(false)}>Cancel</Button>
            <Button disabled={!catForm.name.trim() || catMut.isPending} onClick={() => catMut.mutate()}>Save Category</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Outlet Dialog */}
      <Dialog open={outletOpen} onOpenChange={setOutletOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add F&amp;B Outlet</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Outlet Name</Label>
              <Input value={outletForm.name} onChange={(e) => setOutletForm({ ...outletForm, name: e.target.value })} placeholder="e.g. Rooftop Lounge" />
            </div>
            <div>
              <Label>Outlet Type</Label>
              <Select value={outletForm.outlet_type} onValueChange={(v) => setOutletForm({ ...outletForm, outlet_type: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["ROOM_SERVICE", "RESTAURANT", "CAFE", "BAR", "BANQUET"].map((t) => (
                    <SelectItem key={t} value={t}>{t.replace("_", " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>GST %</Label><Input type="number" min="0" max="28" value={outletForm.gst_pct} onChange={(e) => setOutletForm({ ...outletForm, gst_pct: e.target.value })} /></div>
              <div><Label>Service Chg %</Label><Input type="number" min="0" max="25" value={outletForm.service_charge_pct} onChange={(e) => setOutletForm({ ...outletForm, service_charge_pct: e.target.value })} /></div>
              <div><Label>HSN/SAC</Label><Input value={outletForm.hsn_sac} onChange={(e) => setOutletForm({ ...outletForm, hsn_sac: e.target.value })} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOutletOpen(false)}>Cancel</Button>
            <Button
              disabled={!outletForm.name.trim() || outletMut.isPending}
              onClick={() =>
                outletMut.mutate({
                  name: outletForm.name.trim(),
                  outlet_type: outletForm.outlet_type,
                  description: outletForm.description || null,
                  gst_pct: Number(outletForm.gst_pct || 5),
                  service_charge_pct: Number(outletForm.service_charge_pct || 0),
                  hsn_sac: outletForm.hsn_sac || "996331",
                  room_service_enabled: outletForm.room_service_enabled,
                  is_active: true,
                })
              }
            >
              Save Outlet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Item Dialog */}
      <Dialog open={itemOpen} onOpenChange={setItemOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{itemForm.id ? "Edit Menu Item" : "Add Menu Item"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={itemForm.category_id} onValueChange={(v) => setItemForm({ ...itemForm, category_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Item Name</Label><Input value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} placeholder="e.g. Masala Dosa Platter" /></div>
            <div><Label>Description</Label><Textarea value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} rows={2} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Price ({currency})</Label><Input type="number" min="0" step="0.01" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} /></div>
              <div><Label>Prep Mins</Label><Input type="number" min="1" value={itemForm.prep_time_minutes} onChange={(e) => setItemForm({ ...itemForm, prep_time_minutes: e.target.value })} /></div>
              <div><Label>GST Override %</Label><Input type="number" min="0" value={itemForm.tax_rate_pct} onChange={(e) => setItemForm({ ...itemForm, tax_rate_pct: e.target.value })} placeholder="5" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Dietary Tags (comma-separated)</Label><Input value={itemForm.dietary_tags} onChange={(e) => setItemForm({ ...itemForm, dietary_tags: e.target.value })} /></div>
              <div>
                <Label>Kitchen Station</Label>
                <Select value={itemForm.kitchen_station} onValueChange={(v) => setItemForm({ ...itemForm, kitchen_station: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATIONS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Optional Modifiers (`Name:ExtraPrice`, comma-separated)</Label>
              <Input value={itemForm.modifiers_text} onChange={(e) => setItemForm({ ...itemForm, modifiers_text: e.target.value })} placeholder="Extra Cheese:50, Gluten-Free Bread:80" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setItemOpen(false)}>Cancel</Button>
            <Button disabled={!itemForm.name.trim() || itemMut.isPending} onClick={() => itemMut.mutate()}>Save Item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
