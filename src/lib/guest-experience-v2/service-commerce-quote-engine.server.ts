/**
 * Phase 12 V2: Real-Time Service Commerce & Multi-Department Handoff Engine
 * 2-Step Quote Verification, Minor-Unit Pricing, Expiration Holds & Workflow Escalation
 */

export interface ServiceQuoteItem {
  id: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  modifiers?: Array<{ name: string; extraPriceCents: number }>;
}

export interface ServiceCommerceQuote {
  id: string;
  tenantId: string;
  propertyId: string;
  reservationId: string;
  requestedByNodeId: string;
  serviceType: 'ROOM_SERVICE' | 'SPA' | 'TRANSPORT' | 'AMENITY' | 'CELEBRATION_PACKAGE';
  items: ServiceQuoteItem[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  holdExpiresAt: string;
  status: 'ACTIVE' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';
  confirmedAt?: string;
  posOrderId?: string;
  folioTransactionId?: string;
  createdAt: string;
}

export interface WorkflowStep {
  stepNumber: number;
  department: 'CONCIERGE' | 'HOUSEKEEPING' | 'KITCHEN' | 'FRONT_DESK' | 'MAINTENANCE';
  actionDescription: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED' | 'CANCELLED';
  slaMinutes: number;
  assignedStaffId?: string;
  completedAt?: string;
  blockerReason?: string;
}

export interface MultiDepartmentWorkflow {
  id: string;
  tenantId: string;
  propertyId: string;
  quoteId?: string;
  reservationId: string;
  title: string;
  steps: WorkflowStep[];
  currentStepIndex: number;
  isEscalatedToDutyManager: boolean;
  escalationReason?: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export class ServiceCommerceQuoteEngineService {
  private quotes: Map<string, ServiceCommerceQuote> = new Map();
  private workflows: Map<string, MultiDepartmentWorkflow> = new Map();

  public reset(): void {
    this.quotes.clear();
    this.workflows.clear();
  }

  /**
   * Step 1: Create an expiring service quote with exact minor-unit arithmetic and local tax.
   */
  public createServiceQuote(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    requestedByNodeId: string;
    serviceType: 'ROOM_SERVICE' | 'SPA' | 'TRANSPORT' | 'AMENITY' | 'CELEBRATION_PACKAGE';
    items: ServiceQuoteItem[];
    taxRatePercent?: number; // e.g. 10 for 10%
    validityMinutes?: number;
  }): ServiceCommerceQuote {
    const id = `quote_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const taxRate = params.taxRatePercent ?? 10;
    const validityMins = params.validityMinutes ?? 15;

    let subtotalCents = 0;
    for (const item of params.items) {
      let itemPrice = item.unitPriceCents;
      if (item.modifiers && item.modifiers.length > 0) {
        for (const mod of item.modifiers) {
          itemPrice += mod.extraPriceCents;
        }
      }
      subtotalCents += itemPrice * item.quantity;
    }

    const taxCents = Math.round((subtotalCents * taxRate) / 100);
    const totalCents = subtotalCents + taxCents;
    const holdExpiresAt = new Date(Date.now() + validityMins * 60000).toISOString();

    const quote: ServiceCommerceQuote = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      requestedByNodeId: params.requestedByNodeId,
      serviceType: params.serviceType,
      items: params.items,
      subtotalCents,
      taxCents,
      totalCents,
      currency: 'USD',
      holdExpiresAt,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    this.quotes.set(id, quote);
    return quote;
  }

  public getQuote(quoteId: string): ServiceCommerceQuote | undefined {
    return this.quotes.get(quoteId);
  }

  /**
   * Step 2: Confirm service quote, enforce expiration and spend allowance, post order & folio debit.
   */
  public confirmServiceQuote(params: {
    quoteId: string;
    confirmedByNodeId: string;
    maxSpendAllowanceCents?: number;
  }): { success: boolean; quote: ServiceCommerceQuote; posOrderId: string; folioTransactionId: string } {
    const quote = this.quotes.get(params.quoteId);
    if (!quote) {
      throw new Error(`Service quote not found: ${params.quoteId}`);
    }

    if (quote.status !== 'ACTIVE') {
      throw new Error(`Quote cannot be confirmed; current status is ${quote.status}`);
    }

    // Check expiration window
    if (Date.now() > new Date(quote.holdExpiresAt).getTime()) {
      quote.status = 'EXPIRED';
      throw new Error('Service quote has expired. Please refresh your quote to verify live pricing.');
    }

    // Check spend allowance limit for companions
    if (
      params.maxSpendAllowanceCents !== undefined &&
      quote.totalCents > params.maxSpendAllowanceCents
    ) {
      throw new Error(
        `Spend allowance exceeded. Quote total ($${(quote.totalCents / 100).toFixed(
          2
        )}) exceeds authorized allowance ($${(params.maxSpendAllowanceCents / 100).toFixed(2)}).`
      );
    }

    const posOrderId = `pos_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const folioTransactionId = `fol_tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    quote.status = 'CONFIRMED';
    quote.confirmedAt = new Date().toISOString();
    quote.posOrderId = posOrderId;
    quote.folioTransactionId = folioTransactionId;

    this.quotes.set(quote.id, quote);

    return {
      success: true,
      quote,
      posOrderId,
      folioTransactionId,
    };
  }

  /**
   * Multi-Department Workflow creation for coordinated hospitality deliveries.
   */
  public createMultiDepartmentWorkflow(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    quoteId?: string;
    title: string;
    steps: Array<{
      stepNumber: number;
      department: 'CONCIERGE' | 'HOUSEKEEPING' | 'KITCHEN' | 'FRONT_DESK' | 'MAINTENANCE';
      actionDescription: string;
      slaMinutes?: number;
    }>;
  }): MultiDepartmentWorkflow {
    const id = `wf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const workflowSteps: WorkflowStep[] = params.steps.map((s, idx) => ({
      stepNumber: s.stepNumber,
      department: s.department,
      actionDescription: s.actionDescription,
      status: idx === 0 ? 'IN_PROGRESS' : 'PENDING',
      slaMinutes: s.slaMinutes ?? 30,
    }));

    const workflow: MultiDepartmentWorkflow = {
      id,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      quoteId: params.quoteId,
      reservationId: params.reservationId,
      title: params.title,
      steps: workflowSteps,
      currentStepIndex: 0,
      isEscalatedToDutyManager: false,
      status: 'IN_PROGRESS',
      createdAt: now,
      updatedAt: now,
    };

    this.workflows.set(id, workflow);
    return workflow;
  }

