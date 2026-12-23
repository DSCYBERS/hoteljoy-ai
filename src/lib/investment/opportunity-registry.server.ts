import crypto from 'node:crypto';

export type OpportunityType =
  | 'HOTEL_ACQUISITION'
  | 'NEW_DEVELOPMENT'
  | 'HOTEL_RENOVATION'
  | 'HOTEL_EXPANSION'
  | 'ASSET_REPOSITIONING'
  | 'MANAGEMENT_CONTRACT'
  | 'FRANCHISE_AGREEMENT'
  | 'LEASE_INVESTMENT'
  | 'ACQUISITION_AND_REPOSITION'
  | 'ADAPTIVE_REUSE'
  | 'MANAGEMENT_CONTRACT_TAKEOVER'
  | 'FRANCHISE_EXPANSION';

export type TargetAssetClass = 'LUXURY' | 'UPSCALE' | 'MIDSCALE' | 'ECONOMY' | 'EXTENDED_STAY';
export type PipelineStage =
  | 'IDENTIFIED'
  | 'SCREENING'
  | 'UNDERWRITING_ACTIVE'
  | 'LOI_PENDING'
  | 'DILIGENCE'
  | 'COMMITTEE_APPROVAL'
  | 'CLOSING_ESCROW'
  | 'CLOSED'
  | 'PASSED';

export interface InvestmentOpportunity {
  opportunityId: string;
  propertyName: string;
  propertyCode: string;
  market: string;
  address: string;
  roomCount: number;
  targetAssetClass: TargetAssetClass;
  investmentType: OpportunityType;
  estimatedAcquisitionPriceUsd: number;
  currency: string;
  sponsorEntity: string;
  pipelineStage: PipelineStage;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export class OpportunityRegistryService {
  private opportunities = new Map<string, InvestmentOpportunity>();

  public createOpportunity(params: {
    opportunityId?: string;
    propertyName: string;
    propertyCode: string;
    market: string;
    address: string;
    roomCount: number;
    targetAssetClass: TargetAssetClass;
    investmentType: OpportunityType;
    estimatedAcquisitionPriceUsd: number;
    currency?: string;
    sponsorEntity: string;
    pipelineStage?: PipelineStage;
    isVerified?: boolean;
  }): InvestmentOpportunity {
    if (params.roomCount <= 0) {
      throw new Error(`Room count must be greater than zero, received: ${params.roomCount}`);
    }

    if (params.estimatedAcquisitionPriceUsd <= 0) {
      throw new Error(`Estimated acquisition price must be greater than zero, received: ${params.estimatedAcquisitionPriceUsd}`);
    }

    const opportunityId = params.opportunityId || `opp_${crypto.randomUUID()}`;

    const opp: InvestmentOpportunity = {
      opportunityId,
      propertyName: params.propertyName,
      propertyCode: params.propertyCode,
      market: params.market,
      address: params.address,
      roomCount: params.roomCount,
      targetAssetClass: params.targetAssetClass,
      investmentType: params.investmentType,
      estimatedAcquisitionPriceUsd: params.estimatedAcquisitionPriceUsd,
      currency: params.currency || 'USD',
      sponsorEntity: params.sponsorEntity,
      pipelineStage: params.pipelineStage || 'IDENTIFIED',
      isVerified: params.isVerified ?? false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.opportunities.set(opportunityId, opp);
    return opp;
  }

  public getOpportunity(id: string): InvestmentOpportunity | undefined {
    return this.opportunities.get(id);
  }

  public listOpportunities(stage?: PipelineStage): InvestmentOpportunity[] {
    const list = Array.from(this.opportunities.values());
    if (stage) {
      return list.filter((o) => o.pipelineStage === stage);
    }
    return list;
  }

  public updatePipelineStage(id: string, stage: PipelineStage): InvestmentOpportunity {
    const opp = this.opportunities.get(id);
    if (!opp) throw new Error(`Opportunity ${id} not found.`);
    opp.pipelineStage = stage;
    opp.updatedAt = new Date().toISOString();
    return opp;
  }

  public setVerificationStatus(id: string, isVerified: boolean): InvestmentOpportunity {
    const opp = this.opportunities.get(id);
    if (!opp) throw new Error(`Opportunity ${id} not found.`);
    opp.isVerified = isVerified;
    opp.updatedAt = new Date().toISOString();
    return opp;
  }

  public reset(): void {
    this.opportunities.clear();
  }

  public clearAll(): void {
    this.reset();
  }
}

export const opportunityRegistry = new OpportunityRegistryService();
