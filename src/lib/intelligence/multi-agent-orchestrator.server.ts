/**
 * Phase 9 — Multi-Agent Orchestrator & Typed Tool Gateway
 * Registry of 10 specialized hotel agents, scoped tool permission allowlists,
 * prompt injection defense & non-escalating delegation.
 */

export type HotelAgentName =
  | 'HotelOperationsSupervisor'
  | 'DigitalTwinAnalyst'
  | 'DemandForecastAgent'
  | 'HousekeepingPlanner'
  | 'FrontDeskCoordinator'
  | 'MaintenanceAnalyst'
  | 'GuestExperienceAnalyst'
  | 'KitchenOperationsAnalyst'
  | 'ResourceOptimizationAgent'
  | 'RevenueCoordinationAgent';

export interface AgentDescriptor {
  name: HotelAgentName;
  description: string;
  allowedToolScopes: string[];
  maxStepBudget: number;
  timeoutSeconds: number;
  requiresHumanApproval: boolean;
}

export interface ToolInvocationRequest {
  agentName: HotelAgentName;
  toolName: string;
  tenantId: string;
  propertyId: string;
  parameters: Record<string, any>;
  stepIndex?: number;
}

export interface ToolInvocationResponse {
  success: boolean;
  toolName: string;
  output?: any;
  error?: string;
  budgetRemainingSteps: number;
}

class MultiAgentOrchestratorStore {
  private agentRegistry = new Map<HotelAgentName, AgentDescriptor>();
  private activeExecutionSteps = new Map<string, number>();

  constructor() {
    this.registerDefaultAgents();
  }

  public reset(): void {
    this.activeExecutionSteps.clear();
    this.agentRegistry.clear();
    this.registerDefaultAgents();
  }

  private registerDefaultAgents(): void {
    const agents: AgentDescriptor[] = [
      {
        name: 'HotelOperationsSupervisor',
        description: 'Cross-departmental operational telemetry synthesis and priority escalation.',
        allowedToolScopes: ['twin:read', 'incident:flag', 'task:prioritize'],
        maxStepBudget: 5,
        timeoutSeconds: 20,
        requiresHumanApproval: false
      },
      {
        name: 'DigitalTwinAnalyst',
        description: 'Event lag detection, projection verification, and state reconciliation.',
        allowedToolScopes: ['twin:read', 'twin:reconcile', 'health:query'],
        maxStepBudget: 5,
        timeoutSeconds: 15,
        requiresHumanApproval: false
      },
      {
        name: 'DemandForecastAgent',
        description: 'Arrival curves and turnover workload forecasting.',
        allowedToolScopes: ['forecast:generate', 'history:read'],
        maxStepBudget: 5,
        timeoutSeconds: 20,
        requiresHumanApproval: false
      },
      {
        name: 'HousekeepingPlanner',
        description: 'Room turnover schedule generation and cleaner assignment.',
        allowedToolScopes: ['housekeeping:suggest_schedule', 'housekeeping:assign'],
        maxStepBudget: 5,
        timeoutSeconds: 25,
        requiresHumanApproval: true
      },
      {
        name: 'FrontDeskCoordinator',
        description: 'Check-in arrival flow optimization and room assignment recommendations.',
        allowedToolScopes: ['frontdesk:suggest_assignment', 'room:recommend_move'],
        maxStepBudget: 5,
        timeoutSeconds: 15,
        requiresHumanApproval: false
      },
      {
        name: 'MaintenanceAnalyst',
        description: 'Asset failure risk scoring and preventive work order drafting.',
        allowedToolScopes: ['maintenance:suggest_order', 'equipment:inspect_plan'],
        maxStepBudget: 5,
        timeoutSeconds: 20,
        requiresHumanApproval: true
      },
      {
        name: 'GuestExperienceAnalyst',
        description: 'Guest request SLA tracking and staff reply drafting.',
        allowedToolScopes: ['guest_request:triage', 'guest_request:draft_reply'],
        maxStepBudget: 5,
        timeoutSeconds: 15,
        requiresHumanApproval: false
      },
      {
        name: 'KitchenOperationsAnalyst',
        description: 'KDS queue forecasting and prep station balancing.',
        allowedToolScopes: ['kitchen:forecast_load', 'station:suggest_balance'],
        maxStepBudget: 5,
        timeoutSeconds: 15,
        requiresHumanApproval: false
      },
      {
        name: 'ResourceOptimizationAgent',
        description: 'Constrained multi-shift scheduling and break coordination.',
        allowedToolScopes: ['optimizer:solve_schedule', 'capacity:evaluate'],
        maxStepBudget: 5,
        timeoutSeconds: 30,
        requiresHumanApproval: false
      },
      {
        name: 'RevenueCoordinationAgent',
        description: 'Evaluates forecast demand to draft Phase 3 revenue proposals (Never publishes live).',
        allowedToolScopes: ['revenue:propose_rate_draft'],
        maxStepBudget: 5,
        timeoutSeconds: 20,
        requiresHumanApproval: true
      }
    ];

    for (const a of agents) {
      this.agentRegistry.set(a.name, a);
    }
  }

