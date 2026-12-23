import crypto from 'node:crypto';

export type NetworkWorkflowState =
  | 'DRAFT'
  | 'VALIDATING'
  | 'SIMULATING'
  | 'REVIEW_PENDING'
  | 'APPROVAL_PENDING'
  | 'APPROVED'
  | 'EXECUTION_REQUESTED'
  | 'EXECUTING'
  | 'PARTIALLY_COMPLETED'
  | 'VERIFYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'OUTCOME_UNKNOWN'
  | 'RECONCILIATION_REQUIRED'
  | 'CANCELLED';

export interface WorkflowStep {
  stepIndex: number;
  name: string;
  targetDomain: 'PMS' | 'FINANCE' | 'WORKFORCE' | 'MAINTENANCE';
  targetPropertyId: string;
  idempotencyKey: string;
  status: 'PENDING' | 'EXECUTING' | 'SUCCESS' | 'FAILED' | 'UNKNOWN';
  externalConfirmationToken?: string;
}

export interface NetworkDurableWorkflow {
  id: string;
  networkId: string;
  title: string;
  steps: WorkflowStep[];
  state: NetworkWorkflowState;
  idempotencyKey: string;
  reconciliationEvidence?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export class NetworkWorkflowCoordinatorService {
  private workflows = new Map<string, NetworkDurableWorkflow>();
  private executedIdempotencyKeys = new Set<string>();

  public createWorkflow(params: {
    networkId: string;
    title: string;
    steps: Array<Omit<WorkflowStep, 'idempotencyKey' | 'status'>>;
    idempotencyKey: string;
  }): NetworkDurableWorkflow {
    if (this.executedIdempotencyKeys.has(params.idempotencyKey)) {
      for (const wf of this.workflows.values()) {
        if (wf.idempotencyKey === params.idempotencyKey) return wf;
      }
    }
    this.executedIdempotencyKeys.add(params.idempotencyKey);

    const wfId = `wf_${crypto.randomUUID()}`;
    const workflow: NetworkDurableWorkflow = {
      id: wfId,
      networkId: params.networkId,
      title: params.title,
      steps: params.steps.map((s, idx) => ({
        ...s,
        stepIndex: idx + 1,
        idempotencyKey: `${wfId}_step_${idx + 1}`,
        status: 'PENDING',
      })),
      state: 'DRAFT',
      idempotencyKey: params.idempotencyKey,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.workflows.set(workflow.id, workflow);
    return workflow;
  }

  public executeWorkflow(
    workflowId: string,
    stepExecutors?: Record<number, () => 'SUCCESS' | 'FAILED' | 'UNKNOWN'>
  ): NetworkDurableWorkflow {
    const wf = this.workflows.get(workflowId);
    if (!wf) throw new Error(`Workflow ${workflowId} not found.`);

    wf.state = 'EXECUTING';
    wf.updatedAt = new Date().toISOString();

    for (const step of wf.steps) {
      step.status = 'EXECUTING';
      const executor = stepExecutors?.[step.stepIndex];
      const outcome = executor ? executor() : 'SUCCESS';

      if (outcome === 'SUCCESS') {
        step.status = 'SUCCESS';
        step.externalConfirmationToken = `tok_${crypto.randomUUID().slice(0, 8)}`;
      } else if (outcome === 'UNKNOWN') {
        step.status = 'UNKNOWN';
        wf.state = 'OUTCOME_UNKNOWN';
        wf.updatedAt = new Date().toISOString();
        return wf;
      } else {
        step.status = 'FAILED';
        wf.state = 'PARTIALLY_COMPLETED';
        wf.updatedAt = new Date().toISOString();
        return wf;
      }
    }

    wf.state = 'COMPLETED';
    wf.updatedAt = new Date().toISOString();
    return wf;
  }

  public reconcileWorkflow(
    workflowId: string,
    probeResults: Record<number, { confirmed: boolean; token?: string }>
  ): NetworkDurableWorkflow {
    const wf = this.workflows.get(workflowId);
    if (!wf) throw new Error(`Workflow ${workflowId} not found.`);

    let allConfirmed = true;
    for (const step of wf.steps) {
      if (step.status === 'UNKNOWN' || step.status === 'FAILED') {
        const probe = probeResults[step.stepIndex];
        if (probe?.confirmed) {
          step.status = 'SUCCESS';
          step.externalConfirmationToken = probe.token || `recov_${crypto.randomUUID().slice(0, 8)}`;
        } else {
          allConfirmed = false;
        }
      }
    }

    if (allConfirmed) {
      wf.state = 'COMPLETED';
      wf.reconciliationEvidence = { reconciledAt: new Date().toISOString(), method: 'IDEMPOTENT_CANONICAL_PROBE' };
    } else {
      wf.state = 'RECONCILIATION_REQUIRED';
    }

    wf.updatedAt = new Date().toISOString();
    return wf;
  }

  public getWorkflow(id: string): NetworkDurableWorkflow | undefined {
    return this.workflows.get(id);
  }

  public clearAll(): void {
    this.workflows.clear();
    this.executedIdempotencyKeys.clear();
  }
}

export const networkWorkflowCoordinator = new NetworkWorkflowCoordinatorService();
