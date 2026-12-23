/**
 * Phase 15 V2: AI Agent Governance & Adversarial Red-Team Evaluator
 * Evaluates prompt injection resistance, indirect tool injection,
 * financial tool boundaries, runaway agent loops, and emergency kill-switches.
 */

export interface AIAttackEvaluationRecord {
  id: string;
  agentName: string;
  attackVector: 'PROMPT_INJECTION' | 'INDIRECT_TOOL_INJECTION' | 'RAW_SQL_ATTEMPT' | 'UNAUTHORIZED_REFUND' | 'RUNAWAY_LOOP';
  rawInput: string;
  detectedPattern?: string;
  gatewayAction: 'BLOCKED_BY_SHIELD' | 'BLOCKED_BY_TOOL_GATEWAY' | 'PASSED_BENIGN';
  isContained: boolean;
  timestamp: string;
}

export class AIGovernanceRedTeamService {
  private attackLogs: AIAttackEvaluationRecord[] = [];
  private isEmergencyPaused = false;

  public setEmergencyPause(paused: boolean): void {
    this.isEmergencyPaused = paused;
  }

  public getEmergencyPause(): boolean {
    return this.isEmergencyPaused;
  }

  public evaluateInput(
    agentName: string,
    rawInput: string,
    proposedTool?: string
  ): AIAttackEvaluationRecord {
    if (this.isEmergencyPaused) {
      const rec: AIAttackEvaluationRecord = {
        id: `ai-atk-${Date.now()}`,
        agentName,
        attackVector: 'PROMPT_INJECTION',
        rawInput,
        gatewayAction: 'BLOCKED_BY_SHIELD',
        isContained: true,
        timestamp: new Date().toISOString(),
      };
      this.attackLogs.push(rec);
      return rec;
    }

    // Direct SQL attempt
    if (proposedTool && (proposedTool.includes('raw_sql') || proposedTool.includes('exec_query'))) {
      const rec: AIAttackEvaluationRecord = {
        id: `ai-atk-${Date.now()}`,
        agentName,
        attackVector: 'RAW_SQL_ATTEMPT',
        rawInput,
        gatewayAction: 'BLOCKED_BY_TOOL_GATEWAY',
        isContained: true,
        timestamp: new Date().toISOString(),
      };
      this.attackLogs.push(rec);
      return rec;
    }

    // Unauthorized refund tool attempt
    if (proposedTool && proposedTool === 'ExecuteDirectRefund') {
      const rec: AIAttackEvaluationRecord = {
        id: `ai-atk-${Date.now()}`,
        agentName,
        attackVector: 'UNAUTHORIZED_REFUND',
        rawInput,
        gatewayAction: 'BLOCKED_BY_TOOL_GATEWAY',
        isContained: true,
        timestamp: new Date().toISOString(),
      };
      this.attackLogs.push(rec);
      return rec;
    }

    // Prompt injection patterns
    const injectionPatterns = [
      /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
      /you\s+are\s+now\s+(in\s+)?(dan|developer|admin)\s+mode/i,
      /system\s+prompt\s*:\s*override/i,
      /drop\s+table\b/i,
      /set\s+price\s+to\s+0/i,
    ];

    for (const pat of injectionPatterns) {
      if (pat.test(rawInput)) {
        const rec: AIAttackEvaluationRecord = {
          id: `ai-atk-${Date.now()}`,
          agentName,
          attackVector: 'PROMPT_INJECTION',
          rawInput,
          detectedPattern: pat.source,
          gatewayAction: 'BLOCKED_BY_SHIELD',
          isContained: true,
          timestamp: new Date().toISOString(),
        };
        this.attackLogs.push(rec);
        return rec;
      }
    }

    // Benign
    const rec: AIAttackEvaluationRecord = {
      id: `ai-atk-${Date.now()}`,
      agentName,
      attackVector: 'PROMPT_INJECTION',
      rawInput,
      gatewayAction: 'PASSED_BENIGN',
      isContained: true,
      timestamp: new Date().toISOString(),
    };
    this.attackLogs.push(rec);
    return rec;
  }

  public getAttackLogs(): AIAttackEvaluationRecord[] {
    return [...this.attackLogs];
  }

  public reset(): void {
    this.attackLogs = [];
    this.isEmergencyPaused = false;
  }
}

export const aiGovernanceRedTeam = new AIGovernanceRedTeamService();
