import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  ORDERED_SETUP_STEPS,
  type SetupMode,
  type SetupStepKey,
} from "./saas-setup.server";

export const getOnboardingDraft = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { getOrCreateSetupDraft } = await import("./saas-setup.server");
    const draft = await getOrCreateSetupDraft(userId);
    return { draft, steps: ORDERED_SETUP_STEPS };
  });

export const saveOnboardingStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        stepKey: z.enum([
          "WELCOME_MODE",
          "BUSINESS_IDENTITY",
          "PROPERTY_PROFILE",
          "ROOM_INVENTORY",
          "RATES_AND_TAXES",
          "STAFF_ACCESS",
          "BANK_SETTLEMENT",
          "PAYMENT_GATEWAY",
          "OTA_CHANNELS",
          "PLUGIN_MARKETPLACE",
          "BRANDING_AND_DOMAIN",
          "READINESS_AND_ACTIVATION",
        ]),
        stepData: z.record(z.string(), z.unknown()),
        setupMode: z
          .enum(["GUIDED_SELF_SERVICE", "ASSISTED_ONBOARDING", "ENTERPRISE_GROUP"])
          .optional(),
        currentStepIndex: z.number().int().min(0).max(11).optional(),
        expectedVersion: z.number().int().optional(),
      })
      .parse(d)
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { saveSetupDraftStep } = await import("./saas-setup.server");
    const result = await saveSetupDraftStep({
      ownerUserId: userId,
      stepKey: data.stepKey as SetupStepKey,
      stepData: data.stepData,
      expectedVersion: data.expectedVersion,
      currentStepIndex: data.currentStepIndex,
      setupMode: data.setupMode as SetupMode,
    });
    return result;
  });

export const getCloudflareDiagnosticsFn = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async () => {
  const { getCloudflareDiagnostics } = await import("./saas-setup.server");
  return getCloudflareDiagnostics();
});

export const run85KeysPilotFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { runIdempotent85KeysPilot } = await import("./saas-setup.server");
    const result = await runIdempotent85KeysPilot(userId);
    return result;
  });

export const evaluateHotelReadiness = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId, supabase } = context;
    const { getOrCreateSetupDraft } = await import("./saas-setup.server");
    const draft = await getOrCreateSetupDraft(userId);

    // Fetch live room count from database
    const { data: rooms } = await supabase.from("rooms").select("id");
    const totalRooms = rooms?.length || 0;

    const completed = new Set(draft.completed_steps || []);
    const blockers: string[] = [];

    if (!completed.has("WELCOME_MODE")) blockers.push("Operational mode not selected");
    if (!completed.has("BUSINESS_IDENTITY")) blockers.push("Business legal identity incomplete");
    if (!completed.has("PROPERTY_PROFILE")) blockers.push("Property profile details missing");
    if (totalRooms < 1) blockers.push("No rooms configured in inventory");
    if (!completed.has("RATES_AND_TAXES")) blockers.push("Base rate plans and tax configuration missing");
    if (!completed.has("BANK_SETTLEMENT")) blockers.push("Settlement bank details required for guest folio payouts");

    const isReady = blockers.length === 0;

    return {
      decision: isReady ? "READY_FOR_ACTIVATION" : "BLOCKED_PENDING_REQUIREMENTS",
      readinessScorePct: Math.round(((12 - blockers.length) / 12) * 100),
      totalRoomsConfigured: totalRooms,
      blockers,
      completedSteps: Array.from(completed),
      setupMode: draft.setup_mode,
    };
  });
