import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Bot,
  CheckCircle2,
  Compass,
  Copy,
  DoorOpen,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Minus,
  Navigation,
  Plus,
  Receipt,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  UserCheck,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";

export const Route = createFileRoute("/r/$qrToken")({
  head: () => ({
    meta: [
      { title: "Room Guest Portal — AI Hotel OS" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  ssr: false,
  component: RoomQrGuestPortal,
});

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "ar", label: "العربية" },
  { code: "ja", label: "日本語" },
];

type CartLine = {
  item: any;
  quantity: number;
  modifiers: string[];
  specialInstructions: string;
};

async function apiJson(url: string, init?: RequestInit) {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "content-type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(payload?.error || `Request failed (${res.status})`);
  return payload;
}

function RoomQrGuestPortal() {
  const { qrToken } = Route.useParams();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState("home");
  const [verifier, setVerifier] = useState("");
  const [language, setLanguage] = useState("en");
  const [showWifiPass, setShowWifiPass] = useState(false);

  // Dining cart state
  const [menuSearch, setMenuSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMode, setPaymentMode] = useState<"ROOM_CHARGE" | "PAY_NOW_UPI" | "PAY_NOW_CARD">("ROOM_CHARGE");
  const [deliveryNote, setDeliveryNote] = useState("");

  // Explore nearby state
  const [placeCat, setPlaceCat] = useState("ALL");
  const [maxDistMeters, setMaxDistMeters] = useState<number>(0);

  // Custom request & chat state
  const [reqTitle, setReqTitle] = useState("");
  const [reqDesc, setReqDesc] = useState("");
  const [chatInput, setChatInput] = useState("");

  // Checkout review state
  const [rating, setRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["room-qr-portal", qrToken],
    queryFn: () => apiJson(`/api/room-qr/preview?code=${encodeURIComponent(qrToken)}`),
    refetchInterval: (q) => (q.state.data?.verified ? 5000 : false),
    retry: false,
  });

  const preview = data?.preview;
  const verified = Boolean(data?.verified);
  const portal = data?.portal;
  const property = preview?.property;
  const room = preview?.room;
  const currency = property?.currency || "INR";

  const verifyMut = useMutation({
    mutationFn: () =>
      apiJson("/api/room-qr/verify", {
        method: "POST",
        body: JSON.stringify({ code: qrToken, verifier, language }),
      }),
    onSuccess: (res) => {
      toast.success(`Welcome, ${res.guestName}! Room ${res.roomNumber} unlocked.`);
      setVerifier("");
      qc.invalidateQueries({ queryKey: ["room-qr-portal", qrToken] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const orderMut = useMutation({
    mutationFn: () =>
      apiJson("/api/room-qr/order", {
        method: "POST",
        body: JSON.stringify({
          items: cart.map((c) => ({
            itemId: c.item.id,
            quantity: c.quantity,
            modifiers: c.modifiers,
            specialInstructions: c.specialInstructions || undefined,
          })),
          paymentMode,
          deliveryInstructions: deliveryNote || undefined,
          idempotencyKey: `qr_${qrToken}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        }),
      }),
    onSuccess: (res) => {
      toast.success(`Order ${res.order.order_number} sent to kitchen!`);
      setCart([]);
      setDeliveryNote("");
      setActiveTab("home");
      qc.invalidateQueries({ queryKey: ["room-qr-portal", qrToken] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const reqMut = useMutation({
    mutationFn: (payload: { title: string; description?: string; category?: string }) =>
      apiJson("/api/room-qr/request", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: (res) => {
      toast.success(`Request routed to ${res.request.department.replace(/_/g, " ")}`);
      setReqTitle("");
      setReqDesc("");
      qc.invalidateQueries({ queryKey: ["room-qr-portal", qrToken] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const chatMut = useMutation({
    mutationFn: (content: string) =>
      apiJson("/api/room-qr/chat", {
        method: "POST",
        body: JSON.stringify({ content, language }),
      }),
    onSuccess: () => {
      setChatInput("");
      qc.invalidateQueries({ queryKey: ["room-qr-portal", qrToken] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const checkoutMut = useMutation({
    mutationFn: () =>
      apiJson("/api/room-qr/checkout", {
        method: "POST",
        body: JSON.stringify({ overallRating: rating, comment: reviewComment || undefined }),
      }),
    onSuccess: (res) => {
      toast.success(
        res.balanceCents > 0
          ? "Checkout request noted — please settle remaining folio balance with Front Desk."
          : "Express digital checkout submitted! Thank you for staying with us.",
      );
      qc.invalidateQueries({ queryKey: ["room-qr-portal", qrToken] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const logoutMut = useMutation({
    mutationFn: () => apiJson("/api/room-qr/logout", { method: "POST" }),
    onSuccess: () => {
      toast.info("Room session locked");
      qc.invalidateQueries({ queryKey: ["room-qr-portal", qrToken] });
    },
  });

  const categories = (preview?.menu?.categories ?? []) as any[];
  const items = useMemo(() => (preview?.menu?.items ?? []) as any[], [preview?.menu?.items]);
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (selectedCategory !== "all" && it.category_id !== selectedCategory) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        if (!it.name.toLowerCase().includes(q) && !(it.description || "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, menuSearch]);

  const nearby = useMemo(() => (preview?.nearbyAttractions ?? []) as any[], [preview?.nearbyAttractions]);
  const filteredNearby = useMemo(() => {
    return nearby.filter((p) => {
      if (placeCat !== "ALL" && p.category !== placeCat) return false;
      if (maxDistMeters > 0 && Number(p.distance_meters) > maxDistMeters) return false;
      return true;
    });
  }, [nearby, placeCat, maxDistMeters]);

  const cartSubtotalCents = cart.reduce((s, c) => s + Number(c.item.base_price_cents) * c.quantity, 0);

  function addToCart(item: any) {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { item, quantity: 1, modifiers: [], specialInstructions: "" }];
    });
    toast.success(`Added ${item.name}`);
  }

  function updateCartQty(itemId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === itemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0),
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <span>Opening your room concierge…</span>
        </div>
      </div>
    );
  }

  if (error || !preview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <Card className="max-w-md text-center">
          <CardHeader>
            <CardTitle>Room QR Unavailable</CardTitle>
            <CardDescription>{(error as Error)?.message || "This room QR code could not be verified."}</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Please dial Front Desk or visit reception for an updated room QR card.
          </CardContent>
        </Card>
      </div>
    );
  }

  const primaryColor = property?.branding?.primaryColor || "#102923";

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="mx-auto flex min-h-screen max-w-md flex-col border-x bg-background shadow-xl">
        {/* Property Branded Header */}
        <header style={{ backgroundColor: primaryColor }} className="px-4 py-4 text-white shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/75">{property?.name}</p>
              <h1 className="text-lg font-bold">
                Room {room?.number} {room?.roomType ? `· ${room.roomType}` : ""}
              </h1>
              {verified && portal?.guest ? (
                <p className="mt-0.5 text-xs text-emerald-200">
                  {portal.guest.guestName} · Stay until {portal.guest.checkOut}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-white/80">
                  {preview.hasActiveStay ? "Verify stay to unlock Wi-Fi, ordering & chat" : "Public property preview"}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-md bg-white/15 px-2 py-1 text-xs text-white focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="text-slate-900">
                    {l.label}
                  </option>
                ))}
              </select>
              {verified && (
                <button
                  type="button"
                  aria-label="Lock room session"
                  onClick={() => logoutMut.mutate()}
                  className="rounded-md bg-white/15 p-1.5 hover:bg-white/25"
                >
                  <Lock className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Verification Gate Banner when not verified */}
        {!verified && (
          <div className="border-b bg-amber-50/70 p-4 dark:bg-amber-950/20">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              <span>Unlock Your Room Services</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Enter your <strong>Last Name</strong>, <strong>Booking Reference</strong>, or <strong>4-digit Room PIN</strong> from check-in to view Wi-Fi password, order food, message staff, or view your folio.
            </p>
            <form
              className="mt-2.5 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (verifier.trim()) verifyMut.mutate();
              }}
            >
              <Input
                value={verifier}
                onChange={(e) => setVerifier(e.target.value)}
                placeholder="Last name, booking ref, or PIN…"
                className="h-9 bg-background text-sm"
              />
              <Button type="submit" size="sm" disabled={!verifier.trim() || verifyMut.isPending}>
                {verifyMut.isPending ? "Checking…" : "Unlock"}
              </Button>
            </form>
          </div>
        )}

        {/* Main Content Tabs */}
        <main className="flex-1 p-4 pb-24">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-5 p-1">
              <TabsTrigger value="home" className="flex-col gap-0.5 py-1.5 text-[10px]">
                <Home className="h-3.5 w-3.5" /> Home
              </TabsTrigger>
              <TabsTrigger value="dining" className="flex-col gap-0.5 py-1.5 text-[10px]">
                <UtensilsCrossed className="h-3.5 w-3.5" /> Menu
              </TabsTrigger>
              <TabsTrigger value="explore" className="flex-col gap-0.5 py-1.5 text-[10px]">
                <Compass className="h-3.5 w-3.5" /> Explore
              </TabsTrigger>
              <TabsTrigger value="chat" className="flex-col gap-0.5 py-1.5 text-[10px]">
                <MessageSquare className="h-3.5 w-3.5" /> Concierge
              </TabsTrigger>
              <TabsTrigger value="stay" className="flex-col gap-0.5 py-1.5 text-[10px]">
                <Receipt className="h-3.5 w-3.5" /> Stay
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: HOME (Wi-Fi + Live Status + Shortcuts) */}
            <TabsContent value="home" className="space-y-4">
              {/* Wi-Fi Access Card */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <Wifi className="h-4 w-4 text-primary" /> Room Wi-Fi Access
                    </span>
                    {portal?.wifi?.bandwidth_mbps && (
                      <Badge variant="outline" className="text-[10px]">{portal.wifi.bandwidth_mbps} Mbps</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {!verified ? (
                    <p className="text-muted-foreground">Verify your stay above to reveal the Wi-Fi password and one-scan Wi-Fi QR code.</p>
                  ) : !portal?.wifi ? (
                    <p className="text-muted-foreground">No Wi-Fi profile configured yet. Message Front Desk on the Concierge tab.</p>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-lg bg-muted/50 p-2.5">
                        <div>
                          <div className="text-[11px] text-muted-foreground">Network (SSID)</div>
                          <div className="font-semibold text-sm">{portal.wifi.ssid}</div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard?.writeText(portal.wifi.ssid);
                            toast.success("Copied Wi-Fi name");
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {portal.wifi.password && (
                        <div className="flex items-center justify-between rounded-lg bg-muted/50 p-2.5">
                          <div>
                            <div className="text-[11px] text-muted-foreground">Password</div>
                            <div className="font-mono font-semibold text-sm">
                              {showWifiPass ? portal.wifi.password : "••••••••••••"}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" onClick={() => setShowWifiPass((s) => !s)}>
                              {showWifiPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                navigator.clipboard?.writeText(portal.wifi.password);
                                toast.success("Copied Wi-Fi password");
                              }}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      )}

                      {portal.wifi.qrDataUrl && (
                        <div className="flex items-center gap-3 rounded-lg border p-2.5">
                          <img src={portal.wifi.qrDataUrl} alt="Wi-Fi Auto-Connect QR" className="h-16 w-16 rounded bg-white p-1" />
                          <div className="text-[11px] text-muted-foreground">
                            <div className="font-medium text-foreground">Scan with another device camera</div>
                            <div>Instant WPA join QR ({portal.wifi.security_type}).</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" onClick={() => setActiveTab("dining")}>
                  <UtensilsCrossed className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold">Order In-Room Food</span>
                  <span className="text-[10px] text-muted-foreground">{items.length} items available</span>
                </Button>
                <Button variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" onClick={() => setActiveTab("explore")}>
                  <Compass className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold">Explore Nearby</span>
                  <span className="text-[10px] text-muted-foreground">{nearby.length} verified places</span>
                </Button>
                <Button variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" onClick={() => setActiveTab("chat")}>
                  <MessageSquare className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold">Custom Request & Chat</span>
                  <span className="text-[10px] text-muted-foreground">AI & live Front Desk</span>
                </Button>
                <Button variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" onClick={() => setActiveTab("stay")}>
                  <DoorOpen className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold">Facilities & Bill</span>
                  <span className="text-[10px] text-muted-foreground">Folio & digital checkout</span>
                </Button>
              </div>

              {/* Active Orders & Requests */}
              {verified && (portal?.orders?.length > 0 || portal?.requests?.length > 0) && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Live Room Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    {(portal?.orders ?? []).slice(0, 4).map((o: any) => (
                      <div key={o.id} className="flex items-center justify-between rounded-lg border p-2.5">
                        <div>
                          <div className="font-semibold">{o.order_number}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {o.lines?.map((l: any) => `${l.quantity}x ${l.item_name}`).join(", ")}
                          </div>
                        </div>
                        <Badge>{o.order_status.replace(/_/g, " ")}</Badge>
                      </div>
                    ))}
                    {(portal?.requests ?? []).slice(0, 4).map((r: any) => (
                      <div key={r.id} className="flex items-center justify-between rounded-lg border p-2.5">
                        <div>
                          <div className="font-semibold">{r.title}</div>
                          <div className="text-[11px] text-muted-foreground">Assigned: {r.department.replace(/_/g, " ")}</div>
                        </div>
                        <Badge variant="outline">{r.status}</Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* TAB 2: IN-ROOM DINING MENU */}
            <TabsContent value="dining" className="space-y-3">
              <Input
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dishes, drinks…"
                className="h-9 text-sm"
              />
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                <Button size="sm" variant={selectedCategory === "all" ? "default" : "outline"} onClick={() => setSelectedCategory("all")}>
                  All
                </Button>
                {categories.map((c) => (
                  <Button
                    key={c.id}
                    size="sm"
                    variant={selectedCategory === c.id ? "default" : "outline"}
                    onClick={() => setSelectedCategory(c.id)}
                  >
                    {c.name}
                  </Button>
                ))}
              </div>

              {filteredItems.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center text-xs text-muted-foreground">
                    No menu items available right now. Use the Concierge tab to send a custom dining request.
                  </CardContent>
                </Card>
              ) : (
                filteredItems.map((it) => (
                  <Card key={it.id}>
                    <CardContent className="flex items-start justify-between gap-3 p-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-sm">{it.name}</span>
                          {(it.dietary_tags ?? []).map((t: string) => (
                            <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                          ))}
                        </div>
                        {it.description && <p className="text-xs text-muted-foreground">{it.description}</p>}
                        <div className="text-xs font-bold text-primary">
                          {currency} {(Number(it.base_price_cents) / 100).toFixed(2)} · {it.prep_time_minutes} min
                        </div>
                      </div>
                      <Button size="sm" onClick={() => addToCart(it)}>Add</Button>
                    </CardContent>
                  </Card>
                ))
              )}

              {/* Cart Checkout Box */}
              {cart.length > 0 && (
                <Card className="border-primary/40 bg-primary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <ShoppingBag className="h-4 w-4" /> Your Order ({cart.reduce((s, c) => s + c.quantity, 0)} items)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {cart.map((c) => (
                      <div key={c.item.id} className="flex items-center justify-between">
                        <span>{c.item.name}</span>
                        <div className="flex items-center gap-2">
                          <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateCartQty(c.item.id, -1)}>
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-4 text-center font-semibold">{c.quantity}</span>
                          <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => updateCartQty(c.item.id, 1)}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Input
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                      placeholder="Allergies or delivery note (optional)…"
                      className="h-8 bg-background text-xs"
                    />
                    <div className="flex gap-1.5">
                      {(["ROOM_CHARGE", "PAY_NOW_UPI", "PAY_NOW_CARD"] as const).map((m) => (
                        <Button
                          key={m}
                          size="sm"
                          type="button"
                          variant={paymentMode === m ? "default" : "outline"}
                          className="flex-1 text-[10px]"
                          onClick={() => setPaymentMode(m)}
                        >
                          {m === "ROOM_CHARGE" ? "Room Folio" : m === "PAY_NOW_UPI" ? "UPI" : "Card"}
                        </Button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between font-bold text-sm pt-1">
                      <span>Subtotal (excl. GST)</span>
                      <span>{currency} {(cartSubtotalCents / 100).toFixed(2)}</span>
                    </div>
                    <Button
                      className="w-full"
                      disabled={!verified || orderMut.isPending}
                      onClick={() => orderMut.mutate()}
                    >
                      {!verified ? "Verify Stay Above to Order" : orderMut.isPending ? "Submitting…" : "Send Order to Kitchen"}
                    </Button>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* TAB 3: EXPLORE NEARBY WITH VERIFIED DISTANCES */}
            <TabsContent value="explore" className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {["ALL", "LANDMARK", "DINING", "SHOPPING", "TRANSIT", "BEACH_NATURE", "HEALTHCARE"].map((c) => (
                  <Button key={c} size="sm" variant={placeCat === c ? "default" : "outline"} onClick={() => setPlaceCat(c)}>
                    {c.replace("_", " ")}
                  </Button>
                ))}
              </div>
              <div className="flex gap-1.5 text-xs">
                {[
                  { label: "Any distance", v: 0 },
                  { label: "< 1 km", v: 1000 },
                  { label: "< 3 km", v: 3000 },
                  { label: "< 10 km", v: 10000 },
                ].map((d) => (
                  <Button
                    key={d.v}
                    size="sm"
                    variant={maxDistMeters === d.v ? "secondary" : "ghost"}
                    className="h-7 text-[11px]"
                    onClick={() => setMaxDistMeters(d.v)}
                  >
                    {d.label}
                  </Button>
                ))}
              </div>

              {filteredNearby.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center text-xs text-muted-foreground">
                    No nearby places configured in this filter yet.
                  </CardContent>
                </Card>
              ) : (
                filteredNearby.map((p) => (
                  <Card key={p.id}>
                    <CardContent className="space-y-2 p-3.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm">{p.name}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <Badge variant="outline" className="text-[10px]">{p.category}</Badge>
                            <Badge className="bg-primary/10 text-primary text-[10px]">
                              <MapPin className="mr-1 h-2.5 w-2.5" /> {p.distanceFormatted}
                            </Badge>
                            {p.walk_minutes && <span className="text-muted-foreground">{p.walk_minutes}m walk</span>}
                            {p.drive_minutes && <span className="text-muted-foreground">{p.drive_minutes}m drive</span>}
                          </div>
                        </div>
                        {p.directions_url && (
                          <a
                            href={p.directions_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-medium text-primary-foreground"
                          >
                            <Navigation className="mr-1 h-3 w-3" /> Go
                          </a>
                        )}
                      </div>
                      {p.description && <p className="text-muted-foreground">{p.description}</p>}
                      {p.concierge_tip && (
                        <p className="rounded bg-muted/60 p-2 text-[11px]">
                          <strong>Concierge tip:</strong> {p.concierge_tip}
                        </p>
                      )}
                      {p.opening_hours && <p className="text-[11px] text-muted-foreground">Hours: {p.opening_hours}</p>}
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            {/* TAB 4: CUSTOM REQUESTS & AI/STAFF CONCIERGE CHAT */}
            <TabsContent value="chat" className="space-y-4">
              {/* Custom Service Request Box */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Send Custom Room Request</CardTitle>
                  <CardDescription className="text-xs">
                    Automatically routed to Housekeeping, Maintenance, Kitchen, Bell Desk, or Front Desk.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {["Extra Towels", "Clean Room Now", "AC Issue", "Luggage Pickup", "Late Checkout"].map((chip) => (
                      <Button
                        key={chip}
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px]"
                        disabled={!verified || reqMut.isPending}
                        onClick={() => reqMut.mutate({ title: chip })}
                      >
                        {chip}
                      </Button>
                    ))}
                  </div>
                  <form
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (reqTitle.trim()) reqMut.mutate({ title: reqTitle.trim(), description: reqDesc.trim() || undefined });
                    }}
                  >
                    <Input
                      value={reqTitle}
                      onChange={(e) => setReqTitle(e.target.value)}
                      placeholder="Custom request (e.g. Need extra pillows & adapters)"
                      className="h-9 text-xs"
                      disabled={!verified}
                    />
                    <Textarea
                      value={reqDesc}
                      onChange={(e) => setReqDesc(e.target.value)}
                      placeholder="Optional details…"
                      rows={2}
                      className="text-xs"
                      disabled={!verified}
                    />
                    <Button type="submit" size="sm" className="w-full" disabled={!verified || !reqTitle.trim() || reqMut.isPending}>
                      {!verified ? "Verify Stay to Submit Request" : "Submit & Auto-Route Request"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Live Multilingual AI & Staff Chat */}
              <Card className="flex h-[380px] flex-col">
                <CardHeader className="flex flex-row items-center justify-between border-b pb-2.5">
                  <div>
                    <CardTitle className="flex items-center gap-1.5 text-sm">
                      <Sparkles className="h-4 w-4 text-primary" /> Room Concierge Chat
                    </CardTitle>
                    <CardDescription className="text-[11px]">
                      {portal?.conversation?.human_takeover ? "Connected with Front Desk Staff" : "AI Concierge + Instant Staff Takeover"}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {portal?.conversation?.human_takeover ? (
                      <><UserCheck className="mr-1 h-3 w-3" /> Live Staff</>
                    ) : (
                      <><Bot className="mr-1 h-3 w-3" /> AI Active</>
                    )}
                  </Badge>
                </CardHeader>
                <CardContent className="flex-1 space-y-2.5 overflow-y-auto p-3">
                  {!verified ? (
                    <p className="py-10 text-center text-xs text-muted-foreground">Verify your stay above to message our Concierge & Front Desk.</p>
                  ) : (portal?.messages ?? []).length === 0 ? (
                    <p className="py-10 text-center text-xs text-muted-foreground">
                      Ask anything in any language — Wi-Fi, dining, nearby spots, or request live staff help!
                    </p>
                  ) : (
                    (portal?.messages ?? []).map((m: any) => (
                      <div
                        key={m.id}
                        className={`max-w-[85%] rounded-xl p-2.5 text-xs ${
                          m.sender_type === "GUEST"
                            ? "ml-auto bg-primary text-primary-foreground"
                            : m.sender_type === "SYSTEM"
                              ? "mx-auto bg-muted/40 text-center text-muted-foreground"
                              : "mr-auto bg-muted"
                        }`}
                      >
                        <div className="mb-0.5 text-[10px] opacity-70">{m.sender_name || m.sender_type}</div>
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        {m.action_card?.type === "SUGGEST_REQUEST" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="mt-2 h-7 text-[11px]"
                            onClick={() =>
                              reqMut.mutate({
                                title: m.action_card.title,
                                category: undefined,
                              })
                            }
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Confirm: {m.action_card.title}
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
                <form
                  className="flex gap-2 border-t p-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (chatInput.trim()) chatMut.mutate(chatInput.trim());
                  }}
                >
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type a message or ask for Front Desk…"
                    className="h-9 text-xs"
                    disabled={!verified || chatMut.isPending}
                  />
                  <Button type="submit" size="sm" disabled={!verified || !chatInput.trim() || chatMut.isPending}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </Card>
            </TabsContent>

            {/* TAB 5: FACILITIES, FOLIO & DIGITAL CHECKOUT */}
            <TabsContent value="stay" className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Hotel Facilities & Timings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {(preview?.facilities ?? []).length === 0 ? (
                    <p className="text-muted-foreground">Check-in: {property?.check_in_time} · Check-out: {property?.check_out_time}</p>
                  ) : (
                    (preview.facilities as any[]).map((f) => (
                      <div key={f.id} className="rounded-lg border p-2.5">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{f.name}</span>
                          {f.open_time && <span className="text-muted-foreground">{f.open_time} – {f.close_time}</span>}
                        </div>
                        {f.description && <p className="mt-0.5 text-muted-foreground">{f.description}</p>}
                        {f.location_text && <p className="mt-0.5 text-[11px] text-primary">Location: {f.location_text}</p>}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Live Folio & Express Checkout</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {!verified ? (
                    <p className="text-muted-foreground">Verify your stay above to view your live room folio and request digital checkout.</p>
                  ) : (
                    <>
                      <div className="divide-y">
                        {(portal?.folio?.charges ?? []).map((c: any) => (
                          <div key={c.id} className="flex items-center justify-between py-2">
                            <div>
                              <div className="font-medium">{c.description}</div>
                              <div className="text-[10px] text-muted-foreground">{c.charge_date} · GST {c.rate}%</div>
                            </div>
                            <span className="font-mono font-semibold">
                              {currency} {(Number(c.amount) * (1 + Number(c.rate) / 100)).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between rounded-lg bg-muted/60 p-3 font-bold text-sm">
                        <span>Current Balance Due</span>
                        <span>{currency} {(portal?.folio?.totals?.balance ?? 0).toFixed(2)}</span>
                      </div>

                      <div className="space-y-2 border-t pt-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Rate Your Stay</span>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <button key={s} type="button" onClick={() => setRating(s)} className="p-0.5">
                                <Star className={`h-4 w-4 ${s <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                        <Textarea
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share feedback with management (optional)…"
                          rows={2}
                          className="text-xs"
                        />
                        <Button
                          className="w-full"
                          disabled={checkoutMut.isPending}
                          onClick={() => checkoutMut.mutate()}
                        >
                          <LogOut className="mr-2 h-4 w-4" />
                          {portal?.checkoutRequest ? `Checkout Requested (${portal.checkoutRequest.status})` : "Request Express Digital Checkout"}
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
