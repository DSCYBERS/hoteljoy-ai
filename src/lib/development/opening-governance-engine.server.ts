/**
 * AI Hotel OS — Phase 22: Global Hotel Development Execution & Pre-Opening OS
 * Opening Governance Engine & 12 Critical Opening Readiness Gates (G01–G12)
 *
 * Algorithmically evaluates building occupancy, life safety, commissioning, rooms,
 * staff, PMS, payments, and Phase 15 release gates to derive GO / NO-GO decisions.
 */

export interface GateEvaluation {
  gateCode: string;
  name: string;
  status: 'PASSED' | 'PASSED_WITH_CONDITIONS' | 'FAILED' | 'NOT_RUN';
  evidenceReference?: string;
  blockingReason?: string;
}

export interface OpeningReadinessAssessment {
  openingPlanId: string;
  projectId: string;
  propertyId: string;
  environment: 'SYNTHETIC_SANDBOX' | 'AUTHORIZED_PRODUCTION';
  requestedOpeningScope: {
    roomIds: string[];
    capabilities: string[];
  };
  gates: Record<string, GateEvaluation>;
  decision: 'GO' | 'GO_WITH_RESTRICTIONS' | 'NO_GO';
  productionActivationAllowed: boolean;
  requiresHumanReview: boolean;
  evaluatedAt: string;
}

export class OpeningGovernanceEngine {
  private assessments = new Map<string, OpeningReadinessAssessment>();

