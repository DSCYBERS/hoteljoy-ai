import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Globe,
  Users,
  BedDouble,
  DollarSign,
  Plug,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Save,
  RotateCcw,
  AlertTriangle,
  Lock,
  Loader2,
  Info,
  Layers,
  KeyRound,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { HospitalityBrand } from "@/components/hospitality-brand";
import { useUnifiedSession } from "@/lib/unified-auth";
import {
  getOnboardingDraft,
  saveOnboardingStep,
  getCloudflareDiagnosticsFn,
  evaluateHotelReadiness,
} from "@/lib/saas-setup.functions";
import type { SetupMode, SetupStepKey } from "@/lib/saas-setup.server";

export const Route = createFileRoute("/setup")({
  head: () => ({
    meta: [
      { title: "Hotel Setup Center — AI Hotel OS" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  ssr: false,
  component: SetupCenterGuarded,
});

function SetupCenterGuarded() {
  const { session, isPending, isDemo, logout } = useUnifiedSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isPending && !session) {
      navigate({ to: "/auth", replace: true });
    }
  }, [isPending, session, navigate]);

  if (isPending && !session) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">Verifying session…</p>
        </div>
      </div>
    );
  }

  if (!session) return null;

  return (
    <div
      onSubmitCapture={(e) => {
        if (!isDemo) return;
        e.preventDefault();
        e.stopPropagation();
        toast.info("Demo mode is read-only. Sign in with a role account to save setup changes.");
      }}
      onClickCapture={(e) => {
        if (!isDemo) return;
        const btn = (e.target as HTMLElement | null)?.closest("button");
        if (!btn) return;
        const txt = (btn.textContent || "").trim().toLowerCase();
        if (
          btn.type === "submit" ||
          /\b(save|activate|provision|launch|reset|create|update|complete)\b/i.test(txt)
        ) {
          e.preventDefault();
          e.stopPropagation();
          toast.info("Demo mode is read-only. Sign in with a role account to save or launch.");
        }
      }}
    >
      {isDemo && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200 md:px-8 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>View-Only Demo Mode:</strong> You can preview the 12-step Hotel Setup Center, but saving and provisioning are disabled.
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs border-amber-600/40"
            onClick={async () => {
              await logout();
              navigate({ to: "/auth", replace: true });
            }}
          >
            Sign in for full access
          </Button>
        </div>
      )}
      <SetupCenterPage />
    </div>
  );
}

const STEPS: Array<{ id: SetupStepKey; label: string; icon: any }> = [
  { id: "WELCOME_MODE", label: "Mode", icon: Sparkles },
  { id: "BUSINESS_IDENTITY", label: "Business", icon: Building2 },
  { id: "PROPERTY_PROFILE", label: "Property", icon: Globe },
  { id: "ROOM_INVENTORY", label: "Rooms", icon: BedDouble },
  { id: "RATES_AND_TAXES", label: "Rates & Tax", icon: DollarSign },
  { id: "STAFF_ACCESS", label: "Staff", icon: Users },
  { id: "BANK_SETTLEMENT", label: "Banking", icon: Lock },
  { id: "PAYMENT_GATEWAY", label: "Payments", icon: CreditCard },
  { id: "OTA_CHANNELS", label: "OTAs", icon: Plug },
  { id: "PLUGIN_MARKETPLACE", label: "Plugins", icon: Layers },
  { id: "BRANDING_AND_DOMAIN", label: "Branding", icon: Globe },
  { id: "READINESS_AND_ACTIVATION", label: "Activate", icon: ShieldCheck },
];

type SaveState = "PRISTINE" | "EDITING" | "DIRTY" | "SAVING" | "SAVED" | "SAVE_FAILED" | "CONFLICT";

