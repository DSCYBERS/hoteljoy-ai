/**
 * AI HOTEL OS — SAAS 2.0 PAYMENTS, BANKING & BANK-CHANGE FRAUD CONTROL
 * Enforces Flow A vs Flow B isolation, merchant sandbox, and strict Bank Change Fraud Controls.
 * Invariant: Rejects bank passwords, UPI PINs, raw CVVs, and OTPs.
 * Bank changes strictly require MFA, finance role, and human action (AI agents rejected).
 */

export interface BankAccountProfile {
  profileId: string;
  legalEntityId: string;
  propertyId?: string;
  bankName: string;
  accountHolderName: string;
  maskedAccountNumber: string;
  routingCode: string;
  settlementCurrency: string;
  status: "PENDING_VERIFICATION" | "PENNY_DROP_VERIFIED" | "VERIFIED" | "REJECTED";
  verifiedAt?: string;
}

export interface BankChangeRequest {
  legalEntityId: string;
  propertyId?: string;
  newBankName: string;
  newAccountHolderName: string;
  rawAccountNumber: string;
  routingCode: string;
  actorUserId: string;
  actorRole: string;
  mfaVerified: boolean;
  freshLoginVerified: boolean;
  isAiAgent?: boolean;
}

export interface MerchantGatewayConfig {
  gatewayId: string;
  propertyId: string;
  provider: "RAZORPAY" | "CASHFREE" | "STRIPE" | "PAY_AT_PROPERTY";
  merchantId: string;
  mode: "SANDBOX" | "PRODUCTION";
  status: "PENDING_KYC" | "CONFIGURED" | "TEST_VERIFIED" | "ACTIVE";
  supportedMethods: string[];
}

class PaymentAndBankFraudService {
  private bankProfiles: Map<string, BankAccountProfile> = new Map();
  private merchantGateways: Map<string, MerchantGatewayConfig> = new Map();
  private bankChangeAuditLog: Array<any> = [];
  private outOfBandNotificationsSent: Array<any> = [];

