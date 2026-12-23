/**
 * Phase 12 V2: Express Checkout 2.0 & Financial Reconciliation Engine
 * Precheck Validation, Immediate Lock Revocation, Uncertain Payment Recovery & Digital Tax Receipts
 */

export interface CheckoutPrecheckResult {
  canCheckout: boolean;
  blockers: string[];
  outstandingBalanceCents: number;
  currency: string;
  hasActiveOrders: boolean;
  hasDamageFlag: boolean;
}

export interface DigitalTaxReceipt {
  receiptNumber: string;
  taxInvoiceId: string;
  reservationId: string;
  guestName: string;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  subtotalCents: number;
  vatTaxCents: number;
  totalSettledCents: number;
  currency: string;
  paymentMethod: string;
  settledAt: string;
}

export interface ExpressCheckoutResult {
  success: boolean;
  status: 'CHECKED_OUT' | 'PAYMENT_PENDING_VERIFICATION' | 'BLOCKED';
  message: string;
  receipt?: DigitalTaxReceipt;
  digitalKeysRevoked: boolean;
}

export class ExpressCheckoutV2Service {
  private activeOrders: Map<string, Array<{ id: string; status: 'PREPARING' | 'DELIVERED' | 'CANCELLED' }>> =
    new Map();
  private folioBalances: Map<string, number> = new Map(); // reservationId -> cents
  private checkoutsCompleted: Map<string, ExpressCheckoutResult> = new Map();
  private receipts: Map<string, DigitalTaxReceipt> = new Map();
  private keyRevocationCallbacks: Array<(reservationId: string) => void> = [];

  public reset(): void {
    this.activeOrders.clear();
    this.folioBalances.clear();
    this.checkoutsCompleted.clear();
    this.receipts.clear();
    this.keyRevocationCallbacks = [];
  }

  public registerKeyRevocationListener(cb: (reservationId: string) => void): void {
    this.keyRevocationCallbacks.push(cb);
  }

  public setFolioBalance(reservationId: string, balanceCents: number): void {
    this.folioBalances.set(reservationId, balanceCents);
  }

  public registerActiveOrder(
    reservationId: string,
    order: { id: string; status: 'PREPARING' | 'DELIVERED' | 'CANCELLED' }
  ): void {
    const list = this.activeOrders.get(reservationId) || [];
    list.push(order);
    this.activeOrders.set(reservationId, list);
  }

  /**
   * Precheck validation before checkout execution.
   */
  public performPrecheck(params: {
    reservationId: string;
    hasDamageFlag?: boolean;
  }): CheckoutPrecheckResult {
    const blockers: string[] = [];
    const orders = this.activeOrders.get(params.reservationId) || [];
    const hasActiveOrders = orders.some((o) => o.status === 'PREPARING');

    if (hasActiveOrders) {
      blockers.push('Pending room service or kitchen order in preparation. Please wait for delivery.');
    }

    if (params.hasDamageFlag) {
      blockers.push('Room requires physical inspection by front desk supervisor before checkout.');
    }

    const outstandingBalanceCents = this.folioBalances.get(params.reservationId) ?? 0;

    return {
      canCheckout: blockers.length === 0,
      blockers,
      outstandingBalanceCents,
      currency: 'USD',
      hasActiveOrders,
      hasDamageFlag: !!params.hasDamageFlag,
    };
  }

  /**
   * Settles folio and executes canonical express checkout.
   */
  public executeExpressCheckout(params: {
    tenantId: string;
    propertyId: string;
    reservationId: string;
    guestName: string;
    roomNumber: string;
    simulateGatewayTimeout?: boolean;
  }): ExpressCheckoutResult {
    const precheck = this.performPrecheck({ reservationId: params.reservationId });
    if (!precheck.canCheckout) {
      return {
        success: false,
        status: 'BLOCKED',
        message: `Express checkout blocked: ${precheck.blockers.join(', ')}`,
        digitalKeysRevoked: false,
      };
    }

    // Uncertain payment recovery simulation
    if (params.simulateGatewayTimeout && precheck.outstandingBalanceCents > 0) {
      const pendingResult: ExpressCheckoutResult = {
        success: false,
        status: 'PAYMENT_PENDING_VERIFICATION',
        message:
          'Payment gateway inquiry in progress. Transaction pending carrier settlement. Do not retry to avoid duplicate charges.',
        digitalKeysRevoked: false,
      };
      this.checkoutsCompleted.set(params.reservationId, pendingResult);
      return pendingResult;
    }

    // Settle folio balance to zero
    const settledAmount = precheck.outstandingBalanceCents;
    this.folioBalances.set(params.reservationId, 0);

    // Revoke all digital keys immediately
    this.keyRevocationCallbacks.forEach((cb) => cb(params.reservationId));

    // Generate compliant digital tax receipt
    const receiptNumber = `RCPT_${Date.now()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const vatTaxCents = Math.round(settledAmount * 0.1);
    const subtotalCents = settledAmount - vatTaxCents;

    const receipt: DigitalTaxReceipt = {
      receiptNumber,
      taxInvoiceId: `INV_VAT_${params.reservationId}`,
      reservationId: params.reservationId,
      guestName: params.guestName,
      roomNumber: params.roomNumber,
      checkInDate: new Date(Date.now() - 2 * 86400000).toISOString().split('T')[0],
      checkOutDate: new Date().toISOString().split('T')[0],
      subtotalCents: subtotalCents > 0 ? subtotalCents : 0,
      vatTaxCents: vatTaxCents > 0 ? vatTaxCents : 0,
      totalSettledCents: settledAmount,
      currency: 'USD',
      paymentMethod: 'Pre-authorized Visa ending in 4242',
      settledAt: new Date().toISOString(),
    };

    this.receipts.set(params.reservationId, receipt);

    const result: ExpressCheckoutResult = {
      success: true,
      status: 'CHECKED_OUT',
      message: 'Express checkout completed successfully. Digital keys deactivated and receipt issued.',
      receipt,
      digitalKeysRevoked: true,
    };

    this.checkoutsCompleted.set(params.reservationId, result);
    return result;
  }

  public getReceipt(reservationId: string): DigitalTaxReceipt | undefined {
    return this.receipts.get(reservationId);
  }

  public getCheckoutStatus(reservationId: string): ExpressCheckoutResult | undefined {
    return this.checkoutsCompleted.get(reservationId);
  }
}

export const expressCheckoutV2 = new ExpressCheckoutV2Service();
