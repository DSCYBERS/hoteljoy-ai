/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Construction Cost Control, Contract Administration & Payment Certification
 *
 * Implements budget tracking, variation/change orders, contract retention (5%),
 * payment applications vs certified amounts, and Estimate at Completion (EAC).
 */

export interface ConstructionContract {
  contractId: string;
  projectId: string;
  contractorName: string;
  contractCode: string;
  contractForm: 'FIDIC_RED' | 'FIDIC_SILVER' | 'AIA_A101' | 'JCT_DESIGN_BUILD';
  contractValueUsd: number;
  retentionPct: number; // e.g. 0.05 for 5%
  retainedTotalUsd: number;
  status: 'DRAFT' | 'ACTIVE' | 'SUBSTANTIALLY_COMPLETE' | 'DEFECTS_LIABILITY' | 'FINAL_CLOSED';
  effectiveDate: string;
}

export interface ConstructionVariation {
  variationId: string;
  projectId: string;
  contractId: string;
  variationCode: string;
  title: string;
  scopeDelta: string;
  costDeltaUsd: number;
  scheduleImpactDays: number;
  status: 'REQUESTED' | 'TECHNICAL_REVIEW' | 'APPROVED' | 'REJECTED';
  authorizedBy?: string;
  authorizedAt?: string;
}

export interface PaymentCertificate {
  certificateId: string;
  projectId: string;
  contractId: string;
  certificateNumber: string;
  periodEndDate: string;
  applicationAmountUsd: number;
  certifiedAmountUsd: number;
  retentionDeductionUsd: number;
  netCertifiedUsd: number;
  status: 'CERTIFIED' | 'SUBMITTED_TO_AP' | 'PAID_SETTLED';
  certifiedBy: string;
  certifiedAt: string;
}

export interface ProjectCostSummary {
  projectId: string;
  approvedOriginalBudgetUsd: number;
  approvedVariationsUsd: number;
  currentControlBudgetUsd: number;
  contingencyBudgetUsd: number;
  committedContractsUsd: number;
  certifiedWorkToDateUsd: number;
  totalRetentionsHeldUsd: number;
  estimateAtCompletionUsd: number;
  costVarianceUsd: number;
}

export class CostAndContractsService {
  private contracts = new Map<string, ConstructionContract>();
  private variations = new Map<string, ConstructionVariation>();
  private certificates = new Map<string, PaymentCertificate>();
  private projectBudgets = new Map<string, { original: number; contingency: number }>();

  public setProjectBudget(projectId: string, originalBudgetUsd: number, contingencyBudgetUsd: number): void {
    if (originalBudgetUsd <= 0) throw new Error('Original budget must be greater than zero');
    this.projectBudgets.set(projectId, { original: originalBudgetUsd, contingency: contingencyBudgetUsd });
  }

  public registerContract(params: {
    contractId?: string;
    projectId: string;
    contractorName: string;
    contractCode: string;
    contractForm: ConstructionContract['contractForm'];
    contractValueUsd: number;
    retentionPct?: number;
    effectiveDate: string;
  }): ConstructionContract {
    if (params.contractValueUsd <= 0) throw new Error('Contract value must be greater than zero');

    const contractId = params.contractId || `cnt_${params.contractCode}`;
    const contract: ConstructionContract = {
      contractId,
      projectId: params.projectId,
      contractorName: params.contractorName,
      contractCode: params.contractCode,
      contractForm: params.contractForm,
      contractValueUsd: params.contractValueUsd,
      retentionPct: params.retentionPct ?? 0.05,
      retainedTotalUsd: 0,
      status: 'ACTIVE',
      effectiveDate: params.effectiveDate,
    };

    this.contracts.set(contractId, contract);
    return contract;
  }

  public submitVariation(params: {
    variationId?: string;
    projectId: string;
    contractId: string;
    variationCode: string;
    title: string;
    scopeDelta: string;
    costDeltaUsd: number;
    scheduleImpactDays?: number;
  }): ConstructionVariation {
    // Check duplicate variation code
    for (const v of this.variations.values()) {
      if (v.projectId === params.projectId && v.variationCode === params.variationCode) {
        throw new Error(`Duplicate variation code ${params.variationCode} on project ${params.projectId}`);
      }
    }

    const contract = this.contracts.get(params.contractId);
    if (!contract) throw new Error(`Contract ${params.contractId} not found`);

    const variationId = params.variationId || `var_${params.variationCode}`;
    const variation: ConstructionVariation = {
      variationId,
      projectId: params.projectId,
      contractId: params.contractId,
      variationCode: params.variationCode,
      title: params.title,
      scopeDelta: params.scopeDelta,
      costDeltaUsd: params.costDeltaUsd,
      scheduleImpactDays: params.scheduleImpactDays ?? 0,
      status: 'REQUESTED',
    };

    this.variations.set(variationId, variation);
    return variation;
  }

