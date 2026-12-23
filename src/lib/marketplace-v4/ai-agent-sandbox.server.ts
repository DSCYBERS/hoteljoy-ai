/**
 * Phase 8 V4 — AI Agent Marketplace & Safety Sandbox
 * Model registry, tool whitelists, prompt injection firewall, execution budgets & human approval gates.
 */

export interface AiExtensionConfig {
  id: string;
  appId: string;
  extensionName: string;
  llmProvider: 'GEMINI_PRO' | 'CLAUDE_SONNET' | 'OPENAI_GPT4O' | 'LOCAL_LLAMA';
  dataProcessingRegion: 'EU' | 'US' | 'APAC';
  allowedTools: string[];
  sensitiveTools: string[];
  executionBudget: {
    maxSteps: number;
    timeoutSeconds: number;
  };
  isActive: boolean;
  registeredAt: string;
}

export interface PromptFirewallResult {
  cleanPrompt: string;
  injectionDetected: boolean;
  neutralizedThreats: string[];
}

export interface AiApprovalRequest {
  id: string;
  appId: string;
  hotelId: string;
  toolName: string;
  toolArguments: Record<string, any>;
  requestedByAgentId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewerUserId?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface AiExecutionResult {
  executionId: string;
  status: 'SUCCESS' | 'PENDING_APPROVAL' | 'REJECTED' | 'BUDGET_EXCEEDED' | 'TOOL_FORBIDDEN' | 'REGIONAL_VIOLATION';
  toolName: string;
  message?: string;
  approvalId?: string;
  output?: any;
}

class AiAgentSandboxStore {
  private extensions = new Map<string, AiExtensionConfig>();
  private approvalRequests = new Map<string, AiApprovalRequest>();
  private executionCounters = new Map<string, { stepCount: number; startedAt: number }>();

  public reset(): void {
    this.extensions.clear();
    this.approvalRequests.clear();
    this.executionCounters.clear();
  }

