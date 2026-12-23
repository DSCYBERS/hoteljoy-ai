/**
 * POS Cashier Session & Tender Reconciliation Service (Phase 4 Enterprise)
 * Manages cashier shifts, opening floats, blind drops, and drawer reconciliation.
 */

export interface CashierSession {
  id: string;
  propertyId: string;
  outletId: string;
  cashierStaffId: string;
  cashierStaffName: string;
  status: 'OPEN' | 'CLOSED';
  openingFloatCents: number;
  cashCollectedCents: number;
  cardCollectedCents: number;
  upiCollectedCents: number;
  roomChargedCents: number;
  paidOutCents: number;
  expectedCashInDrawerCents: number;
  actualCashBlindDropCents?: number;
  varianceCents?: number;
  managerSignOffStaffId?: string;
  openedAt: string;
  closedAt?: string;
}

export class PosCashierService {
  private static sessions: Map<string, CashierSession> = new Map();

  /**
   * Opens a new cashier shift session with an opening cash float.
   */
  static openSession(params: {
    propertyId: string;
    outletId: string;
    cashierStaffId: string;
    cashierStaffName: string;
    openingFloatCents: number;
  }): CashierSession {
    const id = `csh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const session: CashierSession = {
      id,
      propertyId: params.propertyId,
      outletId: params.outletId,
      cashierStaffId: params.cashierStaffId,
      cashierStaffName: params.cashierStaffName,
      status: 'OPEN',
      openingFloatCents: params.openingFloatCents,
      cashCollectedCents: 0,
      cardCollectedCents: 0,
      upiCollectedCents: 0,
      roomChargedCents: 0,
      paidOutCents: 0,
      expectedCashInDrawerCents: params.openingFloatCents,
      openedAt: new Date().toISOString(),
    };

    this.sessions.set(id, session);
    return session;
  }

  /**
   * Records a payment transaction into the active cashier session.
   */
  static recordTender(
    sessionId: string,
    tenderType: 'CASH' | 'CARD' | 'UPI' | 'ROOM_CHARGE',
    amountCents: number
  ): CashierSession {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Cashier session not found.');
    if (session.status !== 'OPEN') throw new Error('Cannot record tender to a closed cashier session.');

    if (tenderType === 'CASH') {
      session.cashCollectedCents += amountCents;
      session.expectedCashInDrawerCents += amountCents;
    } else if (tenderType === 'CARD') {
      session.cardCollectedCents += amountCents;
    } else if (tenderType === 'UPI') {
      session.upiCollectedCents += amountCents;
    } else if (tenderType === 'ROOM_CHARGE') {
      session.roomChargedCents += amountCents;
    }

    this.sessions.set(sessionId, session);
    return session;
  }

  /**
   * Closes cashier shift, records blind cash drop, and checks for drawer discrepancy.
   */
  static closeSession(params: {
    sessionId: string;
    actualCashBlindDropCents: number;
    managerStaffId?: string;
  }): CashierSession {
    const session = this.sessions.get(params.sessionId);
    if (!session) throw new Error('Cashier session not found.');
    if (session.status !== 'OPEN') throw new Error('Session is already closed.');

    const variance = params.actualCashBlindDropCents - session.expectedCashInDrawerCents;
    const isDiscrepant = Math.abs(variance) > 5000; // > ₹50.00 discrepancy threshold

    if (isDiscrepant && !params.managerStaffId) {
      throw new Error(`Cash drawer variance of ₹${(variance / 100).toFixed(2)} exceeds threshold and requires Manager sign-off.`);
    }

    session.status = 'CLOSED';
    session.actualCashBlindDropCents = params.actualCashBlindDropCents;
    session.varianceCents = variance;
    session.managerSignOffStaffId = params.managerStaffId;
    session.closedAt = new Date().toISOString();

    this.sessions.set(params.sessionId, session);
    return session;
  }

  /**
   * Retrieves open sessions for a property.
   */
  static getOpenSessions(propertyId: string): CashierSession[] {
    return Array.from(this.sessions.values()).filter(
      (s) => s.propertyId === propertyId && s.status === 'OPEN'
    );
  }

  static listSessions(propertyId: string): CashierSession[] {
    return Array.from(this.sessions.values()).filter((s) => s.propertyId === propertyId);
  }

  /**
   * Resets in-memory stores for unit testing.
   */
  static reset(): void {
    this.sessions.clear();
  }
}
