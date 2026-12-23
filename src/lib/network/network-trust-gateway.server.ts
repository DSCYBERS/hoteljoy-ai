import { networkOrganizationGraph } from './network-organization-graph.server';

export type NetworkBusinessPurpose =
  | 'PORTFOLIO_REPORTING'
  | 'INTERNAL_OPERATIONS'
  | 'GUEST_REACCOMMODATION'
  | 'WORKFORCE_COORDINATION'
  | 'GROUP_PROCUREMENT_REVIEW'
  | 'ASSET_COORDINATION'
  | 'APPROVED_FINANCIAL_REPORTING'
  | 'SERVICE_CONTINUITY'
  | 'INCIDENT_COORDINATION';

export type NetworkDataClassification =
  | 'NON_SENSITIVE_METADATA'
  | 'PROPERTY_OPERATIONAL_AGGREGATE'
  | 'GROUP_FINANCIAL_AGGREGATE'
  | 'RESTRICTED_COMMERCIAL_INFORMATION'
  | 'GUEST_PERSONAL_DATA'
  | 'EMPLOYEE_PERSONAL_DATA'
  | 'FINANCIAL_TRANSACTION_DATA'
  | 'ACCESS_CREDENTIALS'
  | 'DEVICE_SECURITY_DATA';

export type NetworkTrustDecision =
  | 'PERMIT'
  | 'PERMIT_REDACTED'
  | 'PERMIT_AGGREGATE_ONLY'
  | 'CONSENT_REQUIRED'
  | 'APPROVAL_REQUIRED'
  | 'DENY'
  | 'LEGAL_REVIEW_REQUIRED'
  | 'INSUFFICIENT_EVIDENCE';

export interface NetworkAccessRequest {
  requestId: string;
  networkId: string;
  requestingOrganizationId: string;
  requestingPrincipalId: string;
  requestingPrincipalRole?: string;
  sourcePropertyIds: string[];
  destinationPropertyId?: string;
  legalEntityScope?: string[];
  businessPurpose: NetworkBusinessPurpose;
  dataClassification: NetworkDataClassification;
  requestedFields: string[];
  processingRegion?: string;
  policyVersion?: number;
  agreementVersion?: number;
  effectiveTime?: string;
  cohortSize?: number;
  hasGuestConsent?: boolean;
  hasEmployeeConsent?: boolean;
  hasManagerApproval?: boolean;
}

export interface NetworkAccessEvaluationResult {
  decision: NetworkTrustDecision;
  permittedFields: string[];
  redactedFields: string[];
  reason: string;
  evaluatedAt: string;
  policyVersion: number;
}

export interface SharingAgreement {
  id: string;
  networkId: string;
  purpose: NetworkBusinessPurpose;
  allowedDataClasses: NetworkDataClassification[];
  permittedPropertyIds: string[];
  requiresGuestConsent: boolean;
  requiresEmployeeConsent: boolean;
  allowedRegions: string[];
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';
  version: number;
}

export class NetworkTrustGatewayService {
  private sharingAgreements = new Map<string, SharingAgreement>(); // key: `${networkId}:${purpose}`
  private auditLog: Array<{ request: NetworkAccessRequest; result: NetworkAccessEvaluationResult }> = [];

  public registerSharingAgreement(agreement: Omit<SharingAgreement, 'id' | 'version'>): SharingAgreement {
    const id = `agr_${this.sharingAgreements.size + 1}`;
    const full: SharingAgreement = {
      ...agreement,
      id,
      version: 1,
    };
    this.sharingAgreements.set(`${agreement.networkId}:${agreement.purpose}`, full);
    return full;
  }

  public revokeSharingAgreement(networkId: string, purpose: NetworkBusinessPurpose): boolean {
    const key = `${networkId}:${purpose}`;
    const agr = this.sharingAgreements.get(key);
    if (!agr) return false;
    agr.status = 'REVOKED';
    agr.version += 1;
    this.sharingAgreements.set(key, agr);
    return true;
  }

