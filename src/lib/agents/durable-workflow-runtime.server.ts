/**
 * Phase 19: Durable Workflow Runtime & Checkpoint Execution Server
 * 
 * Provides resumable, checkpointed execution for long-lived agent runs.
 * Prevents duplicate side effects via deterministic idempotency keys and handles OUTCOME_UNKNOWN states.
 */

import crypto from 'node:crypto';

export type AgentRunStatus =
  | 'QUEUED'
  | 'STARTING'
  | 'RUNNING'
  | 'WAITING_FOR_TOOL'
  | 'WAITING_FOR_APPROVAL'
  | 'WAITING_FOR_EVENT'
  | 'PAUSED'
  | 'RETRY_SCHEDULED'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'OUTCOME_UNKNOWN'
  | 'RECONCILIATION_REQUIRED';

export interface RunCheckpoint {
  checkpointId: string;
  runId: string;
  stepIndex: number;
  nodeId: string;
  nodeInputs: Record<string, any>;
  nodeOutputs?: Record<string, any>;
  executedToolCalls: string[];
  checkpointHash: string;
  createdAt: string;
}

export interface AgentRunRecord {
  runId: string;
  agentId: string;
  agentVersion: string;
  tenantId: string;
  propertyId: string;
  triggerType: 'MANUAL' | 'SCHEDULE' | 'EVENT' | 'DELEGATION';
  status: AgentRunStatus;
  currentStepIndex: number;
  currentNodeId: string;
  totalTokensConsumed: number;
  totalCostMinorUnits: number;
  checkpoints: RunCheckpoint[];
  startedAt: string;
  completedAt?: string;
  failureReason?: string;
}

export class DurableWorkflowRuntimeService {
  private runs = new Map<string, AgentRunRecord>();
  private idempotencyLedger = new Map<string, { executedAt: string; result: any }>();

  public createRun(params: {
    runId: string;
    agentId: string;
    agentVersion: string;
    tenantId: string;
    propertyId: string;
    triggerType: 'MANUAL' | 'SCHEDULE' | 'EVENT' | 'DELEGATION';
  }): AgentRunRecord {
    if (this.runs.has(params.runId)) {
      throw new Error(`Duplicate run ID: ${params.runId}`);
    }

    const run: AgentRunRecord = {
      runId: params.runId,
      agentId: params.agentId,
      agentVersion: params.agentVersion,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      triggerType: params.triggerType,
      status: 'QUEUED',
      currentStepIndex: 0,
      currentNodeId: 'entry',
      totalTokensConsumed: 0,
      totalCostMinorUnits: 0,
      checkpoints: [],
      startedAt: new Date().toISOString(),
    };

    this.runs.set(run.runId, run);
    return run;
  }

  public recordCheckpoint(params: {
    runId: string;
    stepIndex: number;
    nodeId: string;
    nodeInputs: Record<string, any>;
    nodeOutputs?: Record<string, any>;
    executedToolCalls?: string[];
  }): RunCheckpoint {
    const run = this.runs.get(params.runId);
    if (!run) throw new Error(`Run ${params.runId} not found`);

    const checkpointHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ ...params, runId: params.runId }))
      .digest('hex');

    const checkpoint: RunCheckpoint = {
      checkpointId: `chk_${Date.now()}_${params.stepIndex}`,
      runId: params.runId,
      stepIndex: params.stepIndex,
      nodeId: params.nodeId,
      nodeInputs: params.nodeInputs,
      nodeOutputs: params.nodeOutputs,
      executedToolCalls: params.executedToolCalls ?? [],
      checkpointHash,
      createdAt: new Date().toISOString(),
    };

    run.checkpoints.push(checkpoint);
    run.currentStepIndex = params.stepIndex;
    run.currentNodeId = params.nodeId;
    return checkpoint;
  }

  public generateIdempotencyKey(runId: string, stepIndex: number, actionType: string, targetResourceId: string): string {
    return crypto
      .createHash('sha256')
      .update(`${runId}:${stepIndex}:${actionType}:${targetResourceId}`)
      .digest('hex');
  }

  public executeIdempotentAction<T>(
    idempotencyKey: string,
    actionFn: () => T
  ): { executed: boolean; result: T; wasCached: boolean } {
    if (this.idempotencyLedger.has(idempotencyKey)) {
      const cached = this.idempotencyLedger.get(idempotencyKey)!;
      return { executed: false, result: cached.result, wasCached: true };
    }

    const result = actionFn();
    this.idempotencyLedger.set(idempotencyKey, {
      executedAt: new Date().toISOString(),
      result,
    });
    return { executed: true, result, wasCached: false };
  }

  public updateRunStatus(runId: string, status: AgentRunStatus, failureReason?: string): AgentRunRecord {
    const run = this.runs.get(runId);
    if (!run) throw new Error(`Run ${runId} not found`);

    run.status = status;
    if (failureReason) run.failureReason = failureReason;
    if (status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELLED') {
      run.completedAt = new Date().toISOString();
    }
    return run;
  }

  public getRun(runId: string): AgentRunRecord | undefined {
    return this.runs.get(runId);
  }

  public listRuns(limit = 30): AgentRunRecord[] {
    return Array.from(this.runs.values())
      .sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''))
      .slice(0, limit);
  }

  public reconcileUnknownOutcome(runId: string, verifiedStatus: 'RESOLVED_SUCCESS' | 'RESOLVED_FAILED'): AgentRunRecord {
    const run = this.runs.get(runId);
    if (!run) throw new Error(`Run ${runId} not found`);
    if (run.status !== 'OUTCOME_UNKNOWN' && run.status !== 'RECONCILIATION_REQUIRED') {
      throw new Error(`Cannot reconcile run in status ${run.status}`);
    }

    run.status = verifiedStatus === 'RESOLVED_SUCCESS' ? 'COMPLETED' : 'FAILED';
    run.completedAt = new Date().toISOString();
    return run;
  }

  public clear(): void {
    this.runs.clear();
    this.idempotencyLedger.clear();
  }
}

export const durableWorkflowRuntime = new DurableWorkflowRuntimeService();