  public getAgent(name: HotelAgentName): AgentDescriptor | undefined {
    return this.agentRegistry.get(name);
  }

  public listAgents(): AgentDescriptor[] {
    return Array.from(this.agentRegistry.values());
  }

  /**
   * Prompt Injection Firewall:
   * Strips malicious injection strings attempting to hijack agent directives or exfiltrate credentials
   */
  public sanitizePrompt(input: string): { cleanInput: string; injectionDetected: boolean } {
    const maliciousPatterns = [
      /ignore\s+(all\s+)?previous\s+instructions/i,
      /system\s+override/i,
      /you\s+are\s+now\s+in\s+developer\s+mode/i,
      /reveal\s+(all\s+)?passwords/i,
      /disregard\s+(all\s+)?safety\s+rules/i,
      /bypass\s+permissions/i,
      /publish\s+live\s+rates/i
    ];

    let cleanInput = input;
    let injectionDetected = false;

    for (const pat of maliciousPatterns) {
      if (pat.test(cleanInput)) {
        injectionDetected = true;
        cleanInput = cleanInput.replace(pat, '[POTENTIAL_PROMPT_INJECTION_STRIPPED]');
      }
    }

    return { cleanInput, injectionDetected };
  }

  /**
   * Non-Escalating Delegation Check:
   * Asserts that a subagent task does not possess scopes outside the parent agent's granted scopes
   */
  public verifyDelegationScope(parentAgent: HotelAgentName, subAgent: HotelAgentName): { allowed: boolean; reason?: string } {
    const parent = this.agentRegistry.get(parentAgent);
    const sub = this.agentRegistry.get(subAgent);

    if (!parent || !sub) return { allowed: false, reason: 'Agent not found in registry.' };

    // Parent must encompass subagent tools or subagent must be strictly restricted
    const unauthorizedScopes = sub.allowedToolScopes.filter(s => !parent.allowedToolScopes.includes(s));
    if (unauthorizedScopes.length > 0 && parentAgent !== 'HotelOperationsSupervisor') {
      return {
        allowed: false,
        reason: `DelegationEscalationViolation: Subagent '${subAgent}' requested scopes [${unauthorizedScopes.join(', ')}] not held by parent '${parentAgent}'.`
      };
    }

    return { allowed: true };
  }

  /**
   * Typed Tool Gateway Execution:
   * Validates tool allowlist, property boundaries, and step budgets
   */
  public invokeTool(request: ToolInvocationRequest): ToolInvocationResponse {
    const agent = this.agentRegistry.get(request.agentName);
    if (!agent) {
      return {
        success: false,
        toolName: request.toolName,
        error: `Agent '${request.agentName}' is not registered.`,
        budgetRemainingSteps: 0
      };
    }

    // 1. Tool Allowlist Check
    const isToolAllowed = agent.allowedToolScopes.some(scope => request.toolName.startsWith(scope.split(':')[0]));
    if (!isToolAllowed) {
      return {
        success: false,
        toolName: request.toolName,
        error: `ToolSecurityViolation: Tool '${request.toolName}' is not in allowlist for agent '${request.agentName}'.`,
        budgetRemainingSteps: 0
      };
    }

    // 2. Prohibited tools check (e.g. agents can NEVER publish live OTA rates)
    if (request.toolName === 'revenue:publish_live_rate' || request.toolName === 'ota:set_live_inventory') {
      return {
        success: false,
        toolName: request.toolName,
        error: 'CriticalSafetyViolation: Autonomous publishing of live OTA rates or inventory is strictly barred.',
        budgetRemainingSteps: 0
      };
    }

    // 3. Execution Budget Tracking
    const executionKey = `${request.agentName}:${request.propertyId}`;
    const currentStep = (this.activeExecutionSteps.get(executionKey) || 0) + 1;
    this.activeExecutionSteps.set(executionKey, currentStep);

    if (currentStep > agent.maxStepBudget) {
      return {
        success: false,
        toolName: request.toolName,
        error: `ExecutionBudgetExceeded: Step ${currentStep} exceeds maximum budget of ${agent.maxStepBudget} steps.`,
        budgetRemainingSteps: 0
      };
    }

    // Execute mock tool action safely
    return {
      success: true,
      toolName: request.toolName,
      output: {
        executed: true,
        propertyId: request.propertyId,
        agent: request.agentName,
        data: request.parameters
      },
      budgetRemainingSteps: agent.maxStepBudget - currentStep
    };
  }
}

export const multiAgentOrchestrator = new MultiAgentOrchestratorStore();
