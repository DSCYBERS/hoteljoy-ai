/**
 * Hotel Onboarding Wizard State Machine
 * 
 * Coordinates the 12 self-service onboarding stages with progress autosave,
 * draft validation, missing field detection, and step resumption.
 */

export type OnboardingSetupMode = 
  | 'GUIDED_SELF_SERVICE' 
  | 'ASSISTED_ONBOARDING' 
  | 'ENTERPRISE_GROUP';

export type OnboardingStepName =
  | 'WELCOME_MODE'
  | 'BUSINESS_IDENTITY'
  | 'PROPERTY_PROFILE'
  | 'ROOM_INVENTORY'
  | 'RATES_AND_TAXES'
  | 'STAFF_ACCESS'
  | 'BANK_SETTLEMENT'
  | 'PAYMENT_GATEWAY'
  | 'OTA_CHANNELS'
  | 'PLUGIN_MARKETPLACE'
  | 'BRANDING_AND_DOMAIN'
  | 'READINESS_AND_ACTIVATION';

export const ORDERED_ONBOARDING_STEPS: OnboardingStepName[] = [
  'WELCOME_MODE',
  'BUSINESS_IDENTITY',
  'PROPERTY_PROFILE',
  'ROOM_INVENTORY',
  'RATES_AND_TAXES',
  'STAFF_ACCESS',
  'BANK_SETTLEMENT',
  'PAYMENT_GATEWAY',
  'OTA_CHANNELS',
  'PLUGIN_MARKETPLACE',
  'BRANDING_AND_DOMAIN',
  'READINESS_AND_ACTIVATION',
];

export interface OnboardingDraftRecord {
  draftId: string;
  organizationId: string;
  propertyId?: string;
  setupMode: OnboardingSetupMode;
  currentStepIndex: number;
  completedSteps: OnboardingStepName[];
  stepData: Partial<Record<OnboardingStepName, Record<string, any>>>;
  status: 'IN_PROGRESS' | 'READY_FOR_AUDIT' | 'ACTIVATED' | 'ABANDONED';
  missingRequirements: string[];
  lastSavedAt: string;
}

export class HotelOnboardingWizardService {
  private drafts = new Map<string, OnboardingDraftRecord>(); // draftId -> record
  private orgDraftIndex = new Map<string, string>(); // orgId -> draftId

  public initializeDraft(params: {
    organizationId: string;
    setupMode?: OnboardingSetupMode;
    initialData?: Record<string, unknown>;
  }): OnboardingDraftRecord {
    const existingDraftId = this.orgDraftIndex.get(params.organizationId);
    if (existingDraftId && this.drafts.has(existingDraftId)) {
      return this.drafts.get(existingDraftId)!;
    }

    const draftId = `draft_${params.organizationId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}_${Date.now()}`;
    const draft: OnboardingDraftRecord = {
      draftId,
      organizationId: params.organizationId,
      setupMode: params.setupMode ?? 'GUIDED_SELF_SERVICE',
      currentStepIndex: 0,
      completedSteps: [],
      stepData: {
        WELCOME_MODE: { setupMode: params.setupMode ?? 'GUIDED_SELF_SERVICE', ...params.initialData },
      },
      status: 'IN_PROGRESS',
      missingRequirements: [
        'Legal business entity name is required',
        'Property name and physical address are required',
        'At least one guestroom must be configured in inventory',
        'Settlement bank account details are required for guest folio payouts',
      ],
      lastSavedAt: new Date().toISOString(),
    };

    this.drafts.set(draftId, draft);
    this.orgDraftIndex.set(params.organizationId, draftId);
    return draft;
  }

  /**
   * Autosaves step progress and validates requirements
   */
  public saveStepProgress(params: {
    draftId: string;
    step: OnboardingStepName;
    payload: Record<string, unknown>;
    markCompleted?: boolean;
  }): OnboardingDraftRecord {
    const draft = this.drafts.get(params.draftId);
    if (!draft) throw new Error(`Draft ${params.draftId} not found.`);

    draft.stepData[params.step] = {
      ...(draft.stepData[params.step] || {}),
      ...params.payload,
    };

    if (params.markCompleted && !draft.completedSteps.includes(params.step)) {
      draft.completedSteps.push(params.step);
    }

    // Determine next step index
    const stepIdx = ORDERED_ONBOARDING_STEPS.indexOf(params.step);
    if (stepIdx >= 0 && stepIdx < ORDERED_ONBOARDING_STEPS.length - 1) {
      draft.currentStepIndex = Math.max(draft.currentStepIndex, stepIdx + 1);
    }

    // Re-evaluate missing requirements
    draft.missingRequirements = this.computeMissingRequirements(draft);
    if (draft.missingRequirements.length === 0) {
      draft.status = 'READY_FOR_AUDIT';
    }

    draft.lastSavedAt = new Date().toISOString();
    return draft;
  }

  private computeMissingRequirements(draft: OnboardingDraftRecord): string[] {
    const missing: string[] = [];

    if (!draft.stepData.BUSINESS_IDENTITY?.legalName) {
      missing.push('Legal business entity name is required');
    }
    if (!draft.stepData.PROPERTY_PROFILE?.propertyName) {
      missing.push('Property name and physical address are required');
    }
    if (!draft.stepData.ROOM_INVENTORY?.totalRooms || Number(draft.stepData.ROOM_INVENTORY.totalRooms) <= 0) {
      missing.push('At least one guestroom must be configured in inventory');
    }
    if (
      !draft.stepData.BANK_SETTLEMENT?.accountNumber &&
      !draft.stepData.BANK_SETTLEMENT?.maskedAccount &&
      !draft.stepData.BANK_SETTLEMENT?.bankProfileId
    ) {
      missing.push('Settlement bank account details are required for guest folio payouts');
    }

    return missing;
  }

  public getDraft(draftId: string): OnboardingDraftRecord | undefined {
    return this.drafts.get(draftId);
  }

  public getDraftByOrg(organizationId: string): OnboardingDraftRecord | undefined {
    const draftId = this.orgDraftIndex.get(organizationId);
    return draftId ? this.drafts.get(draftId) : undefined;
  }

  public reset(): void {
    this.drafts.clear();
    this.orgDraftIndex.clear();
  }
}

export const hotelOnboardingWizard = new HotelOnboardingWizardService();
