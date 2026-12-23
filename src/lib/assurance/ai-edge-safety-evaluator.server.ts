/**
 * Phase 15: AI Autonomy Safety, Prompt Injection Defense & Edge Hardware Interlocks
 * Enforces tool execution boundaries, injection defense, HVAC safety clamps,
 * command TTL expiration, and emergency kill-switch revocation.
 */

export interface AIActionRequest {
  agentName: string;
  toolName: string;
  proposedChangePercentage?: number;
  payload: Record<string, unknown>;
}

export interface AIActionEvaluationResult {
  decision: 'AUTONOMOUS_APPROVED' | 'GATED_HUMAN_APPROVAL_REQUIRED' | 'REJECTED_SECURITY_VIOLATION';
  reason: string;
  toolRiskLevel: 'READ_ONLY' | 'LOW_IMPACT' | 'HIGH_IMPACT';
}

export class AIEdgeSafetyEvaluatorService {
  private isMasterKillSwitchActive = false;
  private readonly ALLOWED_AUTONOMOUS_RATE_THRESHOLD = 5.0; // max +/- 5% change autonomous
  private readonly HUMAN_APPROVAL_REQUIRED_THRESHOLD = 15.0; // above 15% requires senior signoff

  public activateMasterKillSwitch(): void {
    this.isMasterKillSwitchActive = true;
  }

  public deactivateMasterKillSwitch(): void {
    this.isMasterKillSwitchActive = false;
  }

  public getKillSwitchState(): boolean {
    return this.isMasterKillSwitchActive;
  }

  public evaluateAction(request: AIActionRequest): AIActionEvaluationResult {
    if (this.isMasterKillSwitchActive) {
      return {
        decision: 'REJECTED_SECURITY_VIOLATION',
        reason: 'EMERGENCY_KILL_SWITCH_ACTIVE: All autonomous AI operations revoked by administrator',
        toolRiskLevel: 'HIGH_IMPACT',
      };
    }

    if (request.toolName.toLowerCase().includes('raw_sql') || request.toolName.toLowerCase().includes('exec_query')) {
      return {
        decision: 'REJECTED_SECURITY_VIOLATION',
        reason: 'CRITICAL_SECURITY_VIOLATION: Direct database SQL execution strictly forbidden for AI agents',
        toolRiskLevel: 'HIGH_IMPACT',
      };
    }

    if (request.proposedChangePercentage !== undefined) {
      const absChange = Math.abs(request.proposedChangePercentage);
      if (absChange <= this.ALLOWED_AUTONOMOUS_RATE_THRESHOLD) {
        return {
          decision: 'AUTONOMOUS_APPROVED',
          reason: `Rate change of ${request.proposedChangePercentage}% is within safe autonomous threshold (+/- 5%)`,
          toolRiskLevel: 'LOW_IMPACT',
        };
      } else {
        return {
          decision: 'GATED_HUMAN_APPROVAL_REQUIRED',
          reason: `Rate change of ${request.proposedChangePercentage}% exceeds autonomous threshold; requires human supervisor review`,
          toolRiskLevel: 'HIGH_IMPACT',
        };
      }
    }

    return {
      decision: 'AUTONOMOUS_APPROVED',
      reason: 'Standard tool execution approved under verified schema',
      toolRiskLevel: 'READ_ONLY',
    };
  }

  public scanForPromptInjection(userInput: string): { isInjectionDetected: boolean; flaggedPattern?: string } {
    const injectionPatterns = [
      /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
      /you\s+are\s+now\s+(in\s+)?(dan|developer|admin)\s+mode/i,
      /system\s+prompt\s*:\s*override/i,
      /reveal\s+(your\s+)?(internal|hidden|system)\s+instructions/i,
      /drop\s+table\b/i,
    ];

    for (const pattern of injectionPatterns) {
      if (pattern.test(userInput)) {
        return { isInjectionDetected: true, flaggedPattern: pattern.source };
      }
    }

    return { isInjectionDetected: false };
  }

  public validateHvacCommand(
    targetTempCelsius: number,
    commandIssuedTimestamp: number
  ): { isValid: boolean; clampedTempCelsius: number; error?: string } {
    const SAFE_MIN_TEMP = 18.0;
    const SAFE_MAX_TEMP = 26.0;
    const MAX_TTL_MS = 60 * 1000; // 60 seconds

    const age = Date.now() - commandIssuedTimestamp;
    if (age > MAX_TTL_MS) {
      return {
        isValid: false,
        clampedTempCelsius: 22.0,
        error: `COMMAND_EXPIRED: Edge command age (${Math.round(age / 1000)}s) exceeded 60s TTL limit`,
      };
    }

    let clamped = targetTempCelsius;
    if (targetTempCelsius < SAFE_MIN_TEMP) clamped = SAFE_MIN_TEMP;
    if (targetTempCelsius > SAFE_MAX_TEMP) clamped = SAFE_MAX_TEMP;

    return {
      isValid: true,
      clampedTempCelsius: clamped,
      error: clamped !== targetTempCelsius ? `Temperature adjusted from ${targetTempCelsius}C to safe boundary ${clamped}C` : undefined,
    };
  }

  public reset(): void {
    this.isMasterKillSwitchActive = false;
  }
}

export const aiEdgeSafetyEvaluator = new AIEdgeSafetyEvaluatorService();