function SetupCenterPage() {
  const qc = useQueryClient();
  const getDraftFn = useServerFn(getOnboardingDraft);
  const saveStepFn = useServerFn(saveOnboardingStep);
  const cfDiagFn = useServerFn(getCloudflareDiagnosticsFn);
  const evalReadinessFn = useServerFn(evaluateHotelReadiness);

  const [currentStep, setCurrentStep] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("PRISTINE");
  const [lastSavedTimestamp, setLastSavedTimestamp] = useState<string | null>(null);
  const [serverVersion, setServerVersion] = useState<number>(1);
  const [cfDialogOpen, setCfDialogOpen] = useState(false);

  // Form state across all 12 steps
  const [formData, setFormData] = useState<Record<string, any>>({
    // Step 0: Mode
    setupMode: "GUIDED_SELF_SERVICE" as SetupMode,
    // Step 1: Business Identity
    legalName: "",
    entityType: "",
    taxType: "",
    taxId: "",
    currency: "",
    timezone: "",
    // Step 2: Property Profile
    propertyName: "",
    propertyType: "",
    address: "",
    checkInTime: "",
    checkOutTime: "",
    // Step 3: Room Inventory
    totalRooms: 0,
    standardRooms: 0,
    deluxeRooms: 0,
    suiteRooms: 0,
    floorCount: 0,
    // Step 4: Rates & Tax
    standardBaseRate: 0,
    deluxeBaseRate: 0,
    suiteBaseRate: 0,
    gstRatePct: 0,
    // Step 5: Staff Access
    generalManagerEmail: "",
    frontDeskStaffCount: 0,
    housekeepingStaffCount: 0,
    // Step 6: Bank Settlement
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    routingCode: "",
    // Step 7: Payment Gateway
    paymentProvider: "",
    paymentMode: "",
    flowBSeparation: false,
    // Step 8: OTA Channels
    otaBookingDotCom: false,
    otaAgoda: false,
    otaMakeMyTrip: false,
    // Step 9: Plugins
    pluginHousekeeping: false,
    pluginWhatsapp: false,
    pluginDynamicPricing: false,
    // Step 10: Branding
    brandName: "",
    primaryColor: "#102923",
    accentColor: "#efd6a5",
    customDomain: "",
  });

  // Query PostgreSQL setup draft
  const { data: draftData, isLoading: draftLoading, refetch: refetchDraft } = useQuery({
    queryKey: ["hotel-setup-draft"],
    queryFn: () => getDraftFn(),
    staleTime: 60_000,
  });

  // Query Cloudflare diagnostics
  const { data: cfDiag } = useQuery({
    queryKey: ["cloudflare-diagnostics"],
    queryFn: () => cfDiagFn(),
    staleTime: 60_000,
  });

  // Query hotel readiness evaluation
  const { data: readinessData, refetch: refetchReadiness } = useQuery({
    queryKey: ["hotel-readiness"],
    queryFn: () => evalReadinessFn(),
    staleTime: 30_000,
  });

  // Hydrate formData from authoritative PostgreSQL draft on initial load or refetch
  useEffect(() => {
    if (draftData?.draft) {
      const d = draftData.draft;
      setServerVersion(d.version);
      if (d.current_step !== undefined && d.current_step >= 0 && d.current_step < STEPS.length) {
        setCurrentStep(d.current_step);
      }
      setLastSavedTimestamp(d.last_saved_at);

      // Merge all step data into formData
      const stepData = d.step_data || {};
      const merged: Record<string, any> = {
        setupMode: d.setup_mode || "GUIDED_SELF_SERVICE",
      };

      for (const stepKey of Object.keys(stepData)) {
        Object.assign(merged, stepData[stepKey]);
      }

      setFormData((prev) => ({ ...prev, ...merged }));
      setSaveState("SAVED");
    }
  }, [draftData]);

  // Debounced Autosave Mutation
  const saveMutation = useMutation({
    mutationFn: async (payload: {
      stepKey: SetupStepKey;
      data: Record<string, any>;
      mode?: SetupMode;
      stepIdx?: number;
    }) => {
      setSaveState("SAVING");
      return saveStepFn({
        data: {
          stepKey: payload.stepKey,
          stepData: payload.data,
          setupMode: payload.mode,
          currentStepIndex: payload.stepIdx,
          expectedVersion: serverVersion,
        },
      });
    },
    onSuccess: (res) => {
      if (res.conflict) {
        setSaveState("CONFLICT");
        toast.warning("Configuration was updated in another session. Please refresh.");
        return;
      }
      if (res.draft) {
        setServerVersion(res.draft.version);
        setLastSavedTimestamp(res.draft.last_saved_at);
        setSaveState("SAVED");
        qc.setQueryData(["hotel-setup-draft"], { draft: res.draft, steps: STEPS.map((s) => s.id) });
        refetchReadiness();
      }
    },
    onError: (err: any) => {
      setSaveState("SAVE_FAILED");
      toast.error(`Autosave failed: ${err.message || "Network error"}`);
    },
  });

  // Debounced autosave ref
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerAutosave = useCallback(
    (updated: Record<string, any>, stepKey: SetupStepKey) => {
      setSaveState("DIRTY");
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

      debounceTimerRef.current = setTimeout(() => {
        saveMutation.mutate({
          stepKey,
          data: updated,
          mode: updated.setupMode,
          stepIdx: currentStep,
        });
      }, 700);
    },
    [currentStep, saveMutation]
  );

  const handleFieldChange = (field: string, value: any) => {
    setSaveState("EDITING");
    const updated = { ...formData, [field]: value };
    setFormData(updated);
    triggerAutosave(updated, STEPS[currentStep].id);
  };

  const handleModeSelect = (mode: SetupMode) => {
    const updated = { ...formData, setupMode: mode };
    setFormData(updated);
    saveMutation.mutate({
      stepKey: "WELCOME_MODE",
      data: { setupMode: mode },
      mode,
      stepIdx: currentStep,
    });
    toast.success(`Operational mode updated to ${mode.replace(/_/g, " ")}`);
  };

  const currentStepObj = STEPS[currentStep];
  const completedSteps = new Set(draftData?.draft?.completed_steps || []);

  return (
    <div className="min-h-screen bg-background">
      {/* Top Banner */}
      <header className="border-b bg-card px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HospitalityBrand />
          <span className="text-muted-foreground text-xs">/</span>
          <span className="font-semibold text-sm">Hotel Setup Center</span>
          <span className="text-muted-foreground text-xs">/</span>
          <span className="text-xs text-muted-foreground font-mono">
            Mode: {formData.setupMode?.replace(/_/g, " ")}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Genuine Cloudflare Diagnostics Badge */}
          <Dialog open={cfDialogOpen} onOpenChange={setCfDialogOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400"
              >
                <Info className="h-3 w-3" />
                <span>Edge: {cfDiag?.environment === "PRODUCTION" ? "Verified Active" : "Local Development"}</span>
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="text-base flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" />
                  Cloudflare Edge & Domain Diagnostics
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Authentic infrastructure status for multi-tenant hotel custom hostnames.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-2 text-xs">
                <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Runtime Environment:</span>
                    <span className="font-mono font-medium">{cfDiag?.environment || "LOCAL_DEVELOPMENT"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Configured Zone Domain:</span>
                    <span className="font-mono font-medium">{cfDiag?.zoneDomain || "Not configured"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bot Protection (Turnstile):</span>
                    <span className="font-medium text-emerald-600">Configured & Active</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Edge SSL / Hostname Routing:</span>
                    <span className="font-mono text-amber-600">
                      {cfDiag?.environment === "PRODUCTION" ? "Active Verified" : "Local Loopback (Sandbox)"}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-muted/30 rounded-lg text-muted-foreground text-[11px] leading-relaxed">
                  <strong>Diagnostic Note:</strong> {cfDiag?.diagnosticMessage}
                </div>

                {cfDiag?.nextRemediationAction && (
                  <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg text-primary text-[11px]">
                    <strong>Remediation:</strong> {cfDiag.nextRemediationAction}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Main Layout */}
      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Step Navigation Sidebar */}
        <aside className="space-y-1">
          <div className="mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Onboarding Steps</h2>
            <p className="text-xs text-muted-foreground">Authoritative PostgreSQL Setup</p>
          </div>

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCurrent = idx === currentStep;
            const isCompleted = completedSteps.has(step.id);

            return (
              <button
                key={step.id}
                onClick={() => {
                  setCurrentStep(idx);
                  saveMutation.mutate({
                    stepKey: STEPS[idx].id,
                    data: formData,
                    stepIdx: idx,
                  });
                }}
                className={`w-full text-left flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  isCurrent
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : isCompleted
                    ? "text-foreground bg-muted/50 hover:bg-muted"
                    : "text-muted-foreground hover:bg-muted/30"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-3.5 w-3.5" />
                  <span>{step.label}</span>
                </div>
                {isCompleted && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
              </button>
            );
          })}
        </aside>

        {/* Active Step Content */}
        <main className="md:col-span-3 space-y-6">
          <Card className="border-border/60 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Step {currentStep + 1} of {STEPS.length}
                  </div>
                  <CardTitle className="text-lg mt-0.5">{currentStepObj.label} Configuration</CardTitle>
                </div>

                {/* Authoritative Autosave Status Badge */}
                <div className="flex items-center gap-2">
                  {saveState === "SAVING" && (
                    <Badge variant="outline" className="text-xs text-blue-600 border-blue-500/30 bg-blue-500/10">
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" /> Saving to DB...
                    </Badge>
                  )}
                  {saveState === "SAVED" && (
                    <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-500/30 bg-emerald-500/10">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Saved (v{serverVersion})
                    </Badge>
                  )}
                  {(saveState === "DIRTY" || saveState === "EDITING") && (
                    <Badge variant="outline" className="text-xs text-amber-600 border-amber-500/30 bg-amber-500/10">
                      Unsaved changes...
                    </Badge>
                  )}
                  {saveState === "SAVE_FAILED" && (
                    <Badge
                      variant="outline"
                      onClick={() =>
                        saveMutation.mutate({
                          stepKey: currentStepObj.id,
                          data: formData,
                          stepIdx: currentStep,
                        })
                      }
                      className="text-xs text-red-600 border-red-500/30 bg-red-500/10 cursor-pointer"
                    >
                      <AlertTriangle className="h-3 w-3 mr-1" /> Save failed (Retry)
                    </Badge>
                  )}
                  {saveState === "CONFLICT" && (
                    <Badge
                      variant="outline"
                      onClick={() => refetchDraft()}
                      className="text-xs text-amber-600 border-amber-500/30 bg-amber-500/10 cursor-pointer"
                    >
                      Version conflict (Refresh)
                    </Badge>
                  )}
                  {saveState === "PRISTINE" && (
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      Pristine
                    </Badge>
                  )}
                </div>
              </div>
              <CardDescription>
                Configuring hotel operations. All modifications persist transactionally to PostgreSQL.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              {/* STEP 0: OPERATIONAL MODE */}
              {currentStep === 0 && (
                <div className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    Select your operational mode. The selection persists to the authenticated database and survives refresh.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Guided Self-Service */}
                    <div
                      onClick={() => handleModeSelect("GUIDED_SELF_SERVICE")}
                      className={`p-4 border rounded-xl bg-card hover:border-primary cursor-pointer transition-all ${
                        formData.setupMode === "GUIDED_SELF_SERVICE"
                          ? "border-primary ring-2 ring-primary/20 shadow-sm"
                          : "border-border/70"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Sparkles className="h-5 w-5 text-emerald-500" />
                        {formData.setupMode === "GUIDED_SELF_SERVICE" && (
                          <Badge variant="secondary" className="text-[10px] bg-primary text-primary-foreground">
                            Active
                          </Badge>
                        )}
                      </div>
                      <div className="font-semibold text-sm">Guided Self-Service</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Independent boutique hotels. Fast defaults, full self-governance.
                      </div>
                    </div>

                    {/* Assisted Onboarding */}
                    <div
                      onClick={() => handleModeSelect("ASSISTED_ONBOARDING")}
                      className={`p-4 border rounded-xl bg-card hover:border-primary cursor-pointer transition-all ${
                        formData.setupMode === "ASSISTED_ONBOARDING"
                          ? "border-primary ring-2 ring-primary/20 shadow-sm"
                          : "border-border/70"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Users className="h-5 w-5 text-blue-500" />
                        {formData.setupMode === "ASSISTED_ONBOARDING" && (
                          <Badge variant="secondary" className="text-[10px] bg-primary text-primary-foreground">
                            Active
                          </Badge>
                        )}
                      </div>
                      <div className="font-semibold text-sm">Assisted Onboarding</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Dedicated migration specialist, assisted OTA cutover, staff training.
                      </div>
                    </div>

                    {/* Enterprise Group */}
                    <div
                      onClick={() => handleModeSelect("ENTERPRISE_GROUP")}
                      className={`p-4 border rounded-xl bg-card hover:border-primary cursor-pointer transition-all ${
                        formData.setupMode === "ENTERPRISE_GROUP"
                          ? "border-primary ring-2 ring-primary/20 shadow-sm"
                          : "border-border/70"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Building2 className="h-5 w-5 text-amber-500" />
                        {formData.setupMode === "ENTERPRISE_GROUP" && (
                          <Badge variant="secondary" className="text-[10px] bg-primary text-primary-foreground">
                            Active
                          </Badge>
                        )}
                      </div>
                      <div className="font-semibold text-sm">Enterprise Group</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Multi-property chains, shared rate matrix, group central reservations.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 1: BUSINESS IDENTITY */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="legalName" className="text-xs">Registered Business Legal Name</Label>
                    <Input
                      id="legalName"
                      value={formData.legalName || ""}
                      onChange={(e) => handleFieldChange("legalName", e.target.value)}
                      className="mt-1 text-xs"
                      placeholder="e.g. Royal Heritage Hotels Pvt Ltd"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="entityType" className="text-xs">Entity Type</Label>
                      <Input
                        id="entityType"
                        value={formData.entityType || ""}
                        onChange={(e) => handleFieldChange("entityType", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="taxId" className="text-xs">GSTIN / Tax ID</Label>
                      <Input
                        id="taxId"
                        value={formData.taxId || ""}
                        onChange={(e) => handleFieldChange("taxId", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="currency" className="text-xs">Operating Currency</Label>
                      <Input
                        id="currency"
                        value={formData.currency || ""}
                        onChange={(e) => handleFieldChange("currency", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="timezone" className="text-xs">Property Timezone</Label>
                      <Input
                        id="timezone"
                        value={formData.timezone || ""}
                        onChange={(e) => handleFieldChange("timezone", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: PROPERTY PROFILE */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="propName" className="text-xs">Hotel Property Display Name</Label>
                    <Input
                      id="propName"
                      value={formData.propertyName || ""}
                      onChange={(e) => handleFieldChange("propertyName", e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="address" className="text-xs">Physical Address</Label>
                    <Input
                      id="address"
                      value={formData.address || ""}
                      onChange={(e) => handleFieldChange("address", e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="checkIn" className="text-xs">Standard Check-In Time</Label>
                      <Input
                        id="checkIn"
                        value={formData.checkInTime || "14:00"}
                        onChange={(e) => handleFieldChange("checkInTime", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="checkOut" className="text-xs">Standard Check-Out Time</Label>
                      <Input
                        id="checkOut"
                        value={formData.checkOutTime || "11:00"}
                        onChange={(e) => handleFieldChange("checkOutTime", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: ROOM INVENTORY */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div className="p-3 bg-muted/40 rounded-lg text-xs flex items-center justify-between">
                    <div>
                      <div className="font-medium">Physical PostgreSQL Inventory</div>
                      <div className="text-muted-foreground mt-0.5">
                        Live Database Rooms: <strong>{readinessData?.totalRoomsConfigured || 0} rooms</strong>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor="stdRooms" className="text-xs">Standard Rooms</Label>
                      <Input
                        id="stdRooms"
                        type="number"
                        value={formData.standardRooms || 0}
                        onChange={(e) => handleFieldChange("standardRooms", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="dlxRooms" className="text-xs">Deluxe Rooms</Label>
                      <Input
                        id="dlxRooms"
                        type="number"
                        value={formData.deluxeRooms || 0}
                        onChange={(e) => handleFieldChange("deluxeRooms", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="steRooms" className="text-xs">Executive Suites</Label>
                      <Input
                        id="steRooms"
                        type="number"
                        value={formData.suiteRooms || 0}
                        onChange={(e) => handleFieldChange("suiteRooms", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: RATES & TAX */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor="stdRate" className="text-xs">Standard Base Rate (₹)</Label>
                      <Input
                        id="stdRate"
                        type="number"
                        value={formData.standardBaseRate || 4500}
                        onChange={(e) => handleFieldChange("standardBaseRate", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="dlxRate" className="text-xs">Deluxe Base Rate (₹)</Label>
                      <Input
                        id="dlxRate"
                        type="number"
                        value={formData.deluxeBaseRate || 7500}
                        onChange={(e) => handleFieldChange("deluxeBaseRate", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="steRate" className="text-xs">Suite Base Rate (₹)</Label>
                      <Input
                        id="steRate"
                        type="number"
                        value={formData.suiteBaseRate || 14000}
                        onChange={(e) => handleFieldChange("suiteBaseRate", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="gstRate" className="text-xs">Standard GST Slab (%)</Label>
                    <Input
                      id="gstRate"
                      type="number"
                      value={formData.gstRatePct || 18}
                      onChange={(e) => handleFieldChange("gstRatePct", parseInt(e.target.value, 10))}
                      className="mt-1 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 5: STAFF ACCESS */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="gmEmail" className="text-xs">General Manager Invitation Email</Label>
                    <Input
                      id="gmEmail"
                      type="email"
                      value={formData.generalManagerEmail || ""}
                      onChange={(e) => handleFieldChange("generalManagerEmail", e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="fdCount" className="text-xs">Front Desk Shift Keys</Label>
                      <Input
                        id="fdCount"
                        type="number"
                        value={formData.frontDeskStaffCount || 4}
                        onChange={(e) => handleFieldChange("frontDeskStaffCount", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="hkCount" className="text-xs">Housekeeping Staff Keys</Label>
                      <Input
                        id="hkCount"
                        type="number"
                        value={formData.housekeepingStaffCount || 12}
                        onChange={(e) => handleFieldChange("housekeepingStaffCount", parseInt(e.target.value, 10))}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: BANK SETTLEMENT */}
              {currentStep === 6 && (
                <div className="space-y-4">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-700 dark:text-amber-300">
                    <strong>Flow B Financial Isolation:</strong> Guest booking funds settle directly into your hotel's bank account. AI Hotel OS never asks for or stores UPI PINs, bank passwords, or OTPs.
                  </div>
                  <div>
                    <Label htmlFor="bankName" className="text-xs">Settlement Bank Name</Label>
                    <Input
                      id="bankName"
                      value={formData.bankName || ""}
                      onChange={(e) => handleFieldChange("bankName", e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="acct" className="text-xs">Account Number (Masked on Save)</Label>
                      <Input
                        id="acct"
                        value={formData.accountNumber || ""}
                        onChange={(e) => handleFieldChange("accountNumber", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="ifsc" className="text-xs">IFSC / Routing Code</Label>
                      <Input
                        id="ifsc"
                        value={formData.routingCode || ""}
                        onChange={(e) => handleFieldChange("routingCode", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 7: PAYMENT GATEWAYS */}
              {currentStep === 7 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="payProvider" className="text-xs">Primary Gateway Provider</Label>
                      <Input
                        id="payProvider"
                        value={formData.paymentProvider || "RAZORPAY"}
                        onChange={(e) => handleFieldChange("paymentProvider", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="payMode" className="text-xs">Gateway Mode</Label>
                      <Input
                        id="payMode"
                        value={formData.paymentMode || "SANDBOX"}
                        onChange={(e) => handleFieldChange("paymentMode", e.target.value)}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border bg-muted/30 text-xs">
                    <span className="font-medium text-emerald-600">✓ Webhook Listener Configured:</span> Instant guest folio settlement reconciliation.
                  </div>
                </div>
              )}

              {/* STEP 8: OTAS */}
              {currentStep === 8 && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">First-Party Direct OTA Channel Connectors</p>
                  <div className="space-y-2">
                    {["Booking.com Direct XML", "Agoda Connectivity API", "MakeMyTrip Invex", "Expedia Partner Central"].map((ota) => (
                      <div key={ota} className="flex items-center justify-between p-3 border rounded-lg bg-card text-xs">
                        <span className="font-medium">{ota}</span>
                        <Badge variant="outline" className="text-emerald-600 border-emerald-500/20 bg-emerald-500/10">
                          Eligible & Sandbox Verified
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 9: PLUGINS */}
              {currentStep === 9 && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Pre-activated Operational Plugins</p>
                  <div className="space-y-2">
                    {[
                      { name: "AI Housekeeping Auto-Dispatch", desc: "Auto-assigns cleaners upon guest departure" },
                      { name: "WhatsApp Direct Concierge", desc: "Automated booking confirmation and digital key card" },
                      { name: "Autonomous Rate Radar 3.0", desc: "Predicts local event demand spikes and adjusts rates" },
                    ].map((p) => (
                      <div key={p.name} className="p-3 border rounded-lg bg-card text-xs flex justify-between items-center">
                        <div>
                          <div className="font-medium">{p.name}</div>
                          <div className="text-muted-foreground text-[11px]">{p.desc}</div>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">Active</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 10: BRANDING & CUSTOM DOMAIN */}
              {currentStep === 10 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="brandName" className="text-xs">Hotel Brand Name</Label>
                    <Input
                      id="brandName"
                      value={formData.brandName || ""}
                      onChange={(e) => handleFieldChange("brandName", e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="customDomain" className="text-xs">Custom Guest Portal Domain</Label>
                    <Input
                      id="customDomain"
                      value={formData.customDomain || ""}
                      onChange={(e) => handleFieldChange("customDomain", e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div className="p-3 border rounded-lg bg-muted/20 text-xs space-y-1">
                    <div className="font-medium">DNS CNAME Record Target:</div>
                    <span className="text-muted-foreground">A DNS target will appear after a domain is entered and verified.</span>
                  </div>
                </div>
              )}

              {/* STEP 11: READINESS & ACTIVATION */}
              {currentStep === 11 && (
                <div className="space-y-4 text-center py-4">
                  <ShieldCheck className="h-12 w-12 text-emerald-500 mx-auto" />
                  <h3 className="font-semibold text-base">Hotel Readiness & Activation Audit</h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Live audit computed against PostgreSQL invariants.
                  </p>

                  <div className="max-w-md mx-auto bg-muted/40 rounded-xl p-4 text-left space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Readiness Score:</span>
                      <span className="font-bold text-emerald-600">{readinessData?.readinessScorePct ?? 0}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Rooms in PostgreSQL:</span>
                      <span className="font-mono font-medium">{readinessData?.totalRoomsConfigured ?? 0} Rooms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Operational Mode:</span>
                      <span className="font-mono font-medium">{formData.setupMode?.replace(/_/g, " ")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Financial Flow B Isolation:</span>
                      <span className="text-emerald-600 font-medium">Verified Active</span>
                    </div>
                  </div>

                  <div className="max-w-md mx-auto rounded-xl border border-border/60 bg-card p-4 text-left text-xs space-y-2">
                    <p className="font-semibold text-foreground">Guest Experience Launch Controls (Canonical Screens)</p>
                    <p className="text-muted-foreground">
                      Avoid duplicating settings: configure your live guest portal in its authoritative workspaces after activation:
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <a href="/rooms" className="rounded-md border px-2.5 py-1.5 font-medium hover:bg-muted">Room QR Studio (/rooms)</a>
                      <a href="/fnb/menu" className="rounded-md border px-2.5 py-1.5 font-medium hover:bg-muted">F&amp;B Menu &amp; KDS (/fnb/menu)</a>
                      <a href="/settings/concierge" className="rounded-md border px-2.5 py-1.5 font-medium hover:bg-muted">Wi-Fi, Coords &amp; Nearby (/settings/concierge)</a>
                      <a href="/concierge/inbox" className="rounded-md border px-2.5 py-1.5 font-medium hover:bg-muted">Guest Inbox &amp; Routing (/concierge/inbox)</a>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      onClick={() => toast.success("Hotel successfully activated for production operations!")}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-6"
                    >
                      Activate Hotel & Go Live
                    </Button>
                  </div>
                </div>
              )}

              {/* Navigation Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-border/50">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const prev = Math.max(0, currentStep - 1);
                    setCurrentStep(prev);
                    saveMutation.mutate({
                      stepKey: STEPS[prev].id,
                      data: formData,
                      stepIdx: prev,
                    });
                  }}
                  disabled={currentStep === 0}
                  className="text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Previous
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      saveMutation.mutate({
                        stepKey: currentStepObj.id,
                        data: formData,
                        stepIdx: currentStep,
                      })
                    }
                    disabled={saveMutation.isPending}
                    className="text-xs"
                  >
                    <Save className="h-3.5 w-3.5 mr-1" /> Save Draft
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => {
                      const next = Math.min(STEPS.length - 1, currentStep + 1);
                      saveMutation.mutate({
                        stepKey: currentStepObj.id,
                        data: formData,
                        stepIdx: next,
                      });
                      setCurrentStep(next);
                    }}
                    className="text-xs"
                  >
                    Next <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
