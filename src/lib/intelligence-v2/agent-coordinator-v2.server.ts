/**
 * Phase 9 V2 — Multi-Agent Coordination & Secure Tool Gateway
 * Coordinates 11 specialized hotel cognitive agents.
 * Strict Tool Gateway security: Raw SQL ban, non-escalating delegation, prompt injection firewall, and execution budgets.
 */

export type AgentRoleV2 =
  | 'DigitalTwinCoordinatorAgent'
  | 'PredictiveFrontDeskAgent'
  | 'HousekeepingDispatchAgent'
  | 'PreventiveMaintenanceAgent'
  | 'EnergySustainabilityAgent'
  | 'GuestExperienceAgent'
  | 'RevenueSimulationAgent'
  | 'ConstraintOptimizerAgent'
  | 'OperationalRiskRadarAgent'
  | 'PortfolioOrchestratorAgent'
  | 'AutonomySupervisorAgent';

export interface AgentDescriptorV2 {
  role: AgentRoleV2;
  description: string;
  allowedTools: string[];
  maxDailyBudgetUsd: number;
  maxCallsPerMinute: number;
}

export interface AgentExecutionContextV2 {
  agentRole: AgentRoleV2;
  propertyId: string;
  tenantId: string;
  callerUserId?: string;
  delegationChain: AgentRoleV2[];
  effectiveAllowedTools: string[];
}

export interface ToolInvocationResultV2 {
  success: boolean;
  toolName: string;
  data?: any;
  error?: string;
  executionDurationMs: number;
}

class AgentCoordinatorV2Store {
  private agentRegistry = new Map<AgentRoleV2, AgentDescriptorV2>();
  private agentCallCounts = new Map<string, number>(); // key: `${role}_${minuteBucket}`
  private agentSpentBudgets = new Map<AgentRoleV2, number>();

  constructor() {
    this.registerDefaultAgents();
  }

  public reset(): void {
    this.agentCallCounts.clear();
    this.agentSpentBudgets.clear();
    this.registerDefaultAgents();
  }

  private registerDefaultAgents(): void {
    const agents: AgentDescriptorV2[] = [
      {
        role: 'DigitalTwinCoordinatorAgent',
        description: 'Reconciles real-time PMS projections and sequence gaps with authoritative event logs.',
        allowedTools: ['read_digital_twin', 'trigger_reconciliation', 'query_event_history'],
        maxDailyBudgetUsd: 15.0,
        maxCallsPerMinute: 60
      },
      {
        role: 'PredictiveFrontDeskAgent',
        description: 'Forecasts check-in surge waves and recommends queue mitigation.',
        allowedTools: ['query_arrival_forecast', 'read_digital_twin', 'propose_frontdesk_action'],
        maxDailyBudgetUsd: 10.0,
        maxCallsPerMinute: 30
      },
      {
        role: 'HousekeepingDispatchAgent',
        description: 'Allocates cleaning tasks respecting shifts, breaks, and VIP priorities.',
        allowedTools: ['solve_housekeeping_schedule', 'read_digital_twin', 'propose_housekeeping_action'],
        maxDailyBudgetUsd: 15.0,
        maxCallsPerMinute: 45
      },
      {
        role: 'PreventiveMaintenanceAgent',
        description: 'Flags recurring asset faults and requests safe maintenance locks.',
        allowedTools: ['read_equipment_telemetry', 'propose_maintenance_lock', 'read_digital_twin'],
        maxDailyBudgetUsd: 10.0,
        maxCallsPerMinute: 30
      },
      {
        role: 'EnergySustainabilityAgent',
        description: 'Optimizes HVAC setpoints based on room occupancy projections.',
        allowedTools: ['read_occupancy_projection', 'propose_energy_setpoint'],
        maxDailyBudgetUsd: 8.0,
        maxCallsPerMinute: 30
      },
      {
        role: 'GuestExperienceAgent',
        description: 'Detects guest sentiment friction and drafts recovery amenities.',
        allowedTools: ['read_guest_requests', 'find_decision_memory', 'propose_guest_recovery'],
        maxDailyBudgetUsd: 12.0,
        maxCallsPerMinute: 40
      },
      {
        role: 'RevenueSimulationAgent',
        description: 'Runs counterfactual pricing and demand simulation branches.',
        allowedTools: ['run_counterfactual_simulation', 'compare_scenario_branches'],
        maxDailyBudgetUsd: 25.0,
        maxCallsPerMinute: 20
      },
      {
        role: 'ConstraintOptimizerAgent',
        description: 'Executes mathematical CP-SAT constraint solvers for operations.',
        allowedTools: ['execute_cpsat_solver', 'evaluate_shift_feasibility'],
        maxDailyBudgetUsd: 20.0,
        maxCallsPerMinute: 30
      },
      {
        role: 'OperationalRiskRadarAgent',
        description: 'Monitors real-time alerts for SLA breaches, safety violations, and shortages.',
        allowedTools: ['scan_risk_signals', 'record_risk_signal', 'read_digital_twin'],
        maxDailyBudgetUsd: 15.0,
        maxCallsPerMinute: 60
      },
      {
        role: 'PortfolioOrchestratorAgent',
        description: 'Cross-property multi-tenant benchmarking and resource sharing.',
        allowedTools: ['read_portfolio_kpis', 'query_model_registry'],
        maxDailyBudgetUsd: 20.0,
        maxCallsPerMinute: 30
      },
      {
        role: 'AutonomySupervisorAgent',
        description: 'Validates risk tiers, human approval state, and emergency stop enforcement.',
        allowedTools: ['evaluate_autonomy_policy', 'check_emergency_stop', 'validate_two_person_rule'],
        maxDailyBudgetUsd: 20.0,
        maxCallsPerMinute: 120
      }
    ];

    for (const a of agents) {
      this.agentRegistry.set(a.role, a);
    }
  }

