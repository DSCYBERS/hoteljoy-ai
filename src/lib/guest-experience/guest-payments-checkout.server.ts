/**
 * Phase 12: Secure Guest Payments, Folio Presentation & Express Checkout
 * Canonical Folio Balance, Tokenized Provider Payment & Idempotent PMS Checkout
 */

import { digitalKeyAdapterService } from './digital-key-adapter.server';

export interface GuestFolioCharge {
  id: string;
  description: string;
  amountCents: number;
  category: 'ROOM_RATE' | 'TAX' | 'POS_FNB' | 'SERVICE' | 'DEPOSIT_CREDIT';
  postedAt: string;
}

export interface GuestPaymentIntent {
  intentId: string;
  reservationId: string;
  amountCents: number;
  currency: string;
  paymentMethodToken: string; // Tokenized reference
  status: 'REQUIRES_CONFIRMATION' | 'SUCCEEDED' | 'FAILED' | 'TIMED_OUT';
  verifiedCallbackRef?: string;
  createdAt: string;
}

export interface ExpressCheckoutResult {
  reservationId: string;
  status: 'CHECKED_OUT' | 'AWAITING_PAYMENT' | 'BLOCKED_PENDING_ORDERS';
  folioBalanceCents: number;
  keyRevoked: boolean;
  finalInvoiceReceiptId?: string;
  checkedOutAt?: string;
  message: string;
}

export class GuestPaymentsCheckoutService {
  private folios: Map<string, GuestFolioCharge[]> = new Map(); // reservationId -> charges
  private paymentIntents: Map<string, GuestPaymentIntent> = new Map(); // intentId -> intent
  private checkedOutReservations: Set<string> = new Set();

  public reset(): void {
    this.folios.clear();
    this.paymentIntents.clear();
    this.checkedOutReservations.clear();
  }

  public postFolioCharge(reservationId: string, charge: GuestFolioCharge): void {
    const list = this.folios.get(reservationId) || [];
    list.push(charge);
    this.folios.set(reservationId, list);
  }

  /**
   * Retrieves itemized folio charges and calculates net outstanding balance in minor units.
   */
  public getFolioSummary(reservationId: string): {
    charges: GuestFolioCharge[];
    totalDebitCents: number;
    totalCreditCents: number;
    balanceCents: number;
  } {
    const charges = this.folios.get(reservationId) || [];
    let debits = 0;
    let credits = 0;

    for (const c of charges) {
      if (c.category === 'DEPOSIT_CREDIT' || c.amountCents < 0) {
        credits += Math.abs(c.amountCents);
      } else {
        debits += c.amountCents;
      }
    }

    const balanceCents = debits - credits;
    return {
      charges,
      totalDebitCents: debits,
      totalCreditCents: credits,
      balanceCents
    };
  }

  /**
   * Creates a tokenized payment intent for settling folio charges.
   */
  public createPaymentIntent(params: {
    intentId: string;
    reservationId: string;
    amountCents: number;
    currency?: string;
    paymentMethodToken: string;
  }): GuestPaymentIntent {
    const existing = this.paymentIntents.get(params.intentId);
    if (existing) return existing;

    const intent: GuestPaymentIntent = {
      intentId: params.intentId,
      reservationId: params.reservationId,
      amountCents: params.amountCents,
      currency: params.currency || 'USD',
      paymentMethodToken: params.paymentMethodToken,
      status: 'REQUIRES_CONFIRMATION',
      createdAt: new Date().toISOString()
    };

    this.paymentIntents.set(params.intentId, intent);
    return intent;
  }

  /**
   * Verifies payment outcome upon cryptographic webhook or API callback.
   * Rejects unverified browser redirects.
   */
  public verifyPaymentCallback(params: {
    intentId: string;
    callbackSignatureValid: boolean;
    providerTransactionId: string;
    simulateTimeout?: boolean;
  }): GuestPaymentIntent {
    const intent = this.paymentIntents.get(params.intentId);
    if (!intent) throw new Error(`Payment intent not found: ${params.intentId}`);

    if (params.simulateTimeout) {
      intent.status = 'TIMED_OUT';
      return intent;
    }

    if (!params.callbackSignatureValid) {
      throw new Error('SECURITY_ALERT_PAYMENT_FORGERY: Invalid provider callback signature. Fake payment confirmation rejected.');
    }

    // Success confirmed by provider
    intent.status = 'SUCCEEDED';
    intent.verifiedCallbackRef = params.providerTransactionId;

    // Post credit to folio
    this.postFolioCharge(intent.reservationId, {
      id: `pay_${intent.intentId}`,
      description: `Guest Online Payment (${intent.currency} ${(intent.amountCents / 100).toFixed(2)})`,
      amountCents: -intent.amountCents, // Credit reduces balance
      category: 'DEPOSIT_CREDIT',
      postedAt: new Date().toISOString()
    });

    return intent;
  }

  /**
   * Executes Express Checkout with full operational validation.
   */
  public executeExpressCheckout(params: {
    reservationId: string;
    guestId: string;
    pendingKitchenOrdersCount?: number;
  }): ExpressCheckoutResult {
    // 1. Idempotency: check if already checked out
    if (this.checkedOutReservations.has(params.reservationId)) {
      return {
        reservationId: params.reservationId,
        status: 'CHECKED_OUT',
        folioBalanceCents: 0,
        keyRevoked: true,
        finalInvoiceReceiptId: `inv_receipt_${params.reservationId}`,
        message: 'Stay is already checked out. Idempotent return.'
      };
    }

    // 2. Pending kitchen orders check
    if ((params.pendingKitchenOrdersCount ?? 0) > 0) {
      return {
        reservationId: params.reservationId,
        status: 'BLOCKED_PENDING_ORDERS',
        folioBalanceCents: this.getFolioSummary(params.reservationId).balanceCents,
        keyRevoked: false,
        message: 'Cannot checkout while room service orders are currently being prepared in the kitchen.'
      };
    }

    // 3. Folio balance check
    const folio = this.getFolioSummary(params.reservationId);
    if (folio.balanceCents > 0) {
      return {
        reservationId: params.reservationId,
        status: 'AWAITING_PAYMENT',
        folioBalanceCents: folio.balanceCents,
        keyRevoked: false,
        message: `Outstanding folio balance of $${(folio.balanceCents / 100).toFixed(2)} must be settled before checkout.`
      };
    }

    // 4. Canonical PMS checkout execution
    this.checkedOutReservations.add(params.reservationId);

    // 5. Automatic digital key revocation
    digitalKeyAdapterService.revokeKeysForStay(params.reservationId, 'EXPRESS_CHECKOUT');

    const finalInvoiceReceiptId = `inv_receipt_${params.reservationId}`;

    return {
      reservationId: params.reservationId,
      status: 'CHECKED_OUT',
      folioBalanceCents: 0,
      keyRevoked: true,
      finalInvoiceReceiptId,
      checkedOutAt: new Date().toISOString(),
      message: 'Express checkout completed successfully. Digital keys revoked and final folio receipt dispatched.'
    };
  }

  public isCheckedOut(reservationId: string): boolean {
    return this.checkedOutReservations.has(reservationId);
  }
}

export const guestPaymentsCheckoutService = new GuestPaymentsCheckoutService();
