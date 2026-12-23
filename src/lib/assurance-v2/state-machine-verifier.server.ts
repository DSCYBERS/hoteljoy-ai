/**
 * Phase 15 V2: State Machine Transition Verifier
 * Verifies valid state progression and permanently rejects forbidden
 * transitions across reservations, folios, payments, digital keys, and deployments.
 */

export interface TransitionAttemptResult {
  fsmName: string;
  entityId: string;
  fromState: string;
  toState: string;
  isAllowed: boolean;
  rejectionReason?: string;
  timestamp: string;
}

export class StateMachineVerifierService {
  private auditLog: TransitionAttemptResult[] = [];

  // 1. Reservation FSM
  private reservationTransitions: Record<string, string[]> = {
    INQUIRY: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
    CHECKED_IN: ['CHECKED_OUT'],
    CHECKED_OUT: [], // Terminal
    CANCELLED: [],   // Terminal
    NO_SHOW: [],     // Terminal
  };

  // 2. Folio FSM
  private folioTransitions: Record<string, string[]> = {
    OPEN: ['SETTLING'],
    SETTLING: ['CLOSED', 'OPEN'],
    CLOSED: [], // Permanently locked against room postings
  };

  // 3. Payment Finality FSM
  private paymentTransitions: Record<string, string[]> = {
    INITIATED: ['AUTHORIZED', 'FAILED'],
    AUTHORIZED: ['CAPTURED', 'FAILED'],
    CAPTURED: ['SETTLED', 'REFUND_PENDING'],
    SETTLED: ['REFUND_PENDING'],
    REFUND_PENDING: ['REFUNDED', 'FAILED'],
    REFUNDED: [],
    FAILED: [],
    UNKNOWN: ['AUTHORIZED', 'CAPTURED', 'FAILED'], // Requires active gateway probe
  };

  // 4. Digital Key FSM
  private digitalKeyTransitions: Record<string, string[]> = {
    STAGED: ['PROVISIONED', 'REVOKED'],
    PROVISIONED: ['ACTIVATED', 'REVOKED'],
    ACTIVATED: ['REVOKED', 'EXPIRED'],
    REVOKED: [],
    EXPIRED: [],
  };

  // 5. OTA Inbox FSM
  private otaInboxTransitions: Record<string, string[]> = {
    PENDING_VALIDATION: ['QUEUED', 'REJECTED_BAD_PAYLOAD'],
    QUEUED: ['PROCESSING'],
    PROCESSING: ['CONFIRMED', 'HELD_MAPPING_ERROR', 'OVERBOOKING_REJECTED'],
    CONFIRMED: [],
    HELD_MAPPING_ERROR: ['PROCESSING', 'REJECTED_BAD_PAYLOAD'],
    OVERBOOKING_REJECTED: [],
    REJECTED_BAD_PAYLOAD: [],
  };

  public verifyTransition(
    fsmName: 'RESERVATION' | 'FOLIO' | 'PAYMENT' | 'DIGITAL_KEY' | 'OTA_INBOX',
    entityId: string,
    fromState: string,
    toState: string
  ): TransitionAttemptResult {
    let allowedNextStates: string[] = [];

    switch (fsmName) {
      case 'RESERVATION':
        allowedNextStates = this.reservationTransitions[fromState] || [];
        break;
      case 'FOLIO':
        allowedNextStates = this.folioTransitions[fromState] || [];
        break;
      case 'PAYMENT':
        allowedNextStates = this.paymentTransitions[fromState] || [];
        break;
      case 'DIGITAL_KEY':
        allowedNextStates = this.digitalKeyTransitions[fromState] || [];
        break;
      case 'OTA_INBOX':
        allowedNextStates = this.otaInboxTransitions[fromState] || [];
        break;
    }

    const isAllowed = allowedNextStates.includes(toState);
    const result: TransitionAttemptResult = {
      fsmName,
      entityId,
      fromState,
      toState,
      isAllowed,
      rejectionReason: !isAllowed
        ? `FORBIDDEN_TRANSITION: Entity ${entityId} in FSM ${fsmName} cannot transition from ${fromState} to ${toState}`
        : undefined,
      timestamp: new Date().toISOString(),
    };

    this.auditLog.push(result);
    return result;
  }

  public getAuditHistory(entityId?: string): TransitionAttemptResult[] {
    if (entityId) {
      return this.auditLog.filter((l) => l.entityId === entityId);
    }
    return [...this.auditLog];
  }

  public reset(): void {
    this.auditLog = [];
  }
}

export const stateMachineVerifier = new StateMachineVerifierService();
