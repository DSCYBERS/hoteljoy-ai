import crypto from 'node:crypto';

export interface ProcurementConsolidationProposal {
  id: string;
  networkId: string;
  supplierCategory: string;
  participatingProperties: string[];
  estimatedTotalUnits: number;
  unconsolidatedTotalCostUSD: number;
  consolidatedTotalCostUSD: number;
  projectedSavingsUSD: number;
  projectedSavingsPct: number;
  requiresIndividualEntityFiscalApproval: true;
  status: 'PROPOSED' | 'SUBMITTED_TO_PHASE11_PROCUREMENT' | 'REJECTED';
}

export interface SharedMaintenanceAssetLoan {
  id: string;
  networkId: string;
  assetId: string;
  assetName: string;
  ownerPropertyId: string;
  borrowerPropertyId: string;
  technicianId?: string;
  technicianCertified: boolean;
  transitRequiredHours: number;
  loanApprovedByOwner: boolean;
  status: 'PENDING_APPROVAL' | 'IN_TRANSIT' | 'ACTIVE_LOAN' | 'RETURNED' | 'REJECTED';
}

export class SharedResourcesProcurementService {
  private procurementProposals = new Map<string, ProcurementConsolidationProposal>();
  private assetLoans = new Map<string, SharedMaintenanceAssetLoan>();

  public analyzeProcurementConsolidation(params: {
    networkId: string;
    supplierCategory: string;
    propertyVolumes: Array<{ propertyId: string; units: number; unitPriceUSD: number }>;
    volumeDiscountRate: number; // e.g. 0.15 for 15% discount
  }): ProcurementConsolidationProposal {
    const totalUnits = params.propertyVolumes.reduce((acc, p) => acc + p.units, 0);
    const unconsolidatedTotal = params.propertyVolumes.reduce((acc, p) => acc + p.units * p.unitPriceUSD, 0);
    const consolidatedTotal = Number((unconsolidatedTotal * (1 - params.volumeDiscountRate)).toFixed(2));
    const savings = Number((unconsolidatedTotal - consolidatedTotal).toFixed(2));

    const proposal: ProcurementConsolidationProposal = {
      id: `proc_${crypto.randomUUID()}`,
      networkId: params.networkId,
      supplierCategory: params.supplierCategory,
      participatingProperties: params.propertyVolumes.map((p) => p.propertyId),
      estimatedTotalUnits: totalUnits,
      unconsolidatedTotalCostUSD: unconsolidatedTotal,
      consolidatedTotalCostUSD: consolidatedTotal,
      projectedSavingsUSD: savings,
      projectedSavingsPct: Number(((savings / unconsolidatedTotal) * 100).toFixed(1)),
      requiresIndividualEntityFiscalApproval: true,
      status: 'PROPOSED',
    };

    this.procurementProposals.set(proposal.id, proposal);
    return proposal;
  }

  public requestMaintenanceAssetLoan(params: {
    networkId: string;
    assetId: string;
    assetName: string;
    ownerPropertyId: string;
    borrowerPropertyId: string;
    technicianId?: string;
    technicianCertified: boolean;
    transitRequiredHours: number;
    ownerApprovalGranted: boolean;
  }): SharedMaintenanceAssetLoan {
    if (!params.technicianCertified) {
      throw new Error(`Technician for asset ${params.assetName} must possess verified safety certification.`);
    }

    if (!params.ownerApprovalGranted) {
      throw new Error(`Asset loan denied: Owner property ${params.ownerPropertyId} must explicitly approve transfer.`);
    }

    const loan: SharedMaintenanceAssetLoan = {
      id: `loan_${crypto.randomUUID()}`,
      networkId: params.networkId,
      assetId: params.assetId,
      assetName: params.assetName,
      ownerPropertyId: params.ownerPropertyId,
      borrowerPropertyId: params.borrowerPropertyId,
      technicianId: params.technicianId,
      technicianCertified: params.technicianCertified,
      transitRequiredHours: params.transitRequiredHours,
      loanApprovedByOwner: params.ownerApprovalGranted,
      status: 'ACTIVE_LOAN',
    };

    this.assetLoans.set(loan.id, loan);
    return loan;
  }

  public getProcurementProposal(id: string): ProcurementConsolidationProposal | undefined {
    return this.procurementProposals.get(id);
  }

  public getAssetLoan(id: string): SharedMaintenanceAssetLoan | undefined {
    return this.assetLoans.get(id);
  }

  public clearAll(): void {
    this.procurementProposals.clear();
    this.assetLoans.clear();
  }
}

export const sharedResourcesProcurement = new SharedResourcesProcurementService();
