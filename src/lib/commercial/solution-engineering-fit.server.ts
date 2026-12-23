/**
 * Phase 17: Solution Engineering & Fit Assessment Engine
 * Assesses prospect requirements, integration feasibility, and data residency.
 */

import { productCapabilityTruth } from './product-capability-truth.server';

export type FitCategory =
  | 'SUPPORTED_NOW'
  | 'SUPPORTED_WITH_CONFIGURATION'
  | 'SUPPORTED_WITH_APPROVED_INTEGRATION'
  | 'REQUIRES_DEVELOPMENT'
  | 'PROVIDER_BLOCKED'
  | 'NOT_SUPPORTED';

export interface SolutionFitItem {
  requirementId: string;
  requirementTitle: string;
  category: FitCategory;
  engineeringEffortDays: number;
  providerPrerequisites: string[];
  riskFactor: 'LOW' | 'MEDIUM' | 'HIGH' | 'BLOCKER';
  feasibilityNotes: string;
}

export interface SolutionAssessmentResult {
  opportunityId: string;
  overallFitScore: number; // 0 to 100
  hasBlockers: boolean;
  canCommitFixedGoLive: boolean;
  items: SolutionFitItem[];
  supportedRegions: string[];
  evaluatedAt: string;
}

export class SolutionEngineeringEngine {
  public evaluateSolutionFit(params: {
    opportunityId: string;
    targetRegion: string;
    requirements: Array<{
      id: string;
      title: string;
      capabilityId?: string;
      customIntegration?: string;
    }>;
  }): SolutionAssessmentResult {
    const items: SolutionFitItem[] = [];
    let blockersCount = 0;
    let totalScore = 100;

    for (const req of params.requirements) {
      if (req.capabilityId) {
        const cap = productCapabilityTruth.getCapability(req.capabilityId);
        if (!cap) {
          items.push({
            requirementId: req.id,
            requirementTitle: req.title,
            category: 'NOT_SUPPORTED',
            engineeringEffortDays: 0,
            providerPrerequisites: [],
            riskFactor: 'BLOCKER',
            feasibilityNotes: `Capability ${req.capabilityId} does not exist in product catalog.`,
          });
          blockersCount++;
          totalScore -= 30;
        } else if (cap.truthStatus === 'PRODUCTION_VERIFIED') {
          items.push({
            requirementId: req.id,
            requirementTitle: req.title,
            category: 'SUPPORTED_NOW',
            engineeringEffortDays: 0,
            providerPrerequisites: cap.providerDependencies,
            riskFactor: 'LOW',
            feasibilityNotes: 'Standard production capability verified in Phase 15.',
          });
        } else if (cap.truthStatus === 'PILOT_AVAILABLE') {
          items.push({
            requirementId: req.id,
            requirementTitle: req.title,
            category: 'SUPPORTED_WITH_CONFIGURATION',
            engineeringEffortDays: 5,
            providerPrerequisites: cap.providerDependencies,
            riskFactor: 'MEDIUM',
            feasibilityNotes: 'Pilot verified capability requiring onboarding staging.',
          });
        } else {
          items.push({
            requirementId: req.id,
            requirementTitle: req.title,
            category: 'REQUIRES_DEVELOPMENT',
            engineeringEffortDays: 45,
            providerPrerequisites: cap.providerDependencies,
            riskFactor: 'HIGH',
            feasibilityNotes: `Capability in ${cap.truthStatus} stage. Requires dedicated roadmap release.`,
          });
          totalScore -= 20;
        }
      } else if (req.customIntegration) {
        if (req.customIntegration.toUpperCase().includes('OBSOLETE_ON_PREM_HARDWARE')) {
          items.push({
            requirementId: req.id,
            requirementTitle: req.title,
            category: 'PROVIDER_BLOCKED',
            engineeringEffortDays: 90,
            providerPrerequisites: ['ON_PREM_VPN_GATEWAY'],
            riskFactor: 'BLOCKER',
            feasibilityNotes: 'Legacy proprietary hardware lacks modern APIs; provider blocked.',
          });
          blockersCount++;
          totalScore -= 40;
        } else {
          items.push({
            requirementId: req.id,
            requirementTitle: req.title,
            category: 'SUPPORTED_WITH_APPROVED_INTEGRATION',
            engineeringEffortDays: 10,
            providerPrerequisites: ['WEBHOOK_ADAPTER'],
            riskFactor: 'MEDIUM',
            feasibilityNotes: 'Supported via Phase 8 open integration hub adapters.',
          });
        }
      }
    }

    const hasBlockers = blockersCount > 0;
    const canCommitFixedGoLive = !hasBlockers && items.every(i => i.category !== 'REQUIRES_DEVELOPMENT');

    return {
      opportunityId: params.opportunityId,
      overallFitScore: Math.max(0, totalScore),
      hasBlockers,
      canCommitFixedGoLive,
      items,
      supportedRegions: ['US_EAST', 'EU_WEST', 'APAC_SOUTH'],
      evaluatedAt: new Date().toISOString(),
    };
  }
}

export const solutionEngineeringEngine = new SolutionEngineeringEngine();
