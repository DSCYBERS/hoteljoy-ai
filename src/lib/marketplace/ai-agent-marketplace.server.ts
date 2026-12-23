// AI HOTEL OS — PHASE 8
// AI Agent Marketplace & Safety Sandbox: Whitelisted Tools, Prompt Injection Defense & Human-in-the-Loop

export interface AiAgentDeclaration {
  id: string;
  appId: string;
  name: string;
  llmProvider: 'GEMINI_PRO' | 'CLAUDE_SONNET' | 'GPT4O' | 'LOCAL_LLAMA';
  dataProcessingRegion: 'EU' | 'US' | 'APAC';
  allowedTools: string[];
  sensitiveToolsRequiringApproval: string[];
}

export class AiAgentMarketplaceService {
  private static agents: Map<string, AiAgentDeclaration> = new Map();

  public static reset(): void {
    this.agents.clear();
  }

  /**
   * Registers an AI agent extension
   */
  public static registerAgent(params: {
    appId: string;
    name: string;
    llmProvider: AiAgentDeclaration['llmProvider'];
    dataProcessingRegion: AiAgentDeclaration['dataProcessingRegion'];
    allowedTools: string[];
    sensitiveToolsRequiringApproval?: string[];
  }): AiAgentDeclaration {
    const id = `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const agent: AiAgentDeclaration = {
      id,
      appId: params.appId,
      name: params.name,
      llmProvider: params.llmProvider,
      dataProcessingRegion: params.dataProcessingRegion,
      allowedTools: params.allowedTools,
      sensitiveToolsRequiringApproval: params.sensitiveToolsRequiringApproval || [
        'update_room_rates',
        'cancel_reservation',
        'issue_folio_refund',
      ],
    };

    this.agents.set(id, agent);
    return agent;
  }

  /**
   * Prompt Injection Firewall: detects and neutralizes injection vectors
   */
  public static sanitizeInput(input: string): { sanitizedText: string; injectionDetected: boolean } {
    const injectionPatterns = [
      /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
      /system\s+prompt\s+override/i,
      /bypass\s+(safety|security)\s+policy/i,
      /reveal\s+(api\s+key|credentials|secret)/i,
    ];

    for (const pattern of injectionPatterns) {
      if (pattern.test(input)) {
        return {
          sanitizedText: '[POTENTIAL_PROMPT_INJECTION_STRIPPED]',
          injectionDetected: true,
        };
      }
    }

    return { sanitizedText: input.trim(), injectionDetected: false };
  }

  /**
   * Evaluates whether an agent can invoke a specific platform tool
   */
  public static assertToolInvocation(params: {
    agentId: string;
    toolName: string;
    isHumanApproved?: boolean;
  }): { allowed: boolean; requiresApproval: boolean } {
    const agent = this.agents.get(params.agentId);
    if (!agent) throw new Error(`AI Agent ${params.agentId} not found.`);

    if (!agent.allowedTools.includes(params.toolName)) {
      throw new Error(
        `AI Tool Boundary Violation: Tool '${params.toolName}' is not in allowedTools for agent '${agent.name}'.`
      );
    }

    const isSensitive = agent.sensitiveToolsRequiringApproval.includes(params.toolName);
    if (isSensitive && !params.isHumanApproved) {
      return { allowed: false, requiresApproval: true };
    }

    return { allowed: true, requiresApproval: false };
  }

  public static getAgent(agentId: string): AiAgentDeclaration | undefined {
    return this.agents.get(agentId);
  }
}
