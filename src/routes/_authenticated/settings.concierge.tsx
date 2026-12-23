import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  deleteFacilityFn,
  deleteKnowledgeBaseFn,
  deleteNearbyAttractionFn,
  deleteWifiProfileFn,
  getPropertyConciergeConfigFn,
  updatePropertyLocationAndBrandingFn,
  upsertFacilityFn,
  upsertKnowledgeBaseFn,
  upsertNearbyAttractionFn,
  upsertWifiProfileFn,
} from "@/lib/concierge-config.functions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Building2, Compass, ExternalLink, MapPin, Plus, Sparkles, Trash2, Wifi } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings/concierge")({
  component: PropertyConciergeConfigPage,
});

const PLACE_CATEGORIES = ["LANDMARK", "DINING", "SHOPPING", "TRANSIT", "BEACH_NATURE", "HEALTHCARE", "NIGHTLIFE", "CULTURE"] as const;
const FACILITY_CATEGORIES = ["POOL", "SPA", "GYM", "DINING", "SHUTTLE", "CONCIERGE", "BUSINESS", "AMENITY"] as const;
const KB_CATEGORIES = ["POLICY", "WIFI", "CHECKOUT", "DINING", "LOCAL", "EMERGENCY", "FAQ"] as const;

function PropertyConciergeConfigPage() {
  const qc = useQueryClient();
  const load = useServerFn(getPropertyConciergeConfigFn);
  const saveProp = useServerFn(updatePropertyLocationAndBrandingFn);
  const saveWifi = useServerFn(upsertWifiProfileFn);
  const delWifi = useServerFn(deleteWifiProfileFn);
  const savePlace = useServerFn(upsertNearbyAttractionFn);
  const delPlace = useServerFn(deleteNearbyAttractionFn);
  const saveFac = useServerFn(upsertFacilityFn);
  const delFac = useServerFn(deleteFacilityFn);
  const saveKb = useServerFn(upsertKnowledgeBaseFn);
  const delKb = useServerFn(deleteKnowledgeBaseFn);

  const { data, isLoading } = useQuery({ queryKey: ["concierge-config"], queryFn: () => load() });

  const [propForm, setPropForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    phone: "",
    support_email: "",
    latitude: "",
    longitude: "",
    currency: "INR",
    timezone: "Asia/Kolkata",
    check_in_time: "14:00",
    check_out_time: "11:00",
    primaryColor: "#102923",
    accentColor: "#c79b4b",
    welcomeTitle: "Welcome to your room",
    qr_concierge_enabled: true,
    allow_room_charge: true,
    allow_pay_now: true,
  });

  useEffect(() => {
    if (!data?.property) return;
    const p = data.property;
    setPropForm({
      name: p.name || "",
      address: p.address || "",
      city: p.city || "",
      state: p.state || "",
      phone: p.phone || "",
      support_email: p.support_email || "",
      latitude: p.latitude != null ? String(p.latitude) : "",
      longitude: p.longitude != null ? String(p.longitude) : "",
      currency: p.currency || "INR",
      timezone: p.timezone || "Asia/Kolkata",
      check_in_time: String(p.check_in_time || "14:00").slice(0, 5),
      check_out_time: String(p.check_out_time || "11:00").slice(0, 5),
      primaryColor: p.branding?.primaryColor || "#102923",
      accentColor: p.branding?.accentColor || "#c79b4b",
      welcomeTitle: p.branding?.welcomeTitle || "Welcome to your room",
      qr_concierge_enabled: p.settings?.qr_concierge_enabled ?? true,
      allow_room_charge: p.settings?.allow_room_charge ?? true,
      allow_pay_now: p.settings?.allow_pay_now ?? true,
    });
  }, [data?.property]);

  const propMut = useMutation({
    mutationFn: () =>
      saveProp({
        data: {
          ...propForm,
          latitude: propForm.latitude ? Number(propForm.latitude) : null,
          longitude: propForm.longitude ? Number(propForm.longitude) : null,
        },
      }),
    onSuccess: () => {
      toast.success("Property profile & coordinates saved (nearby distances updated)");
      qc.invalidateQueries({ queryKey: ["concierge-config"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Wi-Fi dialog
  const [wifiOpen, setWifiOpen] = useState(false);
  const [wifiForm, setWifiForm] = useState({
    name: "Main Guest Wi-Fi",
    ssid: "",
    security_type: "WPA2" as "WPA" | "WPA2" | "WPA3" | "NOPASS" | "CAPTIVE_PORTAL",
    password: "",
    instructions: "Connect to the network or scan the Wi-Fi QR code from your room card.",
    bandwidth_mbps: "150",
    floor_scope: "",
    is_default: true,
  });
  const wifiMut = useMutation({
    mutationFn: () =>
      saveWifi({
        data: {
          name: wifiForm.name,
          ssid: wifiForm.ssid,
          security_type: wifiForm.security_type,
          password: wifiForm.password,
          instructions: wifiForm.instructions || null,
          bandwidth_mbps: wifiForm.bandwidth_mbps ? Number(wifiForm.bandwidth_mbps) : null,
          floor_scope: wifiForm.floor_scope
            .split(",")
            .map((n) => Number(n.trim()))
            .filter((n) => Number.isInteger(n)),
          is_default: wifiForm.is_default,
          is_active: true,
        },
      }),
    onSuccess: () => {
      toast.success("Wi-Fi credentials encrypted and saved");
      setWifiOpen(false);
      setWifiForm({ ...wifiForm, ssid: "", password: "" });
      qc.invalidateQueries({ queryKey: ["concierge-config"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Nearby attraction dialog
  const [placeOpen, setPlaceOpen] = useState(false);
  const [placeForm, setPlaceForm] = useState({
    name: "",
    category: "LANDMARK" as (typeof PLACE_CATEGORIES)[number],
    description: "",
    address: "",
    latitude: "",
    longitude: "",
    opening_hours: "09:00 - 21:00",
    price_tier: "$$",
    concierge_tip: "",
    is_featured: true,
  });
  const placeMut = useMutation({
    mutationFn: () =>
      savePlace({
        data: {
          ...placeForm,
          latitude: Number(placeForm.latitude),
          longitude: Number(placeForm.longitude),
          is_active: true,
        },
      }),
    onSuccess: () => {
      toast.success("Nearby attraction saved with verified distance");
      setPlaceOpen(false);
      setPlaceForm({ ...placeForm, name: "", description: "", address: "", latitude: "", longitude: "", concierge_tip: "" });
      qc.invalidateQueries({ queryKey: ["concierge-config"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Facility dialog
  const [facOpen, setFacOpen] = useState(false);
  const [facForm, setFacForm] = useState({
    name: "",
    category: "POOL" as (typeof FACILITY_CATEGORIES)[number],
    description: "",
    location_text: "",
    open_time: "07:00",
    close_time: "22:00",
    booking_required: false,
    price: "0",
  });
  const facMut = useMutation({
    mutationFn: () =>
      saveFac({
        data: {
          ...facForm,
          price: Number(facForm.price || 0),
          is_active: true,
        },
      }),
    onSuccess: () => {
      toast.success("Facility saved");
      setFacOpen(false);
      setFacForm({ ...facForm, name: "", description: "", location_text: "" });
      qc.invalidateQueries({ queryKey: ["concierge-config"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  // KB dialog
  const [kbOpen, setKbOpen] = useState(false);
  const [kbForm, setKbForm] = useState({ category: "FAQ" as (typeof KB_CATEGORIES)[number], title: "", content: "" });
  const kbMut = useMutation({
    mutationFn: () => saveKb({ data: { ...kbForm, is_active: true } }),
    onSuccess: () => {
      toast.success("Knowledge base entry saved for AI Concierge");
      setKbOpen(false);
      setKbForm({ category: "FAQ", title: "", content: "" });
      qc.invalidateQueries({ queryKey: ["concierge-config"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Room Concierge Configuration"
        description="Manage encrypted Wi-Fi credentials, hotel coordinates, nearby places with verified distances, facilities, and AI knowledge base."
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading concierge configuration…</p>
      ) : (
        <Tabs defaultValue="wifi" className="space-y-4">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="property"><Building2 className="mr-1.5 h-3.5 w-3.5" /> Property & Branding</TabsTrigger>
            <TabsTrigger value="wifi"><Wifi className="mr-1.5 h-3.5 w-3.5" /> Wi-Fi ({data?.wifiProfiles?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="nearby"><Compass className="mr-1.5 h-3.5 w-3.5" /> Explore Nearby ({data?.nearbyAttractions?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="facilities"><Sparkles className="mr-1.5 h-3.5 w-3.5" /> Facilities ({data?.facilities?.length ?? 0})</TabsTrigger>
            <TabsTrigger value="kb"><BookOpen className="mr-1.5 h-3.5 w-3.5" /> AI Knowledge ({data?.knowledgeBase?.length ?? 0})</TabsTrigger>
          </TabsList>

          {/* Property & Coordinates */}
          <TabsContent value="property">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Property Location, Branding & QR Controls</CardTitle>
                <CardDescription className="text-xs">
                  Property latitude/longitude is used to verify distances to nearby attractions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><Label>Hotel / Property Name</Label><Input value={propForm.name} onChange={(e) => setPropForm({ ...propForm, name: e.target.value })} /></div>
                  <div><Label>Welcome Title</Label><Input value={propForm.welcomeTitle} onChange={(e) => setPropForm({ ...propForm, welcomeTitle: e.target.value })} /></div>
                  <div><Label>Address</Label><Input value={propForm.address} onChange={(e) => setPropForm({ ...propForm, address: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><Label>City</Label><Input value={propForm.city} onChange={(e) => setPropForm({ ...propForm, city: e.target.value })} /></div>
                    <div><Label>Currency</Label><Input value={propForm.currency} onChange={(e) => setPropForm({ ...propForm, currency: e.target.value })} /></div>
                  </div>
                  <div><Label>Property Latitude</Label><Input type="number" step="0.000001" value={propForm.latitude} onChange={(e) => setPropForm({ ...propForm, latitude: e.target.value })} placeholder="15.4909" /></div>
                  <div><Label>Property Longitude</Label><Input type="number" step="0.000001" value={propForm.longitude} onChange={(e) => setPropForm({ ...propForm, longitude: e.target.value })} placeholder="73.8278" /></div>
                  <div><Label>Phone (Front Desk)</Label><Input value={propForm.phone} onChange={(e) => setPropForm({ ...propForm, phone: e.target.value })} /></div>
                  <div><Label>Primary Brand Color</Label><Input value={propForm.primaryColor} onChange={(e) => setPropForm({ ...propForm, primaryColor: e.target.value })} /></div>
                </div>
                <div className="flex flex-wrap gap-6 pt-2 text-sm">
                  <label className="flex items-center gap-2">
                    <Switch checked={propForm.qr_concierge_enabled} onCheckedChange={(v) => setPropForm({ ...propForm, qr_concierge_enabled: v })} />
                    <span>Enable Room QR Concierge</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <Switch checked={propForm.allow_room_charge} onCheckedChange={(v) => setPropForm({ ...propForm, allow_room_charge: v })} />
                    <span>Allow Charge to Room Folio</span>
                  </label>
                </div>
                <Button disabled={propMut.isPending} onClick={() => propMut.mutate()}>
                  {propMut.isPending ? "Saving…" : "Save Property Configuration"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Wi-Fi */}
          <TabsContent value="wifi" className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted-foreground">Passwords are encrypted with AES-256-GCM at rest and only revealed to verified checked-in room guests.</p>
              <Button size="sm" onClick={() => setWifiOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add Wi-Fi Profile</Button>
            </div>
            {(data?.wifiProfiles ?? []).map((w: any) => (
              <Card key={w.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{w.name}</span>
                      <Badge variant="outline">SSID: {w.ssid}</Badge>
                      <Badge variant="secondary">{w.security_type}</Badge>
                      {w.is_default && <Badge className="bg-emerald-500/15 text-emerald-700">Default</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Password: {w.masked_password} {w.bandwidth_mbps ? `· ${w.bandwidth_mbps} Mbps` : ""}
                      {w.floor_scope?.length ? ` · Floors: ${w.floor_scope.join(", ")}` : " · All floors"}
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => delWifi({ data: { id: w.id } }).then(() => qc.invalidateQueries({ queryKey: ["concierge-config"] }))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Explore Nearby */}
          <TabsContent value="nearby" className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted-foreground">Distances & walk/drive times are automatically verified from your property coordinates.</p>
              <Button size="sm" onClick={() => setPlaceOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add Nearby Place</Button>
            </div>
            {(data?.nearbyAttractions ?? []).map((p: any) => (
              <Card key={p.id}>
                <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{p.name}</span>
                      <Badge variant="outline">{p.category}</Badge>
                      <Badge variant="secondary">
                        <MapPin className="mr-1 h-3 w-3" />
                        {p.distance_meters < 1000 ? `${p.distance_meters} m` : `${(p.distance_meters / 1000).toFixed(1)} km`}
                      </Badge>
                      {p.walk_minutes && <span className="text-xs text-muted-foreground">{p.walk_minutes} min walk</span>}
                      {p.drive_minutes && <span className="text-xs text-muted-foreground">{p.drive_minutes} min drive</span>}
                    </div>
                    {p.description && <p className="text-xs text-muted-foreground">{p.description}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {p.directions_url && (
                      <a href={p.directions_url} target="_blank" rel="noreferrer" className="inline-flex items-center text-xs text-primary hover:underline">
                        Map <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    )}
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => delPlace({ data: { id: p.id } }).then(() => qc.invalidateQueries({ queryKey: ["concierge-config"] }))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Facilities */}
          <TabsContent value="facilities" className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setFacOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add Facility</Button>
            </div>
            {(data?.facilities ?? []).map((f: any) => (
              <Card key={f.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{f.name}</span>
                      <Badge variant="outline">{f.category}</Badge>
                      {f.open_time && <span className="text-xs text-muted-foreground">{f.open_time} – {f.close_time}</span>}
                    </div>
                    {f.description && <p className="mt-1 text-xs text-muted-foreground">{f.description}</p>}
                  </div>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => delFac({ data: { id: f.id } }).then(() => qc.invalidateQueries({ queryKey: ["concierge-config"] }))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* Knowledge Base */}
          <TabsContent value="kb" className="space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-xs text-muted-foreground">Verified hotel FAQs and policies used to ground the AI Room Concierge.</p>
              <Button size="sm" onClick={() => setKbOpen(true)}><Plus className="mr-1.5 h-4 w-4" /> Add Knowledge Entry</Button>
            </div>
            {(data?.knowledgeBase ?? []).map((k: any) => (
              <Card key={k.id}>
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{k.title}</span>
                      <Badge variant="outline">{k.category}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{k.content}</p>
                  </div>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => delKb({ data: { id: k.id } }).then(() => qc.invalidateQueries({ queryKey: ["concierge-config"] }))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      )}

      {/* Wi-Fi Dialog */}
      <Dialog open={wifiOpen} onOpenChange={setWifiOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Wi-Fi Network Profile</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Label</Label><Input value={wifiForm.name} onChange={(e) => setWifiForm({ ...wifiForm, name: e.target.value })} /></div>
            <div><Label>Network Name (SSID)</Label><Input value={wifiForm.ssid} onChange={(e) => setWifiForm({ ...wifiForm, ssid: e.target.value })} placeholder="Hotel_Guest_5G" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Security</Label>
                <Select value={wifiForm.security_type} onValueChange={(v) => setWifiForm({ ...wifiForm, security_type: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WPA2">WPA2</SelectItem>
                    <SelectItem value="WPA3">WPA3</SelectItem>
                    <SelectItem value="WPA">WPA</SelectItem>
                    <SelectItem value="NOPASS">Open (No Password)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Password</Label><Input type="password" value={wifiForm.password} onChange={(e) => setWifiForm({ ...wifiForm, password: e.target.value })} disabled={wifiForm.security_type === "NOPASS"} /></div>
            </div>
            <div><Label>Floor Scope (optional comma-separated, e.g. 3,4)</Label><Input value={wifiForm.floor_scope} onChange={(e) => setWifiForm({ ...wifiForm, floor_scope: e.target.value })} /></div>
            <div><Label>Instructions</Label><Input value={wifiForm.instructions} onChange={(e) => setWifiForm({ ...wifiForm, instructions: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWifiOpen(false)}>Cancel</Button>
            <Button disabled={!wifiForm.ssid.trim() || wifiMut.isPending} onClick={() => wifiMut.mutate()}>Save Wi-Fi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Nearby Attraction Dialog */}
      <Dialog open={placeOpen} onOpenChange={setPlaceOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Nearby Attraction</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Name</Label><Input value={placeForm.name} onChange={(e) => setPlaceForm({ ...placeForm, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select value={placeForm.category} onValueChange={(v) => setPlaceForm({ ...placeForm, category: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PLACE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Hours</Label><Input value={placeForm.opening_hours} onChange={(e) => setPlaceForm({ ...placeForm, opening_hours: e.target.value })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Latitude</Label><Input type="number" step="0.000001" value={placeForm.latitude} onChange={(e) => setPlaceForm({ ...placeForm, latitude: e.target.value })} placeholder="15.5001" /></div>
              <div><Label>Longitude</Label><Input type="number" step="0.000001" value={placeForm.longitude} onChange={(e) => setPlaceForm({ ...placeForm, longitude: e.target.value })} placeholder="73.8312" /></div>
            </div>
            <div><Label>Description</Label><Textarea value={placeForm.description} onChange={(e) => setPlaceForm({ ...placeForm, description: e.target.value })} rows={2} /></div>
            <div><Label>Concierge Tip</Label><Input value={placeForm.concierge_tip} onChange={(e) => setPlaceForm({ ...placeForm, concierge_tip: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlaceOpen(false)}>Cancel</Button>
            <Button disabled={!placeForm.name.trim() || !placeForm.latitude || !placeForm.longitude || placeMut.isPending} onClick={() => placeMut.mutate()}>Save Place</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Facility Dialog */}
      <Dialog open={facOpen} onOpenChange={setFacOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Hotel Facility</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Facility Name</Label><Input value={facForm.name} onChange={(e) => setFacForm({ ...facForm, name: e.target.value })} placeholder="Infinity Pool" /></div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Category</Label>
                <Select value={facForm.category} onValueChange={(v) => setFacForm({ ...facForm, category: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{FACILITY_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Opens</Label><Input value={facForm.open_time} onChange={(e) => setFacForm({ ...facForm, open_time: e.target.value })} /></div>
              <div><Label>Closes</Label><Input value={facForm.close_time} onChange={(e) => setFacForm({ ...facForm, close_time: e.target.value })} /></div>
            </div>
            <div><Label>Location</Label><Input value={facForm.location_text} onChange={(e) => setFacForm({ ...facForm, location_text: e.target.value })} placeholder="Level 3 Rooftop" /></div>
            <div><Label>Description</Label><Textarea value={facForm.description} onChange={(e) => setFacForm({ ...facForm, description: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFacOpen(false)}>Cancel</Button>
            <Button disabled={!facForm.name.trim() || facMut.isPending} onClick={() => facMut.mutate()}>Save Facility</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Knowledge Base Dialog */}
      <Dialog open={kbOpen} onOpenChange={setKbOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Grounded Knowledge Entry</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={kbForm.category} onValueChange={(v) => setKbForm({ ...kbForm, category: v as any })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{KB_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Title</Label><Input value={kbForm.title} onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })} placeholder="Airport Shuttle Policy" /></div>
            <div><Label>Verified Answer / Policy Text</Label><Textarea value={kbForm.content} onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })} rows={4} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKbOpen(false)}>Cancel</Button>
            <Button disabled={!kbForm.title.trim() || !kbForm.content.trim() || kbMut.isPending} onClick={() => kbMut.mutate()}>Save Knowledge</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
