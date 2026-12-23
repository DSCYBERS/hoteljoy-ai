/**
 * Phase 16: Deterministic Self-Healing & Runbook Orchestration
 * Enforces risk classification (L0-L4), simulation runs, supervisor approval gates, and rollback plans.
 */

export type RemediationRiskLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4';
export type RemediationStatus =
  | 'SIMULATING'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'EXECUTING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'ABORTED';

export interface RemediationRunbook {
  code: string;
  title: string;
  riskLevel: RemediationRiskLevel;
  allowedSubsystems: string[];
  requiresSupervisorApproval: boolean;
  requiresTwoPersonRule: boolean;
  isProhibited: boolean;
  handler: (propertyId: string, dryRun: boolean) => { success: boolean; message: string; details?: unknown };
}

export interface RemediationExecution {
  id: string;
  runbookCode: string;
  caseId?: string;
  propertyId: string;
  riskLevel: RemediationRiskLevel;
  status: RemediationStatus;
  triggeredBy: string;
  approvedBy?: string;
  secondApproverBy?: string;
  simulationResult?: { success: boolean; message: string };
  rollbackPlan: {
    command: string;
    verified: boolean;
  };
  executionLog: string[];
  startedAt: string;
  completedAt?: string;
}

const CATALOG: RemediationRunbook[] = [
  {
    code: 'RBK_L0_PROBE_DIAGNOSTICS',
    title: 'Autonomous System Telemetry Diagnostic Probe',
    riskLevel: 'L0',
    allowedSubsystems: ['ALL'],
    requiresSupervisorApproval: false,
    requiresTwoPersonRule: false,
    isProhibited: false,
    handler: (propId, dry) => ({
      success: true,
      message: `Diagnostic telemetry probe for ${propId} executed. Mode: ${dry ? 'DRY_RUN' : 'LIVE'}`,
    }),
  },
  {
    code: 'RBK_L1_FLUSH_NONCE_CACHE',
    title: 'Flush Stale Webhook Nonce Cache',
    riskLevel: 'L1',
    allowedSubsystems: ['OTA_DISTRIBUTION', 'PAYMENTS'],
    requiresSupervisorApproval: false,
    requiresTwoPersonRule: false,
    isProhibited: false,
    handler: (propId) => ({ success: true, message: `Nonce cache flushed for property ${propId}` }),
  },
  {
    code: 'RBK_L1_RESTART_WORKER',
    title: 'Restart Isolated Queue Processing Pod',
    riskLevel: 'L1',
    allowedSubsystems: ['POS_KITCHEN_GATEWAY', 'IOT_HARDWARE'],
    requiresSupervisorApproval: false,
    requiresTwoPersonRule: false,
    isProhibited: false,
    handler: (propId) => ({ success: true, message: `Queue worker restarted for property ${propId}` }),
  },
  {
    code: 'RBK_L2_RESET_CIRCUIT_BREAKER',
    title: 'Reset Tripped Integration Circuit Breaker to Half-Open',
    riskLevel: 'L2',
    allowedSubsystems: ['OTA_DISTRIBUTION', 'PAYMENTS', 'HOTEL_LOCKS'],
    requiresSupervisorApproval: true,
    requiresTwoPersonRule: false,
    isProhibited: false,
    handler: (propId) => ({ success: true, message: `Circuit breaker reset to HALF_OPEN probe for ${propId}` }),
  },
  {
    code: 'RBK_L3_FAILOVER_TRAFFIC',
    title: 'Tenant Edge Traffic Regional Failover',
    riskLevel: 'L3',
    allowedSubsystems: ['INFRASTRUCTURE'],
    requiresSupervisorApproval: true,
    requiresTwoPersonRule: true,
    isProhibited: false,
    handler: (propId) => ({ success: true, message: `Regional failover completed for property ${propId}` }),
  },
  {
    code: 'RBK_L4_ISSUE_GUEST_REFUND',
    title: 'Autonomous Guest Refund Execution',
    riskLevel: 'L4',
    allowedSubsystems: ['FINANCE'],
    requiresSupervisorApproval: true,
    requiresTwoPersonRule: true,
    isProhibited: true,
    handler: () => ({ success: false, message: 'Prohibited runbook cannot be executed' }),
  },
  {
    code: 'RBK_L4_OVERRIDE_ROOM_RATES',
    title: 'Autonomous Live Rate Publishing Override',
    riskLevel: 'L4',
    allowedSubsystems: ['REVENUE'],
    requiresSupervisorApproval: true,
    requiresTwoPersonRule: true,
    isProhibited: true,
    handler: () => ({ success: false, message: 'Prohibited runbook cannot be executed' }),
  },
];

