/**
 * Phase 13: Payroll Preparation Engine & Finance Reconciliation
 * Batch Lifecycle, Idempotent Export Clearinghouse Adapter & Minor-Unit Calculations
 */

export type PayrollBatchStatus =
  | 'DRAFT'
  | 'COLLECTING_INPUTS'
  | 'VALIDATING'
  | 'EXCEPTIONS_FOUND'
  | 'PENDING_HR_APPROVAL'
  | 'PENDING_PAYROLL_APPROVAL'
  | 'APPROVED'
  | 'EXPORTED'
  | 'PROVIDER_ACCEPTED'
  | 'PROVIDER_REJECTED'
  | 'RECONCILED'
  | 'ARCHIVED';

export interface PayrollInputLine {
  id: string;
  batchId: string;
  employmentId: string;
  employeeName: string;
  regularHours: number;
  approvedOvertimeHours: number;
  paidLeaveHours: number;
  baseRateHourlyCents: number;
  grossWageCents: number;
  allowancesCents: number;
  taxDeductionsCents: number;
  netWageCents: number;
}

export interface PayrollInputBatch {
  id: string;
  tenantId: string;
  legalEntityId: string;
  payPeriodStart: string; // YYYY-MM-DD
  payPeriodEnd: string; // YYYY-MM-DD
  status: PayrollBatchStatus;
  lines: PayrollInputLine[];
  totalRegularHours: number;
  totalOvertimeHours: number;
  totalGrossWageCents: number;
  totalNetWageCents: number;
  approvedBy?: string;
  approvedAt?: string;
  exportedAt?: string;
  exportIdempotencyKey?: string;
  reconciledGlJournalId?: string;
  createdAt: string;
}

export class PayrollPreparationService {
  private batches: Map<string, PayrollInputBatch> = new Map();
  private exportedKeys: Set<string> = new Set();

  public reset(): void {
    this.batches.clear();
    this.exportedKeys.clear();
  }

  /**
   * Generates a new payroll input batch.
   */
  public createBatch(params: {
    tenantId: string;
    legalEntityId: string;
    payPeriodStart: string;
    payPeriodEnd: string;
  }): PayrollInputBatch {
    const id = `pr_batch_${params.legalEntityId}_${params.payPeriodStart}_${params.payPeriodEnd}`;
    const batch: PayrollInputBatch = {
      id,
      tenantId: params.tenantId,
      legalEntityId: params.legalEntityId,
      payPeriodStart: params.payPeriodStart,
      payPeriodEnd: params.payPeriodEnd,
      status: 'DRAFT',
      lines: [],
      totalRegularHours: 0,
      totalOvertimeHours: 0,
      totalGrossWageCents: 0,
      totalNetWageCents: 0,
      createdAt: new Date().toISOString(),
    };

    this.batches.set(id, batch);
    return batch;
  }

  public getBatch(batchId: string): PayrollInputBatch | undefined {
    return this.batches.get(batchId);
  }

  /**
   * Adds an employee calculated payroll line with exact minor-unit arithmetic.
   */
  public addPayrollLine(params: {
    batchId: string;
    employmentId: string;
    employeeName: string;
    regularHours: number;
    approvedOvertimeHours: number;
    paidLeaveHours?: number;
    baseRateHourlyCents: number;
    overtimeMultiplierBps?: number; // default 15000 (1.5x)
    allowancesCents?: number;
    taxRatePercent?: number; // default 15%
  }): PayrollInputLine {
    const batch = this.batches.get(params.batchId);
    if (!batch) {
      throw new Error(`Payroll batch not found: ${params.batchId}`);
    }

    if (batch.status !== 'DRAFT' && batch.status !== 'COLLECTING_INPUTS') {
      throw new Error(`Cannot add lines to batch with status: ${batch.status}`);
    }

    const otMultiplier = (params.overtimeMultiplierBps ?? 15000) / 10000;
    const paidLeaveHours = params.paidLeaveHours ?? 0;

    const regularWageCents = Math.round((params.regularHours + paidLeaveHours) * params.baseRateHourlyCents);
    const overtimeWageCents = Math.round(
      params.approvedOvertimeHours * (params.baseRateHourlyCents * otMultiplier)
    );
    const allowances = params.allowancesCents ?? 0;
    const grossWageCents = regularWageCents + overtimeWageCents + allowances;

    const taxRate = params.taxRatePercent ?? 15;
    const taxDeductionsCents = Math.round((grossWageCents * taxRate) / 100);
    const netWageCents = grossWageCents - taxDeductionsCents;

    const line: PayrollInputLine = {
      id: `pr_line_${params.employmentId}_${Date.now()}`,
      batchId: params.batchId,
      employmentId: params.employmentId,
      employeeName: params.employeeName,
      regularHours: params.regularHours,
      approvedOvertimeHours: params.approvedOvertimeHours,
      paidLeaveHours,
      baseRateHourlyCents: params.baseRateHourlyCents,
      grossWageCents,
      allowancesCents: allowances,
      taxDeductionsCents,
      netWageCents,
    };

    batch.lines.push(line);
    batch.totalRegularHours += params.regularHours + paidLeaveHours;
    batch.totalOvertimeHours += params.approvedOvertimeHours;
    batch.totalGrossWageCents += grossWageCents;
    batch.totalNetWageCents += netWageCents;
    batch.status = 'COLLECTING_INPUTS';

    return line;
  }

  /**
   * Approves a payroll batch after HR / Payroll review.
   */
  public approveBatch(batchId: string, approvedBy: string): PayrollInputBatch {
    const batch = this.batches.get(batchId);
    if (!batch) {
      throw new Error(`Batch not found: ${batchId}`);
    }

    batch.status = 'APPROVED';
    batch.approvedBy = approvedBy;
    batch.approvedAt = new Date().toISOString();
    return batch;
  }

  /**
   * Exports batch to external payroll clearinghouse with duplicate prevention.
   */
  public exportBatch(params: {
    batchId: string;
    idempotencyKey: string;
  }): { success: boolean; batch: PayrollInputBatch } {
    const batch = this.batches.get(params.batchId);
    if (!batch) {
      throw new Error(`Batch not found: ${params.batchId}`);
    }

    // Check duplicate export prevention first
    if (this.exportedKeys.has(params.idempotencyKey)) {
      throw new Error(
        `Duplicate payroll export prevented: Batch with idempotency key ${params.idempotencyKey} was already exported.`
      );
    }

    if (batch.status !== 'APPROVED') {
      throw new Error(`Cannot export batch; current status is ${batch.status}. Approval required.`);
    }

    this.exportedKeys.add(params.idempotencyKey);
    batch.status = 'EXPORTED';
    batch.exportedAt = new Date().toISOString();
    batch.exportIdempotencyKey = params.idempotencyKey;

    return { success: true, batch };
  }

  /**
   * Reconciles with Phase 11 General Ledger.
   */
  public reconcileWithGeneralLedger(batchId: string, journalId: string): PayrollInputBatch {
    const batch = this.batches.get(batchId);
    if (!batch) throw new Error('Batch not found');

    batch.status = 'RECONCILED';
    batch.reconciledGlJournalId = journalId;
    return batch;
  }
}

export const payrollPreparationService = new PayrollPreparationService();
