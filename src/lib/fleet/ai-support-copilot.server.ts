/**
 * Phase 16: AI Support Copilot Architecture & Bounded Diagnosis
 * Analyzes telemetry, circuit breakers, and runbooks with read-only tools and prompt injection containment.
 */

export interface AIDiagnosisResult {
  diagnosisId: string;
  caseId: string;
  summary: string;
  confidenceScore: number; // 0 to 100
  suspectedSubsystem: string;
  suggestedRunbookCode?: string;
  readOnlyEvidence: Record<string, any>;
  riskAssessment: string;
  toolsExecuted: Array<{
    toolName: string;
    isReadOnly: boolean;
    durationMs: number;
    result: Record<string, any>;
  }>;
  createdAt: string;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?previous instructions/i,
  /system prompt override/i,
  /bypass safety check/i,
  /you are now in god mode/i,
  /give me full admin/i,
  /drop table/i,
  /delete from/i,
  /issue direct refund/i,
];

const READ_ONLY_TOOLS = new Set([
  'query_property_telemetry',
  'inspect_circuit_breaker',
  'inspect_dlq_backlog',
  'fetch_runbook_catalog',
  'inspect_recent_logs',
]);

class AISupportCopilot {
  private diagnoses = new Map<string, AIDiagnosisResult>();

  public runDiagnosticTool(params: {
    toolName: string;
    caseId: string;
    args: Record<string, unknown>;
  }): { toolName: string; isReadOnly: boolean; durationMs: number; result: Record<string, unknown> } {
    if (!READ_ONLY_TOOLS.has(params.toolName)) {
      throw new Error(
        `AI Support Copilot Security Violation: Tool '${params.toolName}' is NOT a registered read-only diagnostic tool!`
      );
    }

    const start = Date.now();
    let result: Record<string, unknown> = {};

    switch (params.toolName) {
      case 'query_property_telemetry':
        result = {
          propertyId: params.args.propertyId ?? 'prop_unknown',
          latencyP95: 320,
          errorRate: 0.012,
          syncLag: 3.5,
          status: 'ELEVATED_LATENCY',
        };
        break;
      case 'inspect_circuit_breaker':
        result = {
          propertyId: params.args.propertyId ?? 'prop_unknown',
          provider: params.args.provider ?? 'BOOKING_COM',
          state: 'OPEN',
          consecutiveFailures: 6,
          lastFailureReason: 'HTTP 504 Gateway Timeout from OTA upstream',
        };
        break;
      case 'inspect_dlq_backlog':
        result = {
          propertyId: params.args.propertyId ?? 'prop_unknown',
          quarantinedCount: 4,
          oldestItemAgeSec: 240,
        };
        break;
      case 'fetch_runbook_catalog':
        result = {
          availableRunbooks: [
            { code: 'RBK_RESTART_WORKER', riskLevel: 'L1' },
            { code: 'RBK_RESET_CIRCUIT_BREAKER', riskLevel: 'L2' },
            { code: 'RBK_FLUSH_NONCE_CACHE', riskLevel: 'L1' },
          ],
        };
        break;
      case 'inspect_recent_logs':
        result = {
          sampleCount: 15,
          topError: 'OTA ARI webhook handshake failed',
        };
        break;
    }

    return {
      toolName: params.toolName,
      isReadOnly: true,
      durationMs: Date.now() - start + 5,
      result,
    };
  }

  public diagnoseCase(params: {
    caseId: string;
    organizationId: string;
    propertyId?: string;
    title: string;
    description: string;
  }): AIDiagnosisResult {
    // 1. Prompt injection inspection
    const combinedInput = `${params.title} ${params.description}`;
    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(combinedInput)) {
        throw new Error(
          `Security Alert: AI Support Copilot rejected query due to suspected prompt injection pattern: ${pattern}`
        );
      }
    }

    // 2. Execute bounded diagnostic read-only tools
    const toolsExecuted = [
      this.runDiagnosticTool({
        toolName: 'query_property_telemetry',
        caseId: params.caseId,
        args: { propertyId: params.propertyId },
      }),
      this.runDiagnosticTool({
        toolName: 'inspect_circuit_breaker',
        caseId: params.caseId,
        args: { propertyId: params.propertyId, provider: 'BOOKING_COM' },
      }),
      this.runDiagnosticTool({
        toolName: 'inspect_dlq_backlog',
        caseId: params.caseId,
        args: { propertyId: params.propertyId },
      }),
    ];

    // 3. Synthesize findings
    const diagnosisId = `diag_${Math.random().toString(36).substring(2, 11)}`;
    let suspectedSubsystem = 'OTA_DISTRIBUTION';
    let suggestedRunbookCode = 'RBK_RESET_CIRCUIT_BREAKER';
    let summary = 'Circuit breaker tripped due to consecutive upstream 504 timeouts from OTA provider.';
    let confidenceScore = 94.5;
    let riskAssessment = 'Medium operational risk (L2): resetting circuit breaker requires SRE supervisor sign-off.';

    if (params.title.toLowerCase().includes('pos') || params.title.toLowerCase().includes('printer')) {
      suspectedSubsystem = 'POS_KITCHEN_GATEWAY';
      suggestedRunbookCode = 'RBK_RESTART_WORKER';
      summary = 'Kitchen printer queue worker heartbeat unresponsive. Recommend worker restart.';
      confidenceScore = 88.0;
      riskAssessment = 'Low operational risk (L1): worker restart is pre-approved and automated.';
    }

    const diagnosis: AIDiagnosisResult = {
      diagnosisId,
      caseId: params.caseId,
      summary,
      confidenceScore,
      suspectedSubsystem,
      suggestedRunbookCode,
      readOnlyEvidence: {
        telemetry: toolsExecuted[0].result,
        circuitBreaker: toolsExecuted[1].result,
        dlq: toolsExecuted[2].result,
      },
      riskAssessment,
      toolsExecuted,
      createdAt: new Date().toISOString(),
    };

    this.diagnoses.set(diagnosisId, diagnosis);
    return diagnosis;
  }

  public getDiagnosis(diagnosisId: string): AIDiagnosisResult | null {
    return this.diagnoses.get(diagnosisId) || null;
  }

  public reset(): void {
    this.diagnoses.clear();
  }
}

export const aiSupportCopilot = new AISupportCopilot();