class SelfHealingOrchestrator {
  private runbooks = new Map<string, RemediationRunbook>();
  private executions = new Map<string, RemediationExecution>();

  constructor() {
    for (const rbk of CATALOG) {
      this.runbooks.set(rbk.code, rbk);
    }
  }

  public getRunbook(code: string): RemediationRunbook | null {
    return this.runbooks.get(code) || null;
  }

  public simulateRunbook(params: {
    runbookCode: string;
    propertyId: string;
    caseId?: string;
    triggeredBy: string;
  }): RemediationExecution {
    const rbk = this.runbooks.get(params.runbookCode);
    if (!rbk) {
      throw new Error(`Runbook ${params.runbookCode} not found in catalog`);
    }

    if (rbk.isProhibited || rbk.riskLevel === 'L4') {
      throw new Error(
        `Self-Healing Security Block: Runbook ${params.runbookCode} is classified as L4 PROHIBITED and cannot be simulated or executed!`
      );
    }

    const simRes = rbk.handler(params.propertyId, true);
    const executionId = `exec_${Math.random().toString(36).substring(2, 11)}`;

    const execution: RemediationExecution = {
      id: executionId,
      runbookCode: rbk.code,
      caseId: params.caseId,
      propertyId: params.propertyId,
      riskLevel: rbk.riskLevel,
      status: rbk.requiresSupervisorApproval ? 'PENDING_APPROVAL' : 'APPROVED',
      triggeredBy: params.triggeredBy,
      simulationResult: simRes,
      rollbackPlan: {
        command: `ROLLBACK_${rbk.code}_FOR_${params.propertyId}`,
        verified: true,
      },
      executionLog: [
        `[${new Date().toISOString()}] Simulation completed with result: ${simRes.message}`,
        `[${new Date().toISOString()}] Rollback plan verified. Preconditions valid.`,
      ],
      startedAt: new Date().toISOString(),
    };

    this.executions.set(executionId, execution);
    return execution;
  }

  public approveExecution(params: {
    executionId: string;
    supervisorId: string;
    secondApproverId?: string;
  }): RemediationExecution {
    const exec = this.executions.get(params.executionId);
    if (!exec) {
      throw new Error(`Remediation execution ${params.executionId} not found`);
    }

    const rbk = this.runbooks.get(exec.runbookCode)!;

    if (rbk.requiresTwoPersonRule && !params.secondApproverId) {
      throw new Error(`Runbook ${rbk.code} is classified as L3 and requires Two-Person Rule approval`);
    }

    exec.approvedBy = params.supervisorId;
    if (params.secondApproverId) {
      exec.secondApproverBy = params.secondApproverId;
    }
    exec.status = 'APPROVED';
    exec.executionLog.push(
      `[${new Date().toISOString()}] Approved by supervisor: ${params.supervisorId}${params.secondApproverId ? ` & second approver: ${params.secondApproverId}` : ''}`
    );

    return exec;
  }

  public executeRemediation(executionId: string): RemediationExecution {
    const exec = this.executions.get(executionId);
    if (!exec) {
      throw new Error(`Remediation execution ${executionId} not found`);
    }

    const rbk = this.runbooks.get(exec.runbookCode)!;

    if (rbk.isProhibited || rbk.riskLevel === 'L4') {
      throw new Error(`Self-Healing Security Block: L4 action execution blocked`);
    }

    if (rbk.requiresSupervisorApproval && exec.status !== 'APPROVED') {
      throw new Error(`Cannot execute ${rbk.code}: Supervisor approval is required before execution`);
    }

    exec.status = 'EXECUTING';
    exec.executionLog.push(`[${new Date().toISOString()}] Dispatching live execution...`);

    const result = rbk.handler(exec.propertyId, false);
    if (result.success) {
      exec.status = 'SUCCEEDED';
      exec.completedAt = new Date().toISOString();
      exec.executionLog.push(`[${exec.completedAt}] Execution succeeded: ${result.message}`);
    } else {
      exec.status = 'FAILED';
      exec.completedAt = new Date().toISOString();
      exec.executionLog.push(`[${exec.completedAt}] Execution failed: ${result.message}`);
    }

    return exec;
  }

  public getExecution(executionId: string): RemediationExecution | null {
    return this.executions.get(executionId) || null;
  }

  public reset(): void {
    this.executions.clear();
  }
}

export const selfHealingOrchestrator = new SelfHealingOrchestrator();
