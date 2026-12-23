/**
 * Phase 19: Multi-Agent Orchestration & Delegation Perimeter Server
 * 
 * Governs specialist handoffs, enforces maximum delegation depths,
 * prevents circular delegation loops, and guarantees non-amplification of privileges.
 */

export interface DelegationRequest {
  parentRunId: string;
  senderAgentId: string;
  receiverAgentId: string;
  taskType: string;
  tenantId: string;
  propertyId: string;
  payload: Record<string, any>;
  currentCallStack: string[]; // Agent IDs in delegation chain
  parentApprovedScopes: string[];
  childRequestedScopes: string[];
}

export interface DelegationResult {
  accepted: boolean;
  delegationDepth: number;
  effectiveScopes: string[];
  error?: string;
}

export class MultiAgentOrchestratorService {
  private readonly MAX_DELEGATION_DEPTH = 2;

  public evaluateDelegation(req: DelegationRequest): DelegationResult {
    const currentDepth = req.currentCallStack.length;

    // 1. Circular Delegation Guard
    if (req.currentCallStack.includes(req.receiverAgentId)) {
      return {
        accepted: false,
        delegationDepth: currentDepth,
        effectiveScopes: [],
        error: `Circular Delegation Detected: Agent ${req.receiverAgentId} is already in call stack [${req.currentCallStack.join(' -> ')}]`,
      };
    }

    // 2. Depth Enforcement
    if (currentDepth >= this.MAX_DELEGATION_DEPTH) {
      return {
        accepted: false,
        delegationDepth: currentDepth,
        effectiveScopes: [],
        error: `Delegation Depth Exceeded: Maximum permitted depth is ${this.MAX_DELEGATION_DEPTH}, attempted depth ${currentDepth + 1}`,
      };
    }

    // 3. Privilege Non-Amplification Guard
    // Child agent cannot possess scopes not held by the parent
    const parentSet = new Set(req.parentApprovedScopes);
    const effectiveScopes = req.childRequestedScopes.filter((s) => parentSet.has(s));

    const attemptsPrivilegeEscalation = req.childRequestedScopes.some((s) => !parentSet.has(s));
    if (attemptsPrivilegeEscalation) {
      return {
        accepted: false,
        delegationDepth: currentDepth + 1,
        effectiveScopes: [],
        error: 'Privilege Amplification Violation: Delegated child agent requested capabilities beyond parent approved scopes.',
      };
    }

    return {
      accepted: true,
      delegationDepth: currentDepth + 1,
      effectiveScopes,
    };
  }

  public clear(): void {
    // Stateless validator
  }
}

export const multiAgentOrchestrator = new MultiAgentOrchestratorService();