  public evaluateRequest(req: NetworkAccessRequest): NetworkAccessEvaluationResult {
    const now = req.effectiveTime ? new Date(req.effectiveTime) : new Date();

    // 1. Hard Prohibited Classifications: ACCESS_CREDENTIALS, FINANCIAL_TRANSACTION_DATA, DEVICE_SECURITY_DATA
    if (
      req.dataClassification === 'ACCESS_CREDENTIALS' ||
      req.dataClassification === 'FINANCIAL_TRANSACTION_DATA' ||
      req.dataClassification === 'DEVICE_SECURITY_DATA'
    ) {
      const res: NetworkAccessEvaluationResult = {
        decision: 'DENY',
        permittedFields: [],
        redactedFields: req.requestedFields,
        reason: `Data classification ${req.dataClassification} is strictly prohibited from cross-property sharing.`,
        evaluatedAt: now.toISOString(),
        policyVersion: req.policyVersion || 1,
      };
      this.auditLog.push({ request: req, result: res });
      return res;
    }

    // 2. Validate Network Existence and Active Status
    const network = networkOrganizationGraph.getNetwork(req.networkId);
    if (!network || network.status !== 'ACTIVE') {
      const res: NetworkAccessEvaluationResult = {
        decision: 'DENY',
        permittedFields: [],
        redactedFields: req.requestedFields,
        reason: `Network ${req.networkId} does not exist or is not ACTIVE.`,
        evaluatedAt: now.toISOString(),
        policyVersion: req.policyVersion || 1,
      };
      this.auditLog.push({ request: req, result: res });
      return res;
    }

    // 3. Verify All Source Properties Participate in Network with ACTIVE status
    for (const propId of req.sourcePropertyIds) {
      const participation = networkOrganizationGraph.getParticipation(req.networkId, propId);
      if (!participation || participation.status !== 'ACTIVE') {
        const res: NetworkAccessEvaluationResult = {
          decision: 'DENY',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: `Source property ${propId} is not an ACTIVE participant in network ${req.networkId}.`,
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }

      // Check effective dates
      const effFrom = new Date(participation.effectiveFrom);
      const effUntil = participation.effectiveUntil ? new Date(participation.effectiveUntil) : null;
      if (now < effFrom || (effUntil && now > effUntil)) {
        const res: NetworkAccessEvaluationResult = {
          decision: 'DENY',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: `Participation for property ${propId} is expired or not yet effective.`,
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }
    }

    // 4. Verify Destination Property if specified
    if (req.destinationPropertyId) {
      const destPart = networkOrganizationGraph.getParticipation(req.networkId, req.destinationPropertyId);
      if (!destPart || destPart.status !== 'ACTIVE') {
        const res: NetworkAccessEvaluationResult = {
          decision: 'DENY',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: `Destination property ${req.destinationPropertyId} is not an ACTIVE participant.`,
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }
    }

    // 5. Check Sharing Agreement
    const agreementKey = `${req.networkId}:${req.businessPurpose}`;
    const agreement = this.sharingAgreements.get(agreementKey);
    if (!agreement || agreement.status !== 'ACTIVE') {
      const res: NetworkAccessEvaluationResult = {
        decision: 'DENY',
        permittedFields: [],
        redactedFields: req.requestedFields,
        reason: `No ACTIVE data sharing agreement for purpose ${req.businessPurpose} in network ${req.networkId}.`,
        evaluatedAt: now.toISOString(),
        policyVersion: req.policyVersion || 1,
      };
      this.auditLog.push({ request: req, result: res });
      return res;
    }

    // Check classification allowed in agreement
    if (!agreement.allowedDataClasses.includes(req.dataClassification)) {
      const res: NetworkAccessEvaluationResult = {
        decision: 'DENY',
        permittedFields: [],
        redactedFields: req.requestedFields,
        reason: `Data classification ${req.dataClassification} not authorized under agreement for ${req.businessPurpose}.`,
        evaluatedAt: now.toISOString(),
        policyVersion: req.policyVersion || 1,
      };
      this.auditLog.push({ request: req, result: res });
      return res;
    }

    // 6. Regional Data Sovereignty
    if (req.processingRegion && agreement.allowedRegions.length > 0) {
      if (!agreement.allowedRegions.includes(req.processingRegion)) {
        const res: NetworkAccessEvaluationResult = {
          decision: 'DENY',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: `Processing region ${req.processingRegion} is not authorized for data processing under regional policy.`,
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }
    }

    // 7. Small-Cohort Inference Defense (k-anonymity)
    if (req.cohortSize !== undefined && req.cohortSize > 0 && req.cohortSize < 5) {
      const res: NetworkAccessEvaluationResult = {
        decision: 'DENY',
        permittedFields: [],
        redactedFields: req.requestedFields,
        reason: `Small-cohort inference protection triggered: cohort size ${req.cohortSize} is below minimum k-anonymity threshold (5).`,
        evaluatedAt: now.toISOString(),
        policyVersion: req.policyVersion || 1,
      };
      this.auditLog.push({ request: req, result: res });
      return res;
    }

    // 8. Personal Data Consent & Approval Requirements
    if (req.dataClassification === 'GUEST_PERSONAL_DATA') {
      if (agreement.requiresGuestConsent && !req.hasGuestConsent) {
        const res: NetworkAccessEvaluationResult = {
          decision: 'CONSENT_REQUIRED',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: 'Explicit verified guest consent is required before accessing guest personal data.',
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }
    }

    if (req.dataClassification === 'EMPLOYEE_PERSONAL_DATA') {
      if (agreement.requiresEmployeeConsent && !req.hasEmployeeConsent) {
        const res: NetworkAccessEvaluationResult = {
          decision: 'CONSENT_REQUIRED',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: 'Explicit employee consent is required before sharing employee personal data.',
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }

      if (!req.hasManagerApproval) {
        const res: NetworkAccessEvaluationResult = {
          decision: 'APPROVAL_REQUIRED',
          permittedFields: [],
          redactedFields: req.requestedFields,
          reason: 'Department manager approval is required before sharing employee records.',
          evaluatedAt: now.toISOString(),
          policyVersion: req.policyVersion || 1,
        };
        this.auditLog.push({ request: req, result: res });
        return res;
      }
    }

    // 9. Purpose-Bound Field Redaction / Aggregate Only
    if (req.businessPurpose === 'PORTFOLIO_REPORTING') {
      const allowedMetrics = ['occupancy', 'revpar', 'adr', 'goppar', 'totalRevenue', 'availableRooms'];
      const permitted = req.requestedFields.filter((f) => allowedMetrics.includes(f));
      const redacted = req.requestedFields.filter((f) => !allowedMetrics.includes(f));

      const res: NetworkAccessEvaluationResult = {
        decision: redacted.length > 0 ? 'PERMIT_REDACTED' : 'PERMIT_AGGREGATE_ONLY',
        permittedFields: permitted,
        redactedFields: redacted,
        reason: 'Authorized for aggregated portfolio reporting; granular or non-metric fields suppressed.',
        evaluatedAt: now.toISOString(),
        policyVersion: req.policyVersion || 1,
      };
      this.auditLog.push({ request: req, result: res });
      return res;
    }

    // Standard PERMIT for approved operations
    const res: NetworkAccessEvaluationResult = {
      decision: 'PERMIT',
      permittedFields: req.requestedFields,
      redactedFields: [],
      reason: 'Request fully satisfies network participation, purpose scope, and data sharing agreement.',
      evaluatedAt: now.toISOString(),
      policyVersion: req.policyVersion || 1,
    };
    this.auditLog.push({ request: req, result: res });
    return res;
  }

  public getAuditLog() {
    return this.auditLog;
  }

  public clearAll() {
    this.sharingAgreements.clear();
    this.auditLog = [];
  }
}

export const networkTrustGateway = new NetworkTrustGatewayService();
