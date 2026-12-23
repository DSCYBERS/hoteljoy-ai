/**
 * Phase 17: Lead Qualification & ICP Scoring Engine
 * Evaluates prospect fit across property archetypes, tech stacks, and buying horizons.
 * Enforces explainable scoring without arbitrary numbers.
 */

export type LeadStatus =
  | 'UNRESEARCHED'
  | 'RESEARCHED'
  | 'VERIFIED'
  | 'QUALIFICATION_REQUIRED'
  | 'QUALIFIED'
  | 'NOT_A_FIT'
  | 'NURTURE'
  | 'DO_NOT_CONTACT';

export interface CommercialLead {
  id: string;
  accountId: string;
  contactId?: string;
  leadSource: string;
  status: LeadStatus;
  icpScore: number; // 0 to 100
  primaryPainPoint?: string;
  requiredIntegrations: string[];
  purchaseHorizonMonths?: number;
  budgetRange?: string;
  qualificationNotes?: string;
  qualifiedAt?: string;
  qualifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QualificationCriteria {
  evidencedRooms?: number;
  category: 'BOUTIQUE' | 'INDEPENDENT' | 'RESORT' | 'CHAIN_AFFILIATED' | 'BUSINESS' | 'LUXURY';
  hasLegacyPms: boolean;
  needsOtaChannelManager: boolean;
  needsDirectBooking: boolean;
  budgetConfirmed: boolean;
  purchaseHorizonMonths?: number;
  hasDedicatedGeneralManagerOrOwnerContact: boolean;
}

export class LeadQualificationEngine {
  private leads = new Map<string, CommercialLead>();

  public createLead(params: {
    id: string;
    accountId: string;
    contactId?: string;
    leadSource: string;
    primaryPainPoint?: string;
    requiredIntegrations?: string[];
  }): CommercialLead {
    const now = new Date().toISOString();
    const lead: CommercialLead = {
      id: params.id,
      accountId: params.accountId,
      contactId: params.contactId,
      leadSource: params.leadSource,
      status: 'UNRESEARCHED',
      icpScore: 0,
      primaryPainPoint: params.primaryPainPoint,
      requiredIntegrations: params.requiredIntegrations ?? [],
      createdAt: now,
      updatedAt: now,
    };

    this.leads.set(lead.id, lead);
    return lead;
  }

  public getLead(id: string): CommercialLead | undefined {
    return this.leads.get(id);
  }

  public evaluateICP(criteria: QualificationCriteria): { score: number; breakdown: Record<string, number> } {
    let score = 0;
    const breakdown: Record<string, number> = {};

    // 1. Property Scale / Room Count (ideal: 20 to 500 rooms)
    if (criteria.evidencedRooms) {
      if (criteria.evidencedRooms >= 20 && criteria.evidencedRooms <= 500) {
        breakdown['room_count_fit'] = 25;
        score += 25;
      } else if (criteria.evidencedRooms > 500) {
        breakdown['room_count_fit'] = 15; // Requires enterprise deal desk
        score += 15;
      } else {
        breakdown['room_count_fit'] = 10;
        score += 10;
      }
    } else {
      breakdown['room_count_fit'] = 5; // Unverified
      score += 5;
    }

    // 2. Need for First-Party OTA Channel Management (High value driver)
    if (criteria.needsOtaChannelManager) {
      breakdown['ota_need'] = 25;
      score += 25;
    }

    // 3. Need for Direct Booking Engine
    if (criteria.needsDirectBooking) {
      breakdown['direct_booking_need'] = 15;
      score += 15;
    }

    // 4. Replacing Legacy/Fragmented Tech Stack
    if (criteria.hasLegacyPms) {
      breakdown['legacy_pms_replacement'] = 15;
      score += 15;
    }

    // 5. Decision Maker Authority
    if (criteria.hasDedicatedGeneralManagerOrOwnerContact) {
      breakdown['decision_maker_contact'] = 10;
      score += 10;
    }

    // 6. Buying Horizon (< 6 months is high urgency)
    if (criteria.purchaseHorizonMonths && criteria.purchaseHorizonMonths <= 6) {
      breakdown['near_term_horizon'] = 10;
      score += 10;
    }

    return { score: Math.min(100, score), breakdown };
  }

  public qualifyLead(id: string, criteria: QualificationCriteria, reviewerId: string): CommercialLead {
    const lead = this.leads.get(id);
    if (!lead) throw new Error(`Lead ${id} not found`);

    const { score, breakdown } = this.evaluateICP(criteria);
    const now = new Date().toISOString();

    lead.icpScore = score;
    lead.purchaseHorizonMonths = criteria.purchaseHorizonMonths;
    lead.updatedAt = now;

    if (score >= 60) {
      lead.status = 'QUALIFIED';
      lead.qualifiedAt = now;
      lead.qualifiedBy = reviewerId;
      lead.qualificationNotes = `Qualified with score ${score}/100. Breakdown: ${JSON.stringify(breakdown)}`;
    } else if (score >= 35) {
      lead.status = 'NURTURE';
      lead.qualificationNotes = `Nurture pipeline. Score ${score}/100. Breakdown: ${JSON.stringify(breakdown)}`;
    } else {
      lead.status = 'NOT_A_FIT';
      lead.qualificationNotes = `Disqualified: Low ICP fit (${score}/100). Breakdown: ${JSON.stringify(breakdown)}`;
    }

    return lead;
  }

  public clear(): void {
    this.leads.clear();
  }
}

export const leadQualificationEngine = new LeadQualificationEngine();
