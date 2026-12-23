/**
 * Phase 11 V2: Debt Register & Covenant Monitoring
 * Institutional Loan Facility Management, DSCR, Debt Yield, LTV & Headroom Alerts
 */

export interface DebtAgreement {
  id: string;
  tenantId: string;
  propertyId: string;
  facilityName: string;
  lenderName: string;
  principalBalanceCents: number;
  annualInterestRateBps: number; // e.g. 625 = 6.25%
  annualDebtServiceCents: number; // Principal + Interest annual payment
  maturityDate: string; // YYYY-MM-DD
  
  // Covenant Thresholds
  dscrCovenantThresholdScaled: number; // e.g. 125 = 1.25x (scaled by 100)
  ltvCovenantThresholdScaled: number;  // e.g. 7000 = 70.00% (scaled by 100)
  debtYieldCovenantThresholdScaled: number; // e.g. 950 = 9.50% (scaled by 100)

  status: 'ACTIVE' | 'PAID_OFF' | 'DEFAULT';
  createdAt: string;
}

export interface CovenantEvaluationResult {
  agreementId: string;
  evaluationDate: string;
  actualNoiCents: number;
  calculatedDscrScaled: number; // e.g. 142 = 1.42x
  calculatedLtvScaled: number;  // e.g. 6250 = 62.50%
  calculatedDebtYieldScaled: number; // e.g. 1020 = 10.20%
  covenantStatus: 'HEALTHY' | 'WARNING' | 'BREACH';
  headroomDscrScaled: number; // calculated - threshold
  warningNotes?: string;
}

export class DebtCovenantMonitor {
  private agreements: Map<string, DebtAgreement> = new Map();

  public reset(): void {
    this.agreements.clear();
  }

  public registerDebtAgreement(
    tenantId: string,
    propertyId: string,
    params: {
      facilityName: string;
      lenderName: string;
      principalBalanceCents: number;
      annualInterestRateBps: number;
      annualDebtServiceCents: number;
      maturityDate: string;
      dscrCovenantThresholdScaled?: number;
      ltvCovenantThresholdScaled?: number;
      debtYieldCovenantThresholdScaled?: number;
    }
  ): DebtAgreement {
    const agreementId = `debt_${tenantId}_${propertyId}_${Date.now()}`;
    const agreement: DebtAgreement = {
      id: agreementId,
      tenantId,
      propertyId,
      facilityName: params.facilityName,
      lenderName: params.lenderName,
      principalBalanceCents: params.principalBalanceCents,
      annualInterestRateBps: params.annualInterestRateBps,
      annualDebtServiceCents: params.annualDebtServiceCents,
      maturityDate: params.maturityDate,
      dscrCovenantThresholdScaled: params.dscrCovenantThresholdScaled ?? 125, // 1.25x
      ltvCovenantThresholdScaled: params.ltvCovenantThresholdScaled ?? 7000,   // 70.00%
      debtYieldCovenantThresholdScaled: params.debtYieldCovenantThresholdScaled ?? 950, // 9.50%
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    this.agreements.set(agreementId, agreement);
    return agreement;
  }

  public getAgreements(tenantId: string, propertyId: string): DebtAgreement[] {
    return Array.from(this.agreements.values()).filter(
      a => a.tenantId === tenantId && a.propertyId === propertyId
    );
  }

  public getAgreement(agreementId: string): DebtAgreement | undefined {
    return this.agreements.get(agreementId);
  }

  /**
   * Evaluates debt covenants against current operational Net Operating Income (NOI)
   * and property appraised value.
   */
  public evaluateCovenants(
    agreementId: string,
    params: {
      actualNoiCents: number;
      appraisedPropertyValueCents: number;
      evaluationDate?: string;
    }
  ): CovenantEvaluationResult {
    const agreement = this.agreements.get(agreementId);
    if (!agreement) throw new Error(`Debt agreement not found: ${agreementId}`);

    const evaluationDate = params.evaluationDate || new Date().toISOString().split('T')[0];

    // 1. DSCR = NOI / Annual Debt Service (scaled by 100)
    const calculatedDscrScaled = agreement.annualDebtServiceCents > 0
      ? Math.round((params.actualNoiCents * 100) / agreement.annualDebtServiceCents)
      : 999;

    // 2. LTV = Principal / Appraised Value (scaled by 100 for basis points: 7000 = 70.00%)
    const calculatedLtvScaled = params.appraisedPropertyValueCents > 0
      ? Math.round((agreement.principalBalanceCents * 10000) / params.appraisedPropertyValueCents)
      : 0;

    // 3. Debt Yield = NOI / Principal Balance (scaled by 100 for bps: 950 = 9.50%)
    const calculatedDebtYieldScaled = agreement.principalBalanceCents > 0
      ? Math.round((params.actualNoiCents * 10000) / agreement.principalBalanceCents)
      : 0;

    const headroomDscrScaled = calculatedDscrScaled - agreement.dscrCovenantThresholdScaled;

    let covenantStatus: CovenantEvaluationResult['covenantStatus'] = 'HEALTHY';
    let warningNotes: string | undefined;

    if (
      calculatedDscrScaled < agreement.dscrCovenantThresholdScaled ||
      calculatedLtvScaled > agreement.ltvCovenantThresholdScaled ||
      calculatedDebtYieldScaled < agreement.debtYieldCovenantThresholdScaled
    ) {
      covenantStatus = 'BREACH';
      warningNotes = `Lender covenant breach detected: DSCR=${(calculatedDscrScaled / 100).toFixed(2)}x (Min: ${(agreement.dscrCovenantThresholdScaled / 100).toFixed(2)}x), LTV=${(calculatedLtvScaled / 100).toFixed(2)}% (Max: ${(agreement.ltvCovenantThresholdScaled / 100).toFixed(2)}%), Debt Yield=${(calculatedDebtYieldScaled / 100).toFixed(2)}% (Min: ${(agreement.debtYieldCovenantThresholdScaled / 100).toFixed(2)}%).`;
    } else if (headroomDscrScaled < 15) { // Headroom < 0.15x
      covenantStatus = 'WARNING';
      warningNotes = `Tight covenant headroom alert: DSCR ${(calculatedDscrScaled / 100).toFixed(2)}x is within ${(headroomDscrScaled / 100).toFixed(2)}x of covenant threshold.`;
    }

    return {
      agreementId,
      evaluationDate,
      actualNoiCents: params.actualNoiCents,
      calculatedDscrScaled,
      calculatedLtvScaled,
      calculatedDebtYieldScaled,
      covenantStatus,
      headroomDscrScaled,
      warningNotes
    };
  }
}

export const debtCovenantMonitor = new DebtCovenantMonitor();
