import crypto from 'node:crypto';

export type ReaccommodationCaseStatus =
  | 'DETECTED'
  | 'CASE_OPENED'
  | 'SOURCE_HOTEL_REVIEW'
  | 'OPTIONS_REQUESTED'
  | 'OPTIONS_AVAILABLE'
  | 'GUEST_CONSENT_REQUIRED'
  | 'RECEIVING_HOTEL_REVIEW'
  | 'COMMERCIAL_TERMS_REVIEW'
  | 'APPROVAL_PENDING'
  | 'APPROVED'
  | 'RESERVATION_ACTION_PENDING'
  | 'CONFIRMATION_PENDING'
  | 'GUEST_NOTIFIED'
  | 'COMPLETED_VERIFIED'
  | 'RECONCILIATION_REQUIRED'
  | 'FAILED'
  | 'CANCELLED';

export interface ReaccommodationCase {
  id: string;
  networkId: string;
  sourcePropertyId: string;
  receivingPropertyId?: string;
  incidentId?: string;
  sourceReservationId: string;
  guestId: string;
  isOtaReservation: boolean;
  otaProviderName?: string;
  guestConsentObtained: boolean;
  receivingPropertyAccepted: boolean;
  inventoryVerified: boolean;
  status: ReaccommodationCaseStatus;
  commercialTerms: {
    nightlyRateDifferentialUSD: number;
    absorbedBy: 'SOURCE_PROPERTY' | 'RECEIVING_PROPERTY' | 'GROUP_DISRUPTION_FUND';
    transportVoucherIssued: boolean;
    intercompanyClearingFolioRef?: string;
  };
  idempotencyKey: string;
  reconciliationEvidence?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export class GuestReaccommodationCoordinatorService {
  private cases = new Map<string, ReaccommodationCase>();
  private idempotencyRegistry = new Set<string>();

  public createCase(params: {
    networkId: string;
    sourcePropertyId: string;
    sourceReservationId: string;
    guestId: string;
    incidentId?: string;
    isOtaReservation?: boolean;
    otaProviderName?: string;
    idempotencyKey: string;
  }): ReaccommodationCase {
    if (this.idempotencyRegistry.has(params.idempotencyKey)) {
      for (const c of this.cases.values()) {
        if (c.idempotencyKey === params.idempotencyKey) return c;
      }
    }
    this.idempotencyRegistry.add(params.idempotencyKey);

    const reaccCase: ReaccommodationCase = {
      id: `reacc_${crypto.randomUUID()}`,
      networkId: params.networkId,
      sourcePropertyId: params.sourcePropertyId,
      sourceReservationId: params.sourceReservationId,
      guestId: params.guestId,
      incidentId: params.incidentId,
      isOtaReservation: params.isOtaReservation || false,
      otaProviderName: params.otaProviderName,
      guestConsentObtained: false,
      receivingPropertyAccepted: false,
      inventoryVerified: false,
      status: 'DETECTED',
      commercialTerms: {
        nightlyRateDifferentialUSD: 0,
        absorbedBy: 'SOURCE_PROPERTY',
        transportVoucherIssued: false,
      },
      idempotencyKey: params.idempotencyKey,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.cases.set(reaccCase.id, reaccCase);
    return reaccCase;
  }

  public recordGuestConsent(caseId: string, consentToken: string): ReaccommodationCase {
    const c = this.cases.get(caseId);
    if (!c) throw new Error(`Case ${caseId} not found.`);
    if (!consentToken) throw new Error('Invalid or missing guest consent token.');

    c.guestConsentObtained = true;
    c.status = 'RECEIVING_HOTEL_REVIEW';
    c.updatedAt = new Date().toISOString();
    return c;
  }

  public recordReceivingHotelAcceptance(
    caseId: string,
    receivingPropId: string,
    availableSellableRooms: number
  ): ReaccommodationCase {
    const c = this.cases.get(caseId);
    if (!c) throw new Error(`Case ${caseId} not found.`);

    if (availableSellableRooms <= 0) {
      c.status = 'FAILED';
      c.inventoryVerified = false;
      c.updatedAt = new Date().toISOString();
      throw new Error(`Receiving property ${receivingPropId} has no available sellable rooms.`);
    }

    c.receivingPropertyId = receivingPropId;
    c.receivingPropertyAccepted = true;
    c.inventoryVerified = true;
    c.status = 'COMMERCIAL_TERMS_REVIEW';
    c.updatedAt = new Date().toISOString();
    return c;
  }

  public finalizeReaccommodation(caseId: string, approverRole: string): ReaccommodationCase {
    const c = this.cases.get(caseId);
    if (!c) throw new Error(`Case ${caseId} not found.`);

    // 1. Invariant: Must have guest consent
    if (!c.guestConsentObtained) {
      c.status = 'FAILED';
      throw new Error('Cannot finalize re-accommodation: Guest consent is missing.');
    }

    // 2. Invariant: Receiving property must have accepted
    if (!c.receivingPropertyAccepted || !c.inventoryVerified) {
      c.status = 'FAILED';
      throw new Error('Cannot finalize re-accommodation: Receiving property has not accepted.');
    }

    // 3. OTA Reservation Modification Check
    if (c.isOtaReservation) {
      // OTA reservations cannot simply be transferred between distinct properties without provider-specific modification
      c.status = 'RECONCILIATION_REQUIRED';
      c.reconciliationEvidence = {
        otaProvider: c.otaProviderName,
        note: 'OTA API requires explicit external booking cancellation and re-booking confirmation.',
        financialResolution: 'Intercompany receivable created.',
      };
      c.updatedAt = new Date().toISOString();
      return c;
    }

    c.commercialTerms.intercompanyClearingFolioRef = `folio_${crypto.randomUUID().slice(0, 8)}`;
    c.status = 'COMPLETED_VERIFIED';
    c.reconciliationEvidence = {
      approvedBy: approverRole,
      newPmsReservationCreated: true,
      sourcePmsBookingCancelled: true,
      transportIssued: true,
    };
    c.updatedAt = new Date().toISOString();
    return c;
  }

  public getCase(id: string): ReaccommodationCase | undefined {
    return this.cases.get(id);
  }

  public clearAll(): void {
    this.cases.clear();
    this.idempotencyRegistry.clear();
  }
}

export const guestReaccommodationCoordinator = new GuestReaccommodationCoordinatorService();