  /**
   * Derive opening readiness decision from verified domain evidence
   */
  public evaluateOpeningGates(params: {
    openingPlanId: string;
    projectId: string;
    propertyId: string;
    environment: 'SYNTHETIC_SANDBOX' | 'AUTHORIZED_PRODUCTION';
    requestedRoomIds: string[];
    requestedCapabilities: string[];
    evidence: {
      hasValidOccupancyCertificate: boolean;
      occupancyCertRef?: string;
      hasLifeSafetyApproval: boolean;
      lifeSafetyRef?: string;
      isCommissioningComplete: boolean;
      areRoomsPhysicallyAccepted: boolean;
      unacceptedRoomCount: number;
      isStaffTrained: boolean;
      isPmsConfigured: boolean;
      isOtaCredentialsVerified: boolean;
      isPaymentGatewayLive: boolean;
      isFnBHealthPermitValid: boolean;
      isNetworkVlanSegregated: boolean;
      isPhase15AssurancePassed: boolean;
      executiveSignoffCount: number; // Requires >= 3
    };
  }): OpeningReadinessAssessment {
    const { evidence } = params;
    const gates: Record<string, GateEvaluation> = {};

    // G01: Physical Occupancy
    gates.G01 = {
      gateCode: 'G01',
      name: 'Physical Occupancy Authorization',
      status: evidence.hasValidOccupancyCertificate ? 'PASSED' : 'FAILED',
      evidenceReference: evidence.occupancyCertRef,
      blockingReason: evidence.hasValidOccupancyCertificate ? undefined : 'Missing municipal Certificate of Occupancy',
    };

    // G02: Life Safety Systems
    gates.G02 = {
      gateCode: 'G02',
      name: 'Life Safety Systems Signoff',
      status: evidence.hasLifeSafetyApproval ? 'PASSED' : 'FAILED',
      evidenceReference: evidence.lifeSafetyRef,
      blockingReason: evidence.hasLifeSafetyApproval ? undefined : 'Fire Marshal / Smoke control signoff pending',
    };

    // G03: MEP Commissioning
    gates.G03 = {
      gateCode: 'G03',
      name: 'Physical Systems Commissioning',
      status: evidence.isCommissioningComplete ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isCommissioningComplete ? undefined : 'Critical equipment commissioning incomplete',
    };

    // G04: Guest Rooms Acceptance
    gates.G04 = {
      gateCode: 'G04',
      name: 'Guest Room Physical Acceptance',
      status:
        evidence.areRoomsPhysicallyAccepted && evidence.unacceptedRoomCount === 0
          ? 'PASSED'
          : evidence.unacceptedRoomCount > 0
          ? 'PASSED_WITH_CONDITIONS'
          : 'FAILED',
      blockingReason:
        evidence.unacceptedRoomCount > 0
          ? `${evidence.unacceptedRoomCount} rooms have open defects`
          : undefined,
    };

    // G05: Hotel Operations & Staff
    gates.G05 = {
      gateCode: 'G05',
      name: 'Hotel Staff Operations & Training',
      status: evidence.isStaffTrained ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isStaffTrained ? undefined : 'Staff training incomplete in Phase 13',
    };

    // G06: PMS Readiness
    gates.G06 = {
      gateCode: 'G06',
      name: 'PMS Room Master & Folios',
      status: evidence.isPmsConfigured ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isPmsConfigured ? undefined : 'PMS room inventory not mapped',
    };

    // G07: OTA Channel Distribution
    gates.G07 = {
      gateCode: 'G07',
      name: 'OTA Channel Manager Cutover',
      status: evidence.isOtaCredentialsVerified ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isOtaCredentialsVerified ? undefined : 'Phase 2 credentials unverified',
    };

    // G08: Payments & Finance
    gates.G08 = {
      gateCode: 'G08',
      name: 'Payments & Opening Ledger',
      status: evidence.isPaymentGatewayLive ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isPaymentGatewayLive ? undefined : 'Merchant payment gateway inactive',
    };

    // G09: F&B Readiness
    gates.G09 = {
      gateCode: 'G09',
      name: 'Food & Beverage Health Permit',
      status: evidence.isFnBHealthPermitValid ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isFnBHealthPermitValid ? undefined : 'Health Department permit missing',
    };

    // G10: Technology & Security
    gates.G10 = {
      gateCode: 'G10',
      name: 'Technology & Wi-Fi Segregation',
      status: evidence.isNetworkVlanSegregated ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isNetworkVlanSegregated ? undefined : 'Guest Wi-Fi VLAN not isolated',
    };

    // G11: Phase 15 Launch Assurance
    gates.G11 = {
      gateCode: 'G11',
      name: 'Phase 15 Release Assurance Gates',
      status: evidence.isPhase15AssurancePassed ? 'PASSED' : 'FAILED',
      blockingReason: evidence.isPhase15AssurancePassed ? undefined : 'Phase 15 verification gates not passed',
    };

    // G12: Authorized Grand Opening
    gates.G12 = {
      gateCode: 'G12',
      name: 'Executive Sign-Off Quorum',
      status: evidence.executiveSignoffCount >= 3 ? 'PASSED' : 'FAILED',
      blockingReason: evidence.executiveSignoffCount >= 3 ? undefined : 'Requires at least 3 executive signatures',
    };

    // DERIVE DECISION (Strict life-safety & legal invariants)
    const isCriticalSafetyPass = gates.G01.status === 'PASSED' && gates.G02.status === 'PASSED';
    const isCoreOpsPass = gates.G05.status === 'PASSED' && gates.G06.status === 'PASSED';
    const isAssurancePass = gates.G11.status === 'PASSED' && gates.G12.status === 'PASSED';

    let decision: OpeningReadinessAssessment['decision'] = 'NO_GO';
    let productionActivationAllowed = false;

    if (!isCriticalSafetyPass || !isAssurancePass) {
      decision = 'NO_GO';
    } else if (gates.G04.status === 'PASSED_WITH_CONDITIONS' || !evidence.isFnBHealthPermitValid) {
      decision = 'GO_WITH_RESTRICTIONS';
      productionActivationAllowed = params.environment === 'SYNTHETIC_SANDBOX';
    } else if (isCoreOpsPass && gates.G03.status === 'PASSED' && gates.G08.status === 'PASSED') {
      decision = 'GO';
      productionActivationAllowed = true;
    }

    const assessment: OpeningReadinessAssessment = {
      openingPlanId: params.openingPlanId,
      projectId: params.projectId,
      propertyId: params.propertyId,
      environment: params.environment,
      requestedOpeningScope: {
        roomIds: params.requestedRoomIds,
        capabilities: params.requestedCapabilities,
      },
      gates,
      decision,
      productionActivationAllowed,
      requiresHumanReview: decision !== 'GO',
      evaluatedAt: new Date().toISOString(),
    };

    this.assessments.set(params.openingPlanId, assessment);
    return assessment;
  }

  public getAssessment(planId: string): OpeningReadinessAssessment | undefined {
    return this.assessments.get(planId);
  }

  public reset(): void {
    this.assessments.clear();
  }
}

export const openingGovernanceEngine = new OpeningGovernanceEngine();
