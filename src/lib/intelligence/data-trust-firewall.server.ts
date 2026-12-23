/**
 * Phase 14 V2: Data Trust Firewall & 7-Stage Validation Pipeline
 * Evaluates operational and financial records through mandatory trust gates:
 * Capture -> Validate -> Reconcile -> Classify -> Calculate -> Assess -> Publish -> Track.
 * Strict Rule: Fails closed on critical financial discrepancies.
 */

export type DataTrustStage =
  | 'CAPTURE'
  | 'VALIDATE'
  | 'RECONCILE'
  | 'CLASSIFY'
  | 'CALCULATE'
  | 'ASSESS_TRUST'
  | 'PUBLISH'
  | 'TRACK';

export type TrustOutcome =
  | 'VERIFIED'
  | 'PROVISIONAL'
  | 'DEGRADED'
  | 'STALE'
  | 'BLOCKED'
  | 'UNKNOWN';

export interface DataTrustEvaluationResult {
  evaluationId: string;
  tenantId: string;
  datasetId: string;
  businessDate: string;
  finalOutcome: TrustOutcome;
  isPublishable: boolean;
  stageResults: Array<{
    stage: DataTrustStage;
    passed: boolean;
    reason: string;
  }>;
  discrepancies: string[];
  evaluatedAt: string;
}

export class DataTrustFirewallService {
  private evaluations: Map<string, DataTrustEvaluationResult> = new Map();

  public reset(): void {
    this.evaluations.clear();
  }

  public evaluatePipeline(params: {
    evaluationId: string;
    tenantId: string;
    datasetId: string;
    businessDate: string;
    isSchemaValid: boolean;
    isFresh: boolean;
    isTrialBalanceEqual: boolean;
    hasCrossSystemDiscrepancy: boolean;
    isClassificationApproved: boolean;
    isCalculationValid: boolean;
  }): DataTrustEvaluationResult {
    const stageResults: DataTrustEvaluationResult['stageResults'] = [];
    const discrepancies: string[] = [];

    // Stage 1: Capture
    stageResults.push({
      stage: 'CAPTURE',
      passed: true,
      reason: 'Authoritative event captured from canonical outbox.',
    });

    // Stage 2: Validate Schema
    if (!params.isSchemaValid) {
      discrepancies.push('Schema validation failed: Missing required fields or incorrect data types.');
      stageResults.push({ stage: 'VALIDATE', passed: false, reason: 'Schema validation failed.' });
    } else {
      stageResults.push({ stage: 'VALIDATE', passed: true, reason: 'Schema conformant.' });
    }

    // Stage 3: Reconcile Financials & Counts
    if (!params.isTrialBalanceEqual) {
      discrepancies.push('Trial Balance inequality: Debits != Credits. High financial risk.');
      stageResults.push({ stage: 'RECONCILE', passed: false, reason: 'Trial balance unbalanced.' });
    } else if (params.hasCrossSystemDiscrepancy) {
      discrepancies.push('Cross-system variance exceeds soft tolerance threshold.');
      stageResults.push({ stage: 'RECONCILE', passed: false, reason: 'Variance threshold exceeded.' });
    } else {
      stageResults.push({ stage: 'RECONCILE', passed: true, reason: 'Reconciliation verified.' });
    }

    // Stage 4: Classify
    if (!params.isClassificationApproved) {
      discrepancies.push('Data classification unapproved for current consumer.');
      stageResults.push({ stage: 'CLASSIFY', passed: false, reason: 'Classification boundary violated.' });
    } else {
      stageResults.push({ stage: 'CLASSIFY', passed: true, reason: 'Classification approved.' });
    }

    // Stage 5: Calculate
    if (!params.isCalculationValid) {
      discrepancies.push('Metric calculation failed: Division by zero or missing inputs.');
      stageResults.push({ stage: 'CALCULATE', passed: false, reason: 'Calculation error.' });
    } else {
      stageResults.push({ stage: 'CALCULATE', passed: true, reason: 'Calculation verified.' });
    }

    // Stage 6: Assess Trust
    let finalOutcome: TrustOutcome = 'VERIFIED';
    let isPublishable = true;

    if (!params.isTrialBalanceEqual || !params.isSchemaValid || !params.isClassificationApproved) {
      // Fail closed on critical financial or schema violations
      finalOutcome = 'BLOCKED';
      isPublishable = false;
    } else if (!params.isFresh) {
      finalOutcome = 'STALE';
      isPublishable = false;
    } else if (params.hasCrossSystemDiscrepancy) {
      finalOutcome = 'DEGRADED';
      isPublishable = true; // May be displayed with explicit degradation warning
    } else if (!params.isCalculationValid) {
      finalOutcome = 'PROVISIONAL';
      isPublishable = false;
    }

    stageResults.push({
      stage: 'ASSESS_TRUST',
      passed: isPublishable,
      reason: `Trust outcome assessed as ${finalOutcome}.`,
    });

    // Stage 7: Publish
    stageResults.push({
      stage: 'PUBLISH',
      passed: isPublishable,
      reason: isPublishable ? 'Approved for downstream executive display.' : 'Blocked from publication.',
    });

    const result: DataTrustEvaluationResult = {
      evaluationId: params.evaluationId,
      tenantId: params.tenantId,
      datasetId: params.datasetId,
      businessDate: params.businessDate,
      finalOutcome,
      isPublishable,
      stageResults,
      discrepancies,
      evaluatedAt: new Date().toISOString(),
    };

    this.evaluations.set(params.evaluationId, result);
    return result;
  }

  public getEvaluation(evaluationId: string): DataTrustEvaluationResult | undefined {
    return this.evaluations.get(evaluationId);
  }
}

export const dataTrustFirewallService = new DataTrustFirewallService();
