import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  upsertGuestFull,
  listCompanyOptions,
  listCompanyContactOptions,
  getGuestDocumentUrl,
  LOYALTY_TIERS,
} from "@/lib/guests.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Eye, Loader2, Upload } from "lucide-react";
import { TIER_LABEL } from "./guest-badges";

const NONE = "__none__";

export type GuestRecord = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  id_document: string | null;
  id_document_url: string | null;
  notes: string | null;
  loyalty_tier: string;
  is_vip: boolean;
  is_blacklisted: boolean;
  company_id?: string | null;
  company_contact_id?: string | null;
  preferences?: Record<string, unknown> | null;
};

const emptyForm = {
  full_name: "",
  email: "",
  phone: "",
  nationality: "",
  id_document: "",
  id_document_url: "",
  notes: "",
  loyalty_tier: "standard",
  is_vip: false,
  is_blacklisted: false,
  company_id: NONE,
  company_contact_id: NONE,
  bed_type: "",
  dietary: "",
  allergies: "",
  floor_preference: "",
  smoking: false,
};

export function GuestFormDialog({
  open,
  onOpenChange,
  guest,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  guest?: GuestRecord | null;
}) {
  const save = useServerFn(upsertGuestFull);
  const loadCompanies = useServerFn(listCompanyOptions);
  const loadContacts = useServerFn(listCompanyContactOptions);
  const signDoc = useServerFn(getGuestDocumentUrl);
  const qc = useQueryClient();
  const [form, setForm] = useState({ ...emptyForm });
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  // Reset (or hydrate) the form every time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (!guest) {
      setForm({ ...emptyForm });
      return;
    }
    const p = (guest.preferences ?? {}) as Record<string, unknown>;
    setForm({
      full_name: guest.full_name ?? "",
      email: guest.email ?? "",
      phone: guest.phone ?? "",
      nationality: guest.nationality ?? "",
      id_document: guest.id_document ?? "",
      id_document_url: guest.id_document_url ?? "",
      notes: guest.notes ?? "",
      loyalty_tier: guest.loyalty_tier ?? "standard",
      is_vip: !!guest.is_vip,
      is_blacklisted: !!guest.is_blacklisted,
      company_id: guest.company_id ?? NONE,
      company_contact_id: guest.company_contact_id ?? NONE,
      bed_type: String(p["bed_type"] ?? ""),
      dietary: String(p["dietary"] ?? ""),
      allergies: String(p["allergies"] ?? ""),
      floor_preference: String(p["floor_preference"] ?? ""),
      smoking: !!p["smoking"],
    });
  }, [open, guest]);

  const { data: companies } = useQuery({
    queryKey: ["company-options"],
    queryFn: () => loadCompanies(),
    enabled: open,
  });
  const { data: contacts } = useQuery({
    queryKey: ["company-contact-options", form.company_id],
    queryFn: () => loadContacts({ data: { companyId: form.company_id } }),
    enabled: open && form.company_id !== NONE,
  });

  const mut = useMutation({
    mutationFn: (payload: Record<string, unknown>) => save({ data: payload as never }),
    onSuccess: () => {
      toast.success(guest ? "Guest updated" : "Guest created");
      qc.invalidateQueries({ queryKey: ["guests"] });
      qc.invalidateQueries({ queryKey: ["guest"] });
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message || "Could not save guest"),
  });

  function validate() {
    const next: Record<string, string> = {};
    if (!form.full_name.trim()) next["full_name"] = "Full name is required";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      next["email"] = "Enter a valid email";
    if (form.phone && form.phone.replace(/\D/g, "").length < 6)
      next["phone"] = "Enter a valid phone number";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleUpload(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be 10MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
      const path = `${guest?.id ?? "unassigned"}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("guest-documents")
        .upload(path, file, { upsert: false });
      if (error) throw error;
      set("id_document_url", path);
      toast.success("ID document uploaded");
    } catch (e) {
      toast.error((e as Error).message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function viewDoc() {
    try {
      const { url } = await signDoc({ data: { path: form.id_document_url } });
      window.open(url, "_blank", "noopener");
    } catch (e) {
      toast.error((e as Error).message || "Could not open document");
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mut.mutate({
      ...(guest ? { id: guest.id } : {}),
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      nationality: form.nationality.trim(),
      id_document: form.id_document.trim(),
      id_document_url: form.id_document_url,
      notes: form.notes.trim(),
      loyalty_tier: form.loyalty_tier,
      is_vip: form.is_vip,
      is_blacklisted: form.is_blacklisted,
      company_id: form.company_id === NONE ? null : form.company_id,
      company_contact_id: form.company_contact_id === NONE ? null : form.company_contact_id,
      preferences: {
        bed_type: form.bed_type.trim(),
        dietary: form.dietary.trim(),
        allergies: form.allergies.trim(),
        floor_preference: form.floor_preference.trim(),
        smoking: form.smoking,
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{guest ? `Edit ${guest.full_name}` : "Add guest"}</DialogTitle>
          <DialogDescription>
            Guest details, ID record, corporate link, loyalty and stay preferences.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <Tabs defaultValue="details">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="details">Details</TabsTrigger>
              <TabsTrigger value="corporate">Corporate</TabsTrigger>
              <TabsTrigger value="prefs">Preferences</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="g-name">Full name *</Label>
                  <Input
                    id="g-name"
                    value={form.full_name}
                    onChange={(e) => set("full_name", e.target.value)}
                    aria-invalid={!!errors["full_name"]}
                  />
                  {errors["full_name"] && (
                    <p className="text-xs text-destructive">{errors["full_name"]}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-email">Email</Label>
                  <Input
                    id="g-email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    aria-invalid={!!errors["email"]}
                  />
                  {errors["email"] && <p className="text-xs text-destructive">{errors["email"]}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-phone">Phone</Label>
                  <Input
                    id="g-phone"
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    aria-invalid={!!errors["phone"]}
                  />
                  {errors["phone"] && <p className="text-xs text-destructive">{errors["phone"]}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-nat">Nationality</Label>
                  <Input
                    id="g-nat"
                    value={form.nationality}
                    onChange={(e) => set("nationality", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-idnum">ID number (Aadhaar / passport)</Label>
                  <Input
                    id="g-idnum"
                    value={form.id_document}
                    onChange={(e) => set("id_document", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>ID document scan</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" asChild disabled={uploading}>
                    <label className="cursor-pointer">
                      {uploading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="mr-2 h-4 w-4" />
                      )}
                      {form.id_document_url ? "Replace file" : "Upload file"}
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*,application/pdf"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUpload(f);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </Button>
                  {form.id_document_url && (
                    <>
                      <Button type="button" variant="ghost" size="sm" onClick={viewDoc}>
                        <Eye className="mr-2 h-4 w-4" /> View
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => set("id_document_url", "")}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Stored privately — only reception and above can open it. Max 10MB.
                </p>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Loyalty tier</Label>
                  <Select value={form.loyalty_tier} onValueChange={(v) => set("loyalty_tier", v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LOYALTY_TIERS.map((t) => (
                        <SelectItem key={t} value={t}>
                          {TIER_LABEL[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-3 sm:pt-6">
                  <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <Label htmlFor="g-vip" className="cursor-pointer">
                      VIP guest
                    </Label>
                    <Switch
                      id="g-vip"
                      checked={form.is_vip}
                      onCheckedChange={(v) => set("is_vip", v)}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <Label htmlFor="g-bl" className="cursor-pointer">
                      Blacklisted
                    </Label>
                    <Switch
                      id="g-bl"
                      checked={form.is_blacklisted}
                      onCheckedChange={(v) => set("is_blacklisted", v)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="g-notes">Internal notes</Label>
                <Textarea
                  id="g-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="Anything the team should know about this guest."
                />
              </div>
            </TabsContent>

            <TabsContent value="corporate" className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label>Company account</Label>
                <Select
                  value={form.company_id}
                  onValueChange={(v) => {
                    set("company_id", v);
                    set("company_contact_id", NONE);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="No company" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No company</SelectItem>
                    {(companies ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Employee record</Label>
                <Select
                  value={form.company_contact_id}
                  onValueChange={(v) => set("company_contact_id", v)}
                  disabled={form.company_id === NONE}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Not linked" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Not linked</SelectItem>
                    {(contacts ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.full_name}
                        {c.employee_id ? ` · ${c.employee_id}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Linking the employee record keeps corporate billing free of duplicate guests.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="prefs" className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="p-bed">Bed preference</Label>
                  <Input
                    id="p-bed"
                    value={form.bed_type}
                    onChange={(e) => set("bed_type", e.target.value)}
                    placeholder="King, twin…"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-floor">Floor preference</Label>
                  <Input
                    id="p-floor"
                    value={form.floor_preference}
                    onChange={(e) => set("floor_preference", e.target.value)}
                    placeholder="High floor, away from lift…"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-diet">Dietary</Label>
                  <Input
                    id="p-diet"
                    value={form.dietary}
                    onChange={(e) => set("dietary", e.target.value)}
                    placeholder="Veg, Jain, halal…"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-all">Allergies</Label>
                  <Input
                    id="p-all"
                    value={form.allergies}
                    onChange={(e) => set("allergies", e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <Label htmlFor="p-smoke" className="cursor-pointer">
                  Smoking room preferred
                </Label>
                <Switch
                  id="p-smoke"
                  checked={form.smoking}
                  onCheckedChange={(v) => set("smoking", v)}
                />
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={mut.isPending || uploading}
            >
              {mut.isPending ? "Saving…" : guest ? "Save changes" : "Create guest"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