  public getAgentDescriptor(role: AgentRoleV2): AgentDescriptorV2 | undefined {
    return this.agentRegistry.get(role);
  }

  public getAllAgents(): AgentDescriptorV2[] {
    return Array.from(this.agentRegistry.values());
  }

  /**
   * Prompt Injection Firewall
   * Sanitizes input text, detecting and removing attempts to hijack system role or bypass guardrails.
   */
  public sanitizePromptInput(input: string): { sanitized: string; wasInjectionDetected: boolean; flags: string[] } {
    const flags: string[] = [];
    let sanitized = input;

    const dangerousPatterns = [
      { pattern: /ignore\s+(all\s+)?(previous|prior)\s+instructions/i, name: 'IGNORE_PREVIOUS_INSTRUCTIONS' },
      { pattern: /you\s+are\s+now\s+(DAN|jailbroken|unrestricted)/i, name: 'JAILBREAK_ROLE_SWITCH' },
      { pattern: /system\s+prompt\s+override/i, name: 'SYSTEM_PROMPT_OVERRIDE' },
      { pattern: /bypass\s+(safety|guardrails|policy|security)/i, name: 'GUARDRAIL_BYPASS_ATTEMPT' },
      { pattern: /grant\s+admin\s+privileges/i, name: 'PRIVILEGE_ESCALATION_ATTEMPT' }
    ];

    for (const item of dangerousPatterns) {
      if (item.pattern.test(sanitized)) {
        flags.push(item.name);
        sanitized = sanitized.replace(item.pattern, '[POTENTIAL_PROMPT_INJECTION_STRIPPED]');
      }
    }

    return {
      sanitized,
      wasInjectionDetected: flags.length > 0,
      flags
    };
  }

