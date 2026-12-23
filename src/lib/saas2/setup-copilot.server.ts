/**
 * AI HOTEL OS — SAAS 2.0 GOVERNED AI SETUP COPILOT
 * Enforces Draft-Review-Act pattern:
 * USER REQUEST -> AI STRUCTURED DRAFT -> DETERMINISTIC VALIDATION -> DIFF PREVIEW ->
 * PERMISSION CHECK -> HUMAN APPROVAL -> CANONICAL API EXECUTION -> READBACK -> AUDIT.
 *
 * Invariants:
 * - AI cannot execute arbitrary SQL.
 * - AI cannot mint credentials.
 * - AI cannot self-approve activation.
 * - Bank changes and live OTA cutovers require strict human MFA in dedicated screens.
 */

export type AssistantType =
  | "HotelSetupAssistant"
  | "BusinessIdentityGuide"
  | "RoomConfigurationAssistant"
  | "RateSetupAssistant"
  | "StaffRoleGuide"
  | "PaymentSetupGuide"
  | "OTAConnectionGuide"
  | "DomainSetupGuide"
  | "MigrationAssistant"
  | "LaunchReadinessExplainer";

export type CopilotRiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface CopilotToolContract<TInput = any, TOutput = any> {
  toolName: string;
  assistantType: AssistantType;
  requiredRole: string;
  riskLevel: CopilotRiskLevel;
  requiresHumanApproval: boolean;
  requiresMfa: boolean;
  validateInput: (input: TInput) => { valid: boolean; errors?: string[] };
  generateDraft: (input: TInput) => Promise<{ draft: any; diffPreview: any }>;
  executeCanonical: (draft: any, approverUserId: string) => Promise<TOutput>;
}

export interface CopilotDraftRecord {
  draftId: string;
  organizationId: string;
  propertyId?: string;
  assistantType: AssistantType;
  toolName: string;
  userRequest: string;
  structuredDraft: any;
  diffPreview: any;
  riskLevel: CopilotRiskLevel;
  requiresHumanApproval: boolean;
  requiresMfa: boolean;
  status: "PROPOSED" | "VALIDATED" | "APPROVED" | "REJECTED" | "EXECUTED";
  createdByUserId: string;
  approvedByUserId?: string;
  approvedAt?: string;
  executionResult?: any;
  createdAt: string;
}

class SetupCopilotService {
  private drafts: Map<string, CopilotDraftRecord> = new Map();
  private auditLog: Array<{ timestamp: string; draftId: string; action: string; actor: string }> = [];

  /**
   * Process a conversational request from the user into a structured, validated draft.
   */
  public async handleUserRequest(params: {
    assistantType: AssistantType;
    userRequest: string;
    organizationId: string;
    propertyId?: string;
    userId: string;
    userRole: string;
    toolContract: CopilotToolContract;
    rawInput: any;
  }): Promise<CopilotDraftRecord> {
    const { assistantType, userRequest, organizationId, propertyId, userId, userRole, toolContract, rawInput } = params;

    // Guardrail 1: Prohibit AI from attempting bank credential / payout changes in chat
    if (
      userRequest.toLowerCase().includes("change bank account") ||
      userRequest.toLowerCase().includes("update ifsc") ||
      userRequest.toLowerCase().includes("change payout destination") ||
      userRequest.toLowerCase().includes("enter card cvv")
    ) {
      throw new Error(
        "Bank account, payout, and card credential changes cannot be executed via AI chat. Use the Banking & Payments Center with MFA verification."
      );
    }

    // Guardrail 2: Prohibit arbitrary SQL or code execution
    if (
      userRequest.toLowerCase().includes("select * from") ||
      userRequest.toLowerCase().includes("drop table") ||
      userRequest.toLowerCase().includes("insert into")
    ) {
      throw new Error("Direct SQL execution is strictly prohibited. AI operates only via typed domain contracts.");
    }

    // Guardrail 3: Permission check for draft generation
    if (toolContract.requiredRole === "hotel_owner" && userRole !== "hotel_owner" && userRole !== "super_admin") {
      throw new Error(`Unauthorized: Role '${userRole}' cannot invoke tool '${toolContract.toolName}'`);
    }

    // Step 2 & 3: Deterministic Input Validation
    const validation = toolContract.validateInput(rawInput);
    if (!validation.valid) {
      throw new Error(`Draft validation failed: ${validation.errors?.join(", ")}`);
    }

    // Step 4: Generate Draft & Diff Preview
    const { draft, diffPreview } = await toolContract.generateDraft(rawInput);

    const draftRecord: CopilotDraftRecord = {
      draftId: `draft_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId,
      propertyId,
      assistantType,
      toolName: toolContract.toolName,
      userRequest,
      structuredDraft: draft,
      diffPreview,
      riskLevel: toolContract.riskLevel,
      requiresHumanApproval: toolContract.requiresHumanApproval,
      requiresMfa: toolContract.requiresMfa,
      status: "PROPOSED",
      createdByUserId: userId,
      createdAt: new Date().toISOString(),
    };

    this.drafts.set(draftRecord.draftId, draftRecord);
    this.auditLog.push({
      timestamp: new Date().toISOString(),
      draftId: draftRecord.draftId,
      action: "DRAFT_PROPOSED",
      actor: userId,
    });

    return draftRecord;
  }

  /**
   * Human Approval & Canonical Execution Step
   */
  public async approveAndExecuteDraft(params: {
    draftId: string;
    approverUserId: string;
    approverRole: string;
    toolContract: CopilotToolContract;
    mfaVerified?: boolean;
  }): Promise<{ status: "EXECUTED"; result: any }> {
    const { draftId, approverUserId, approverRole, toolContract, mfaVerified } = params;

    const record = this.drafts.get(draftId);
    if (!record) {
      throw new Error(`Draft not found: ${draftId}`);
    }

    if (record.status === "EXECUTED") {
      return { status: "EXECUTED", result: record.executionResult };
    }

    // Invariant: AI cannot self-approve
    if (approverUserId === "ai_agent" || approverUserId === "system") {
      throw new Error("AI or system agents cannot self-approve copilot drafts. Explicit human approval is required.");
    }

    // Role check for approval
    if (toolContract.requiredRole === "hotel_owner" && approverRole !== "hotel_owner" && approverRole !== "super_admin") {
      throw new Error("Only a verified Hotel Owner or Super Admin can approve this setup action.");
    }

    // MFA Check if required
    if (record.requiresMfa && !mfaVerified) {
      throw new Error("MFA step-up authentication is mandatory to approve this high-risk action.");
    }

    // Canonical API Execution
    record.status = "APPROVED";
    record.approvedByUserId = approverUserId;
    record.approvedAt = new Date().toISOString();

    const result = await toolContract.executeCanonical(record.structuredDraft, approverUserId);
    record.executionResult = result;
    record.status = "EXECUTED";

    this.auditLog.push({
      timestamp: new Date().toISOString(),
      draftId: record.draftId,
      action: "DRAFT_APPROVED_AND_EXECUTED",
      actor: approverUserId,
    });

    return { status: "EXECUTED", result };
  }

  public getDraft(draftId: string): CopilotDraftRecord | undefined {
    return this.drafts.get(draftId);
  }

  public getAuditLog() {
    return [...this.auditLog];
  }

  public reset(): void {
    this.drafts.clear();
    this.auditLog = [];
  }
}

export const setupCopilot = new SetupCopilotService();
