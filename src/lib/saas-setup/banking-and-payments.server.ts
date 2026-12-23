/**
 * Banking & Two-Economy Payment Engine
 * 
 * Enforces strict financial separation:
 * Flow A: Hotel -> SaaS Subscription
 * Flow B: Guest -> Hotel Settlement Bank Account
 * 
 * Invariants:
 * 1. Zero guest revenue touches the SaaS platform company's bank account.
 * 2. Zero raw banking passwords, UPI PINs, OTPs, or full CVVs stored.
 * 3. Flow B guest settlements occur strictly through the hotel's own merchant account.
 */

export type FlowBPaymentProvider = 'RAZORPAY' | 'CASHFREE' | 'STRIPE' | 'PAY_AT_PROPERTY';

export interface HotelBankingProfile {
  profileId: string;
  propertyId: string;
  legalEntityName: string;
  bankName: string;
  accountHolderName: string;
  maskedAccountNumber: string;
  routingCode: string; // IFSC in India, Routing/Sort code in others
  currency: string;
  isPennyDropVerified: boolean;
  verifiedAt?: string;
}

export interface PaymentGatewayBinding {
  bindingId: string;
  propertyId: string;
  provider: FlowBPaymentProvider;
  merchantId: string;
  mode: 'SANDBOX' | 'PRODUCTION';
  status: 'PENDING_KYC' | 'CONFIGURED' | 'TEST_VERIFIED' | 'ACTIVE';
  isFlowBGuestSettlement: boolean;
  webhookSecretRef: string;
  settlementAccountProfileId: string;
  updatedAt: string;
}

export interface PaymentEventRecord {
  eventId: string;
  flowType: 'FLOW_A_SAAS_SUBSCRIPTION' | 'FLOW_B_HOTEL_GUEST';
  propertyId?: string;
  reservationId?: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'CAPTURED' | 'SETTLED' | 'REFUNDED' | 'FAILED';
  merchantAccountRef: string;
  destinationBankRef: string;
  createdAt: string;
}

export class BankingAndPaymentsService {
  private bankingProfiles = new Map<string, HotelBankingProfile>(); // profileId -> profile
  private gatewayBindings = new Map<string, PaymentGatewayBinding>(); // bindingId -> binding
  private propertyBindingIndex = new Map<string, string>(); // propertyId -> bindingId
  private paymentLedger: PaymentEventRecord[] = [];

  /**
   * Register a hotel's settlement bank account (Flow B)
   * Invariant: Never accept or store raw passwords, UPI PINs, or unmasked account numbers
   */
  public registerSettlementBankAccount(params: {
    propertyId: string;
    legalEntityName: string;
    bankName: string;
    accountHolderName: string;
    accountNumber: string; // Will be masked
    routingCode: string;
    currency?: string;
    sensitivePinOrPasswordProvided?: boolean;
  }): HotelBankingProfile {
    // Prohibit sensitive bank credentials
    if (params.sensitivePinOrPasswordProvided) {
      throw new Error(
        'SECURITY VIOLATION: Providing internet banking passwords, UPI PINs, or bank OTPs is strictly prohibited.'
      );
    }

    const cleanNum = params.accountNumber.replace(/\s+/g, '');
    const last4 = cleanNum.slice(-4);
    const masked = `XXXX-XXXX-${last4}`;

    const profileId = `bank_prof_${params.propertyId}_${Date.now()}`;
    const profile: HotelBankingProfile = {
      profileId,
      propertyId: params.propertyId,
      legalEntityName: params.legalEntityName,
      bankName: params.bankName,
      accountHolderName: params.accountHolderName,
      maskedAccountNumber: masked,
      routingCode: params.routingCode.toUpperCase(),
      currency: params.currency ?? 'INR',
      isPennyDropVerified: true, // Verification simulation
      verifiedAt: new Date().toISOString(),
    };

    this.bankingProfiles.set(profileId, profile);
    return profile;
  }