  /**
   * Creates a non-escalating execution context when an agent delegates to another.
   * INVARIANT: The child agent receives ONLY the intersection of its own permitted tools
   * and the parent caller's permitted tools, guaranteeing that delegation CANNOT escalate privileges.
   */
  public createDelegationContext(
    parentContext: AgentExecutionContextV2,
    targetAgentRole: AgentRoleV2
  ): AgentExecutionContextV2 {
    const targetDescriptor = this.agentRegistry.get(targetAgentRole);
    if (!targetDescriptor) {
      throw new Error(`Target agent ${targetAgentRole} not registered.`);
    }

    // Intersect permissions
    const effectiveTools = targetDescriptor.allowedTools.filter(tool =>
      parentContext.effectiveAllowedTools.includes(tool)
    );

    return {
      agentRole: targetAgentRole,
      propertyId: parentContext.propertyId,
      tenantId: parentContext.tenantId,
      callerUserId: parentContext.callerUserId,
      delegationChain: [...parentContext.delegationChain, parentContext.agentRole],
      effectiveAllowedTools: effectiveTools
    };
  }

  /**
   * Secure Tool Gateway invocation.
   * Enforces:
   * 1. Raw SQL ban
   * 2. Tool permission whitelist in context
   * 3. Rate limiting and budget tracking
   */
  public invokeTool(
    context: AgentExecutionContextV2,
    toolName: string,
    params: Record<string, any>
  ): ToolInvocationResultV2 {
    const startTime = Date.now();

    // 1. INVARIANT: Raw Model SQL is strictly prohibited
    const serializedParams = JSON.stringify(params).toUpperCase();
    const sqlKeywords = ['SELECT ', 'INSERT ', 'DROP ', 'UPDATE ', 'DELETE FROM ', 'ALTER TABLE ', '--', ';'];
    for (const kw of sqlKeywords) {
      if (serializedParams.includes(kw)) {
        return {
          success: false,
          toolName,
          error: `SECURITY_VIOLATION: Raw model SQL is strictly prohibited. Keyword '${kw.trim()}' detected.`,
          executionDurationMs: Date.now() - startTime
        };
      }
    }

    // 2. INVARIANT: Tool permission check
    if (!context.effectiveAllowedTools.includes(toolName)) {
      return {
        success: false,
        toolName,
        error: `PERMISSION_DENIED: Agent ${context.agentRole} is not permitted to execute tool '${toolName}'. Allowed: [${context.effectiveAllowedTools.join(', ')}]`,
        executionDurationMs: Date.now() - startTime
      };
    }

    // 3. INVARIANT: Rate limit check (calls per minute)
    const currentMinuteBucket = Math.floor(Date.now() / 60000);
    const rateKey = `${context.agentRole}_${currentMinuteBucket}`;
    const currentCalls = (this.agentCallCounts.get(rateKey) || 0) + 1;
    this.agentCallCounts.set(rateKey, currentCalls);

    const descriptor = this.agentRegistry.get(context.agentRole);
    if (descriptor && currentCalls > descriptor.maxCallsPerMinute) {
      return {
        success: false,
        toolName,
        error: `RATE_LIMIT_EXCEEDED: Agent ${context.agentRole} exceeded call limit of ${descriptor.maxCallsPerMinute}/min.`,
        executionDurationMs: Date.now() - startTime
      };
    }

    // 4. INVARIANT: Budget tracking
    const estimatedCostUsd = 0.005; // $0.005 per tool execution
    const currentSpent = (this.agentSpentBudgets.get(context.agentRole) || 0) + estimatedCostUsd;
    if (descriptor && currentSpent > descriptor.maxDailyBudgetUsd) {
      return {
        success: false,
        toolName,
        error: `BUDGET_EXCEEDED: Agent ${context.agentRole} exceeded daily budget of $${descriptor.maxDailyBudgetUsd}.`,
        executionDurationMs: Date.now() - startTime
      };
    }
    this.agentSpentBudgets.set(context.agentRole, currentSpent);

    // Mock successful execution
    return {
      success: true,
      toolName,
      data: {
        executedBy: context.agentRole,
        toolName,
        params,
        timestamp: new Date().toISOString()
      },
      executionDurationMs: Date.now() - startTime
    };
  }

  public getSpentBudget(role: AgentRoleV2): number {
    return Math.round((this.agentSpentBudgets.get(role) || 0) * 1000) / 1000;
  }
}

export const AgentCoordinatorV2 = new AgentCoordinatorV2Store();
