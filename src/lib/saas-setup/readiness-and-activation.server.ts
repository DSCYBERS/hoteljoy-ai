/**
 * Hotel Readiness Audit & Selective Capability Activation Engine
 * 
 * Evaluates 10 pre-activation gates before a hotel can flip from ONBOARDING to ACTIVE.
 * Supports selective activation: PMS & Front Desk can open for walk-ins/direct bookings
 * even if OTA certification or online payment gateway is still pending provider KYC.
 */

export interface ReadinessGateResult {
  gateCode: string;
  name: string;
  isMandatoryForDirect: boolean;
  isMandatoryForOta: boolean;
  status: 'PASSED' | 'FAILED' | 'PENDING_EXTERNAL_PROVIDER';
  evidenceRef?: string;
  remediation?: string;
}

export interface ActivationAuditDecision {
  propertyId: string;
  overallDecision: 'FULL_ACTIVATION' | 'GO_WITH_RESTRICTIONS' | 'NO_GO';
  readinessScorePct: number;
  allowedCapabilities: string[];
  restrictedCapabilities: string[];
  gates: Record<string, ReadinessGateResult>;
  auditedAt: string;
}

export class ReadinessAndActivationService {
  private audits = new Map<string, ActivationAuditDecision>();

  public evaluateReadiness(params: {
    propertyId: string;
    hasLegalIdentity: boolean;
    hasPropertyProfile: boolean;
    totalRoomsCount: number;
    hasRatePlanAndTaxes: boolean;
    hasStaffLeadership: boolean;
    hasBankSettlement: boolean;
    hasPaymentGatewayOrPayAtProperty: boolean;
    isPmsConfigured: boolean;
    hasVerifiedCommunications: boolean;
    hasOtaChannelReady: boolean;
  }): ActivationAuditDecision {
    const gates: Record<string, ReadinessGateResult> = {
      R01: {
        gateCode: 'R01',
        name: 'Legal Entity & Business Identity',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.hasLegalIdentity ? 'PASSED' : 'FAILED',
        remediation: 'Submit registered legal business name and tax registration.',
      },
      R02: {
        gateCode: 'R02',
        name: 'Property Profile & Policies',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.hasPropertyProfile ? 'PASSED' : 'FAILED',
        remediation: 'Configure hotel address, check-in times, and cancellation policies.',
      },
      R03: {
        gateCode: 'R03',
        name: 'Room Inventory & Categories',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.totalRoomsCount > 0 ? 'PASSED' : 'FAILED',
        remediation: 'Configure at least one sellable room category in inventory.',
      },
      R04: {
        gateCode: 'R04',
        name: 'Rate Plans & Tax Brackets',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.hasRatePlanAndTaxes ? 'PASSED' : 'FAILED',
        remediation: 'Assign base pricing and applicable GST/VAT rules.',
      },
      R05: {
        gateCode: 'R05',
        name: 'Staff Leadership & Access Roles',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.hasStaffLeadership ? 'PASSED' : 'FAILED',
        remediation: 'Assign at least one General Manager or Hotel Owner.',
      },
      R06: {
        gateCode: 'R06',
        name: 'Settlement Bank Account (Flow B)',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.hasBankSettlement ? 'PASSED' : 'FAILED',
        remediation: 'Submit verified hotel settlement bank account details.',
      },
      R07: {
        gateCode: 'R07',
        name: 'Payment Method (Gateway or Pay-at-Property)',
        isMandatoryForDirect: true,
        isMandatoryForOta: false,
        status: params.hasPaymentGatewayOrPayAtProperty ? 'PASSED' : 'FAILED',
        remediation: 'Connect an approved online gateway or enable front desk Pay-at-Property.',
      },
      R08: {
        gateCode: 'R08',
        name: 'PMS Operational Configuration',
        isMandatoryForDirect: true,
        isMandatoryForOta: true,
        status: params.isPmsConfigured ? 'PASSED' : 'FAILED',
        remediation: 'Complete PMS room status initial mapping.',
      },
      R09: {
        gateCode: 'R09',
        name: 'Guest Communications (Email / SMS)',
        isMandatoryForDirect: true,
        isMandatoryForOta: false,
        status: params.hasVerifiedCommunications ? 'PASSED' : 'FAILED',
        remediation: 'Verify transactional email sender address.',
      },
      R10: {
        gateCode: 'R10',
        name: 'First-Party OTA Distribution',
        isMandatoryForDirect: false,
        isMandatoryForOta: true,
        status: params.hasOtaChannelReady ? 'PASSED' : 'PENDING_EXTERNAL_PROVIDER',
        remediation: 'Complete OTA room/rate mapping and authorization cutover.',
      },
    };

    // Calculate score
    const passedCount = Object.values(gates).filter((g) => g.status === 'PASSED').length;
    const readinessScorePct = Math.round((passedCount / 10) * 100);

    const directBlockers = Object.values(gates).filter(
      (g) => g.isMandatoryForDirect && g.status !== 'PASSED'
    );

    let overallDecision: 'FULL_ACTIVATION' | 'GO_WITH_RESTRICTIONS' | 'NO_GO' = 'NO_GO';
    const allowedCapabilities: string[] = [];
    const restrictedCapabilities: string[] = [];

    if (directBlockers.length === 0) {
      allowedCapabilities.push('FRONT_DESK_OPERATIONS', 'ROOM_INVENTORY_MANAGEMENT', 'DIRECT_BOOKING_ENGINE', 'FOLIO_BILLING');

      if (gates.R10.status === 'PASSED') {
        overallDecision = 'FULL_ACTIVATION';
        allowedCapabilities.push('OTA_ARI_SYNCHRONIZATION', 'LIVE_CHANNEL_DISTRIBUTION');
      } else {
        overallDecision = 'GO_WITH_RESTRICTIONS';
        restrictedCapabilities.push('OTA_ARI_SYNCHRONIZATION', 'LIVE_CHANNEL_DISTRIBUTION');
      }
    } else {
      overallDecision = 'NO_GO';
      restrictedCapabilities.push('ALL_OPERATIONAL_CAPABILITIES');
    }

    const decision: ActivationAuditDecision = {
      propertyId: params.propertyId,
      overallDecision,
      readinessScorePct,
      allowedCapabilities,
      restrictedCapabilities,
      gates,
      auditedAt: new Date().toISOString(),
    };

    this.audits.set(params.propertyId, decision);
    return decision;
  }

  public getAudit(propertyId: string): ActivationAuditDecision | undefined {
    return this.audits.get(propertyId);
  }

  public reset(): void {
    this.audits.clear();
  }
}

export const readinessAndActivation = new ReadinessAndActivationService();
