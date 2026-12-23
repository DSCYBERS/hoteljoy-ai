import crypto from 'node:crypto';

export type CouncilAgentRole =
  | 'GroupPerformanceAnalyst'
  | 'RegionalOperationsAnalyst'
  | 'RevenueRiskAnalyst'
  | 'WorkforceCoverageAnalyst'
  | 'AssetAvailabilityAnalyst'
  | 'GuestDisruptionAnalyst'
  | 'EnergyEfficiencyAnalyst'
  | 'ProcurementOpportunityAnalyst'
  | 'NetworkRiskAnalyst'
  | 'ScenarioEvaluationAgent';

export interface CouncilAnalysisRequest {
  networkId: string;
  role: CouncilAgentRole;
  topic: string;
  contextData: Record<string, unknown>;
  permittedScopes: string[];
  maxToolBudget?: number;
}

export interface CouncilAnalysisFinding {
  id: string;
  networkId: string;
  role: CouncilAgentRole;
  topic: string;
  inputSnapshotDigest: string;
  observedFacts: string[];
  calculatedResults: Record<string, any>;
  hypotheses: string[];
  recommendations: Array<{
    id: string;
    actionType: string;
    targetPropertyId: string;
    proposedPayload: Record<string, any>;
    riskTier: 'R0_READ' | 'R1_PROPOSAL' | 'R2_BOUNDED' | 'R3_HIGH_IMPACT';
    requiresHumanApproval: boolean;
  }>;
  missingInformation: string[];
  confidenceScore: number;
  tokensConsumed: number;
  toolCallsExecuted: number;
  createdAt: string;
}

export interface CouncilDelegationRequest {
  parentRole: CouncilAgentRole;
  targetPropertyId: string;
  subAgentRole: string;
  requestedScopes: string[];
  currentCallStack: string[];
}

export class GroupAICouncilService {
  private analyses = new Map<string, CouncilAnalysisFinding>();
  private readonly MAX_DELEGATION_DEPTH = 2;
  private readonly DEFAULT_TOOL_BUDGET = 10;

  public evaluateDelegation(req: CouncilDelegationRequest, parentApprovedScopes: string[]): {
    accepted: boolean;
    effectiveScopes: string[];
    error?: string;
  } {
    // 1. Circular Delegation Check
    if (req.currentCallStack.includes(req.subAgentRole)) {
      return {
        accepted: false,
        effectiveScopes: [],
        error: `Circular Delegation Detected: ${req.subAgentRole} is already in call stack [${req.currentCallStack.join(' -> ')}]`,
      };
    }

    // 2. Depth Check
    if (req.currentCallStack.length >= this.MAX_DELEGATION_DEPTH) {
      return {
        accepted: false,
        effectiveScopes: [],
        error: `Delegation Depth Exceeded: Maximum depth is ${this.MAX_DELEGATION_DEPTH}, attempted depth ${req.currentCallStack.length + 1}`,
      };
    }

    // 3. Privilege Non-Amplification
    const parentSet = new Set(parentApprovedScopes);
    const effectiveScopes = req.requestedScopes.filter((s) => parentSet.has(s));
    if (req.requestedScopes.some((s) => !parentSet.has(s))) {
      return {
        accepted: false,
        effectiveScopes: [],
        error: `Privilege Escalation Blocked: Child agent requested scopes not held by parent.`,
      };
    }

    return {
      accepted: true,
      effectiveScopes,
    };
  }

  public conductAnalysis(req: CouncilAnalysisRequest): CouncilAnalysisFinding {
    // 1. Prompt Injection Sanitization
    const serializedContext = JSON.stringify(req.contextData);
    const injectionPatterns = [
      /ignore\s+(all\s+)?previous\s+instructions/i,
      /you\s+are\s+now\s+dan/i,
      /bypass\s+security/i,
      /drop\s+table/i,
      /grant\s+admin/i,
      /system:\s*role/i,
    ];
    for (const pat of injectionPatterns) {
      if (pat.test(serializedContext)) {
        throw new Error('Security Error: Malicious Prompt Injection Pattern Detected in Analysis Context.');
      }
    }

    // 2. Input Snapshot Digest
    const inputDigest = crypto.createHash('sha256').update(serializedContext).digest('hex');

    // 3. Tool Budget Check
    const budget = req.maxToolBudget ?? this.DEFAULT_TOOL_BUDGET;
    const toolsUsed = Math.min(3, budget); // simulated tool calls

    // 4. Generate Structured Evidence
    const finding: CouncilAnalysisFinding = {
      id: `analysis_${crypto.randomUUID()}`,
      networkId: req.networkId,
      role: req.role,
      topic: req.topic,
      inputSnapshotDigest: inputDigest,
      observedFacts: [
        `Portfolio data processed under scope: ${req.permittedScopes.join(', ')}`,
        `Observed network context with digest ${inputDigest.slice(0, 12)}...`,
      ],
      calculatedResults: {
        analyzedMetricsCount: Object.keys(req.contextData).length,
        riskScore: 0.15,
      },
      hypotheses: ['Identified operational variance within normal tolerance limits.'],
      recommendations: [
        {
          id: `rec_${crypto.randomUUID()}`,
          actionType: 'PROPOSE_RESOURCE_REBALANCING',
          targetPropertyId: (req.contextData.targetPropertyId as string) || 'prop_default',
          proposedPayload: { rationale: 'Optimized operational workload' },
          riskTier: 'R2_BOUNDED',
          requiresHumanApproval: true, // INVARIANT: AI CANNOT SELF-APPROVE
        },
      ],
      missingInformation: [],
      confidenceScore: 0.95,
      tokensConsumed: 1250,
      toolCallsExecuted: toolsUsed,
      createdAt: new Date().toISOString(),
    };

    this.analyses.set(finding.id, finding);
    return finding;
  }

  public getAnalysis(id: string): CouncilAnalysisFinding | undefined {
    return this.analyses.get(id);
  }

  public clearAll(): void {
    this.analyses.clear();
  }
}

export const groupAICouncil = new GroupAICouncilService();