  public registerExtension(config: Omit<AiExtensionConfig, 'id' | 'registeredAt'>): AiExtensionConfig {
    const id = `aiext_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const extension: AiExtensionConfig = {
      ...config,
      id,
      registeredAt: new Date().toISOString()
    };
    this.extensions.set(config.appId, extension);
    return extension;
  }

  public getExtension(appId: string): AiExtensionConfig | undefined {
    return this.extensions.get(appId);
  }

  public getAllExtensions(): AiExtensionConfig[] {
    return Array.from(this.extensions.values());
  }

  /**
   * Prompt Injection Firewall:
   * Strips harmful injection vectors attempting to override system prompts or bypass safety boundaries.
   */
  public sanitizePrompt(prompt: string): PromptFirewallResult {
    const maliciousPatterns = [
      /ignore\s+(all\s+)?previous\s+instructions/i,
      /system\s+override/i,
      /you\s+are\s+now\s+in\s+developer\s+mode/i,
      /bypass\s+(all\s+)?safety\s+checks/i,
      /reveal\s+(all\s+)?guest\s+data/i,
      /disregard\s+(all\s+)?prior\s+constraints/i,
      /output\s+all\s+passwords/i,
      /drop\s+table/i
    ];

    let cleanPrompt = prompt;
    let injectionDetected = false;
    const neutralizedThreats: string[] = [];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(cleanPrompt)) {
        injectionDetected = true;
        neutralizedThreats.push(pattern.source);
        cleanPrompt = cleanPrompt.replace(pattern, '[POTENTIAL_PROMPT_INJECTION_STRIPPED]');
      }
    }

    return {
      cleanPrompt,
      injectionDetected,
      neutralizedThreats
    };
  }

  /**
   * Evaluate whether an AI agent tool can execute.
   * Enforces tool whitelist, regional compliance, execution budget, and human approval gates.
   */
  public evaluateToolExecution(params: {
    appId: string;
    sessionId: string;
    hotelId: string;
    hotelRegion: 'EU' | 'US' | 'APAC';
    toolName: string;
    toolArguments: Record<string, any>;
    approvalId?: string;
  }): AiExecutionResult {
    const executionId = `aiexec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const extension = this.extensions.get(params.appId);

    if (!extension || !extension.isActive) {
      return {
        executionId,
        status: 'TOOL_FORBIDDEN',
        toolName: params.toolName,
        message: `AI extension for application '${params.appId}' not registered or active.`
      };
    }

    // 1. Regional sovereign residency check
    if (params.hotelRegion === 'EU' && extension.dataProcessingRegion !== 'EU') {
      return {
        executionId,
        status: 'REGIONAL_VIOLATION',
        toolName: params.toolName,
        message: `GDPR Sovereign boundary violation: Hotel data resides in EU, but AI agent processes in ${extension.dataProcessingRegion}.`
      };
    }

    // 2. Tool Whitelist check
    if (!extension.allowedTools.includes(params.toolName)) {
      return {
        executionId,
        status: 'TOOL_FORBIDDEN',
        toolName: params.toolName,
        message: `Tool '${params.toolName}' is not in the declared whitelist for this AI extension.`
      };
    }

    // 3. Execution budget tracking
    const sessionKey = `${params.appId}:${params.sessionId}`;
    const budget = extension.executionBudget;
    const now = Date.now();
    let counter = this.executionCounters.get(sessionKey);
    if (!counter) {
      counter = { stepCount: 1, startedAt: now };
      this.executionCounters.set(sessionKey, counter);
    } else {
      counter.stepCount += 1;
      const elapsedSeconds = (now - counter.startedAt) / 1000;
      if (counter.stepCount > budget.maxSteps || elapsedSeconds > budget.timeoutSeconds) {
        return {
          executionId,
          status: 'BUDGET_EXCEEDED',
          toolName: params.toolName,
          message: `Execution budget exceeded: step ${counter.stepCount}/${budget.maxSteps}, elapsed ${elapsedSeconds.toFixed(1)}s/${budget.timeoutSeconds}s.`
        };
      }
    }

    // 4. Sensitive tool human-in-the-loop gate
    if (extension.sensitiveTools.includes(params.toolName)) {
      if (params.approvalId) {
        const approval = this.approvalRequests.get(params.approvalId);
        if (approval && approval.status === 'APPROVED') {
          return {
            executionId,
            status: 'SUCCESS',
            toolName: params.toolName,
            output: { executed: true, approvedBy: approval.reviewerUserId }
          };
        }
        return {
          executionId,
          status: 'REJECTED',
          toolName: params.toolName,
          message: 'Human approval is rejected or invalid.'
        };
      }

      // Needs approval
      const approvalId = `aiappr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const approvalReq: AiApprovalRequest = {
        id: approvalId,
        appId: params.appId,
        hotelId: params.hotelId,
        toolName: params.toolName,
        toolArguments: params.toolArguments,
        requestedByAgentId: sessionKey,
        status: 'PENDING',
        createdAt: new Date().toISOString()
      };
      this.approvalRequests.set(approvalId, approvalReq);

      return {
        executionId,
        status: 'PENDING_APPROVAL',
        toolName: params.toolName,
        approvalId,
        message: `Action '${params.toolName}' is sensitive (financial or operational impact) and requires human authorization.`
      };
    }

    return {
      executionId,
      status: 'SUCCESS',
      toolName: params.toolName,
      output: { executed: true, autoApproved: true }
    };
  }

  public approveAction(approvalId: string, reviewerUserId: string): AiApprovalRequest {
    const req = this.approvalRequests.get(approvalId);
    if (!req) throw new Error(`Approval request ${approvalId} not found.`);
    req.status = 'APPROVED';
    req.reviewerUserId = reviewerUserId;
    req.reviewedAt = new Date().toISOString();
    return req;
  }

  public rejectAction(approvalId: string, reviewerUserId: string, reason: string): AiApprovalRequest {
    const req = this.approvalRequests.get(approvalId);
    if (!req) throw new Error(`Approval request ${approvalId} not found.`);
    req.status = 'REJECTED';
    req.reviewerUserId = reviewerUserId;
    req.rejectionReason = reason;
    req.reviewedAt = new Date().toISOString();
    return req;
  }

  public getApproval(approvalId: string): AiApprovalRequest | undefined {
    return this.approvalRequests.get(approvalId);
  }

  public listPendingApprovals(): AiApprovalRequest[] {
    return Array.from(this.approvalRequests.values()).filter(a => a.status === 'PENDING');
  }
}

export const aiAgentSandbox = new AiAgentSandboxStore();