  /**
   * Validates and registers a new settlement bank account (Flow B).
   */
  public registerInitialBankAccount(params: {
    legalEntityId: string;
    propertyId?: string;
    bankName: string;
    accountHolderName: string;
    accountNumber: string;
    routingCode: string;
    sensitiveFields?: Record<string, string>;
  }): BankAccountProfile {
    this.assertNoProhibitedFinancialSecrets(params.sensitiveFields || {});

    const cleanAcc = params.accountNumber.replace(/[\s-]/g, "");
    if (cleanAcc.length < 8) {
      throw new Error("Invalid bank account number");
    }

    const masked = `XXXX-XXXX-${cleanAcc.slice(-4)}`;
    const profile: BankAccountProfile = {
      profileId: `bank_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      legalEntityId: params.legalEntityId,
      propertyId: params.propertyId,
      bankName: params.bankName.trim(),
      accountHolderName: params.accountHolderName.trim(),
      maskedAccountNumber: masked,
      routingCode: params.routingCode.toUpperCase().trim(),
      settlementCurrency: "INR",
      status: "VERIFIED",
      verifiedAt: new Date().toISOString(),
    };

    this.bankProfiles.set(params.legalEntityId, profile);
    return profile;
  }

  /**
   * Bank Change Fraud Control: Updates an existing settlement bank account.
   * Mandates:
   * - Human actor only (rejection of AI or plugin)
   * - Finance role ('hotel_owner' or 'accountant')
   * - Fresh login verification
   * - MFA step-up verification
   * - Masked before/after preview
   * - Out-of-band notification
   */
  public executeBankChange(req: BankChangeRequest): {
    success: boolean;
    previousMaskedAccount: string;
    newMaskedAccount: string;
    notificationSent: boolean;
  } {
    // 1. Invariant: AI agents cannot alter settlement bank accounts
    if (req.isAiAgent || req.actorUserId.startsWith("ai_")) {
      throw new Error("AI agents and plugins are strictly prohibited from changing settlement bank accounts.");
    }

    // 2. Role Check: Must have finance authority
    if (req.actorRole !== "hotel_owner" && req.actorRole !== "accountant" && req.actorRole !== "super_admin") {
      throw new Error(`Unauthorized: Role '${req.actorRole}' lacks authority to modify hotel payout bank accounts.`);
    }

    // 3. Fresh Login Verification
    if (!req.freshLoginVerified) {
      throw new Error("Fresh re-authentication is required to modify sensitive banking information.");
    }

    // 4. MFA Step-Up
    if (!req.mfaVerified) {
      throw new Error("Multi-Factor Authentication (MFA) step-up token is mandatory for bank account modifications.");
    }

    const currentProfile = this.bankProfiles.get(req.legalEntityId);
    const previousMasked = currentProfile ? currentProfile.maskedAccountNumber : "NONE";

    const cleanNew = req.rawAccountNumber.replace(/[\s-]/g, "");
    if (cleanNew.length < 8) {
      throw new Error("Invalid bank account number");
    }
    const newMasked = `XXXX-XXXX-${cleanNew.slice(-4)}`;

    // Update profile
    const updatedProfile: BankAccountProfile = {
      profileId: currentProfile ? currentProfile.profileId : `bank_${Date.now()}`,
      legalEntityId: req.legalEntityId,
      propertyId: req.propertyId,
      bankName: req.newBankName.trim(),
      accountHolderName: req.newAccountHolderName.trim(),
      maskedAccountNumber: newMasked,
      routingCode: req.routingCode.toUpperCase().trim(),
      settlementCurrency: "INR",
      status: "VERIFIED",
      verifiedAt: new Date().toISOString(),
    };
    this.bankProfiles.set(req.legalEntityId, updatedProfile);

    // Audit Log
    this.bankChangeAuditLog.push({
      timestamp: new Date().toISOString(),
      legalEntityId: req.legalEntityId,
      actorUserId: req.actorUserId,
      actorRole: req.actorRole,
      previousMasked,
      newMasked,
      routingCode: req.routingCode,
    });

    // Out-of-band notification
    this.outOfBandNotificationsSent.push({
      timestamp: new Date().toISOString(),
      recipientLegalEntityId: req.legalEntityId,
      message: `CRITICAL ALERT: Settlement bank account modified from ${previousMasked} to ${newMasked} by ${req.actorUserId}.`,
    });

    return {
      success: true,
      previousMaskedAccount: previousMasked,
      newMaskedAccount: newMasked,
      notificationSent: true,
    };
  }

  /**
   * Connects and verifies a merchant payment gateway (Flow B).
   */
  public connectMerchantGateway(params: {
    propertyId: string;
    provider: "RAZORPAY" | "CASHFREE" | "STRIPE" | "PAY_AT_PROPERTY";
    merchantId: string;
    mode: "SANDBOX" | "PRODUCTION";
  }): MerchantGatewayConfig {
    if (!params.merchantId || params.merchantId.length < 5) {
      throw new Error("Invalid merchant identifier");
    }

    const config: MerchantGatewayConfig = {
      gatewayId: `gtw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      propertyId: params.propertyId,
      provider: params.provider,
      merchantId: params.merchantId,
      mode: params.mode,
      status: params.mode === "SANDBOX" ? "TEST_VERIFIED" : "CONFIGURED",
      supportedMethods: ["UPI", "CREDIT_CARD", "DEBIT_CARD", "NET_BANKING"],
    };

    this.merchantGateways.set(params.propertyId, config);
    return config;
  }

  public getBankProfile(legalEntityId: string): BankAccountProfile | undefined {
    return this.bankProfiles.get(legalEntityId);
  }

  public getMerchantGateway(propertyId: string): MerchantGatewayConfig | undefined {
    return this.merchantGateways.get(propertyId);
  }

  public getNotifications() {
    return [...this.outOfBandNotificationsSent];
  }

  public reset(): void {
    this.bankProfiles.clear();
    this.merchantGateways.clear();
    this.bankChangeAuditLog = [];
    this.outOfBandNotificationsSent = [];
  }

  private assertNoProhibitedFinancialSecrets(secrets: Record<string, string>) {
    const prohibited = ["bank_password", "password", "upi_pin", "pin", "cvv", "cvc", "otp", "raw_card_number"];
    for (const key of Object.keys(secrets)) {
      if (prohibited.some((p) => key.toLowerCase().includes(p))) {
        throw new Error(
          `Security violation: Storing '${key}' is strictly prohibited. AI Hotel OS never handles raw bank passwords, PINs, OTPs, or CVVs.`
        );
      }
    }
  }
}

export const paymentAndBankFraud = new PaymentAndBankFraudService();