  public getWorkflow(workflowId: string): MultiDepartmentWorkflow | undefined {
    return this.workflows.get(workflowId);
  }

  /**
   * Advances a step in the multi-department workflow.
   */
  public advanceWorkflowStep(
    workflowId: string,
    stepNumber: number,
    assignedStaffId?: string
  ): MultiDepartmentWorkflow {
    const wf = this.workflows.get(workflowId);
    if (!wf) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const step = wf.steps.find((s) => s.stepNumber === stepNumber);
    if (!step) {
      throw new Error(`Step ${stepNumber} not found in workflow ${workflowId}`);
    }

    step.status = 'COMPLETED';
    step.completedAt = new Date().toISOString();
    if (assignedStaffId) step.assignedStaffId = assignedStaffId;

    const nextStepIndex = wf.steps.findIndex((s) => s.status === 'PENDING');
    if (nextStepIndex !== -1) {
      wf.steps[nextStepIndex].status = 'IN_PROGRESS';
      wf.currentStepIndex = nextStepIndex;
    } else {
      wf.status = 'COMPLETED';
    }

    wf.updatedAt = new Date().toISOString();
    this.workflows.set(workflowId, wf);
    return wf;
  }

  /**
   * Reports a blocker in a workflow step, triggering automatic alert escalation to Duty Manager.
   */
  public reportWorkflowBlocker(
    workflowId: string,
    stepNumber: number,
    reason: string
  ): MultiDepartmentWorkflow {
    const wf = this.workflows.get(workflowId);
    if (!wf) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const step = wf.steps.find((s) => s.stepNumber === stepNumber);
    if (!step) {
      throw new Error(`Step ${stepNumber} not found`);
    }

    step.status = 'BLOCKED';
    step.blockerReason = reason;
    wf.status = 'BLOCKED';
    wf.isEscalatedToDutyManager = true;
    wf.escalationReason = `Step ${stepNumber} (${step.department}) blocked: ${reason}`;
    wf.updatedAt = new Date().toISOString();

    this.workflows.set(workflowId, wf);
    return wf;
  }

  /**
   * Sanitized guest progress indicator (hiding internal staff notes and staff IDs).
   */
  public getGuestProgressView(workflowId: string): {
    title: string;
    totalSteps: number;
    completedSteps: number;
    currentAction: string;
    isBlocked: boolean;
  } {
    const wf = this.workflows.get(workflowId);
    if (!wf) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    const completed = wf.steps.filter((s) => s.status === 'COMPLETED').length;
    const current = wf.steps.find((s) => s.status === 'IN_PROGRESS' || s.status === 'BLOCKED');

    return {
      title: wf.title,
      totalSteps: wf.steps.length,
      completedSteps: completed,
      currentAction: current ? current.actionDescription : 'All steps completed',
      isBlocked: wf.status === 'BLOCKED',
    };
  }
}

export const serviceCommerceQuoteEngine = new ServiceCommerceQuoteEngineService();