  public approveVariation(variationId: string, authorizedBy: string): ConstructionVariation {
    const variation = this.variations.get(variationId);
    if (!variation) throw new Error(`Variation ${variationId} not found`);

    const contract = this.contracts.get(variation.contractId);
    if (!contract) throw new Error(`Contract ${variation.contractId} not found`);

    variation.status = 'APPROVED';
    variation.authorizedBy = authorizedBy;
    variation.authorizedAt = new Date().toISOString();

    // Adjust contract value
    contract.contractValueUsd += variation.costDeltaUsd;
    return variation;
  }

  public issuePaymentCertificate(params: {
    certificateId?: string;
    projectId: string;
    contractId: string;
    certificateNumber: string;
    periodEndDate: string;
    applicationAmountUsd: number;
    certifiedAmountUsd: number;
    certifiedBy: string;
  }): PaymentCertificate {
    const contract = this.contracts.get(params.contractId);
    if (!contract) throw new Error(`Contract ${params.contractId} not found`);

    if (params.certifiedAmountUsd > params.applicationAmountUsd) {
      throw new Error('Certified amount cannot exceed contractor application amount');
    }

    const retentionDeductionUsd = Math.round(params.certifiedAmountUsd * contract.retentionPct);
    const netCertifiedUsd = params.certifiedAmountUsd - retentionDeductionUsd;

    contract.retainedTotalUsd += retentionDeductionUsd;

    const certId = params.certificateId || `cert_${params.certificateNumber}`;
    const cert: PaymentCertificate = {
      certificateId: certId,
      projectId: params.projectId,
      contractId: params.contractId,
      certificateNumber: params.certificateNumber,
      periodEndDate: params.periodEndDate,
      applicationAmountUsd: params.applicationAmountUsd,
      certifiedAmountUsd: params.certifiedAmountUsd,
      retentionDeductionUsd,
      netCertifiedUsd,
      status: 'CERTIFIED', // NOTE: certified does NOT mean paid; Finance ERP pays it!
      certifiedBy: params.certifiedBy,
      certifiedAt: new Date().toISOString(),
    };

    this.certificates.set(certId, cert);
    return cert;
  }

  public getCostSummary(projectId: string): ProjectCostSummary {
    const budget = this.projectBudgets.get(projectId) ?? { original: 0, contingency: 0 };
    const projectContracts = Array.from(this.contracts.values()).filter((c) => c.projectId === projectId);
    const projectVariations = Array.from(this.variations.values()).filter(
      (v) => v.projectId === projectId && v.status === 'APPROVED'
    );
    const projectCerts = Array.from(this.certificates.values()).filter((c) => c.projectId === projectId);

    const approvedVariationsUsd = projectVariations.reduce((s, v) => s + v.costDeltaUsd, 0);
    const currentControlBudgetUsd = budget.original + approvedVariationsUsd;
    const committedContractsUsd = projectContracts.reduce((s, c) => s + c.contractValueUsd, 0);
    const certifiedWorkToDateUsd = projectCerts.reduce((s, c) => s + c.certifiedAmountUsd, 0);
    const totalRetentionsHeldUsd = projectContracts.reduce((s, c) => s + c.retainedTotalUsd, 0);

    const estimateAtCompletionUsd = committedContractsUsd;
    const costVarianceUsd = currentControlBudgetUsd - estimateAtCompletionUsd;

    return {
      projectId,
      approvedOriginalBudgetUsd: budget.original,
      approvedVariationsUsd,
      currentControlBudgetUsd,
      contingencyBudgetUsd: budget.contingency,
      committedContractsUsd,
      certifiedWorkToDateUsd,
      totalRetentionsHeldUsd,
      estimateAtCompletionUsd,
      costVarianceUsd,
    };
  }

  public reset(): void {
    this.contracts.clear();
    this.variations.clear();
    this.certificates.clear();
    this.projectBudgets.clear();
  }
}

export const costAndContracts = new CostAndContractsService();