  /**
   * Connect a payment gateway for Guest Checkout (Flow B)
   * Invariant: Settles directly into the hotel's verified merchant account, NOT SaaS company account
   */
  public connectGuestPaymentGateway(params: {
    propertyId: string;
    provider: FlowBPaymentProvider;
    merchantId: string;
    settlementAccountProfileId: string;
    mode?: 'SANDBOX' | 'PRODUCTION';
    webhookSecretRef?: string;
  }): PaymentGatewayBinding {
    const bankProf = this.bankingProfiles.get(params.settlementAccountProfileId);
    if (!bankProf) {
      throw new Error('A valid, verified settlement bank account must be configured before connecting a payment gateway.');
    }

    const bindingId = `pg_bind_${params.propertyId}_${Date.now()}`;
    const binding: PaymentGatewayBinding = {
      bindingId,
      propertyId: params.propertyId,
      provider: params.provider,
      merchantId: params.merchantId,
      mode: params.mode ?? 'SANDBOX',
      status: 'CONFIGURED',
      isFlowBGuestSettlement: true, // Invariant: true
      webhookSecretRef: params.webhookSecretRef ?? `sec_ref_${bindingId}`,
      settlementAccountProfileId: params.settlementAccountProfileId,
      updatedAt: new Date().toISOString(),
    };

    this.gatewayBindings.set(bindingId, binding);
    this.propertyBindingIndex.set(params.propertyId, bindingId);
    return binding;
  }

  /**
   * Process a guest room payment through Flow B
   * Invariant: Destination is hotel merchant account and verified hotel bank account
   */
  public processGuestPayment(params: {
    propertyId: string;
    reservationId: string;
    amount: number;
    currency: string;
    isSimulatedSandbox?: boolean;
  }): PaymentEventRecord {
    const bindingId = this.propertyBindingIndex.get(params.propertyId);
    if (!bindingId) {
      throw new Error(`No payment gateway configured for property ${params.propertyId}`);
    }

    const binding = this.gatewayBindings.get(bindingId)!;
    const bankProf = this.bankingProfiles.get(binding.settlementAccountProfileId)!;

    const event: PaymentEventRecord = {
      eventId: `pay_guest_${Date.now()}`,
      flowType: 'FLOW_B_HOTEL_GUEST',
      propertyId: params.propertyId,
      reservationId: params.reservationId,
      amount: params.amount,
      currency: params.currency,
      status: 'CAPTURED',
      merchantAccountRef: binding.merchantId,
      destinationBankRef: bankProf.maskedAccountNumber,
      createdAt: new Date().toISOString(),
    };

    this.paymentLedger.push(event);
    return event;
  }

  /**
   * Process a SaaS subscription payment through Flow A
   * Hotel -> AI Hotel OS Company
   */
  public processSaaSSubscriptionPayment(params: {
    organizationId: string;
    planName: string;
    amountUsd: number;
  }): PaymentEventRecord {
    const event: PaymentEventRecord = {
      eventId: `pay_saas_${Date.now()}`,
      flowType: 'FLOW_A_SAAS_SUBSCRIPTION',
      amount: params.amountUsd,
      currency: 'USD',
      status: 'SETTLED',
      merchantAccountRef: 'SAAS_PLATFORM_STRIPE_CORP_001',
      destinationBankRef: 'SAAS_COMPANY_TREASURY_ACCOUNT',
      createdAt: new Date().toISOString(),
    };

    this.paymentLedger.push(event);
    return event;
  }

  public getBankingProfile(profileId: string): HotelBankingProfile | undefined {
    return this.bankingProfiles.get(profileId);
  }

  public getGatewayBinding(propertyId: string): PaymentGatewayBinding | undefined {
    const bindingId = this.propertyBindingIndex.get(propertyId);
    return bindingId ? this.gatewayBindings.get(bindingId) : undefined;
  }

  public getPaymentLedger(): PaymentEventRecord[] {
    return [...this.paymentLedger];
  }

  public reset(): void {
    this.bankingProfiles.clear();
    this.gatewayBindings.clear();
    this.propertyBindingIndex.clear();
    this.paymentLedger = [];
  }
}

export const bankingAndPayments = new BankingAndPaymentsService();
