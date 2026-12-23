// AI HOTEL OS - PHASE 5
// Corporate Accounts & Negotiated Rates Domain Service
// All monetary values in integer minor units (cents / paise)

export interface CorporateAccount {
  id: string;
  organization_id: string;
  company_name: string;
  code: string; // e.g. "ACME-CORP"
  tax_identifier: string; // GSTIN / VAT / EIN
  billing_address: string;
  authorized_domains: string[]; // e.g. ["@acme.com", "@acmepartner.com"]
  credit_limit: number; // minor units
  outstanding_balance: number; // minor units
  payment_terms_days: number;
  contact_person: string;
  contact_email: string;
  contact_phone: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CorporateContract {
  id: string;
  corporate_account_id: string;
  property_id?: string | null; // null means chain-wide
  room_category_id?: string | null;
  rate_type: 'PERCENTAGE_DISCOUNT' | 'FIXED_CONTRACT_RATE';
  rate_value: number; // percentage (e.g. 20) or fixed rate in minor units
  blackout_dates: string[]; // YYYY-MM-DD
  starts_at: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

export interface CorporateInvoice {
  id: string;
  corporate_account_id: string;
  reservation_id: string;
  amount: number; // minor units
  due_date: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  created_at: string;
}

export class CorporateService {
  private static accounts = new Map<string, CorporateAccount>();
  private static contracts = new Map<string, CorporateContract>();
  private static invoices = new Map<string, CorporateInvoice>();

  public static createAccount(params: {
    organizationId: string;
    companyName: string;
    code: string;
    taxIdentifier: string;
    billingAddress: string;
    authorizedDomains: string[];
    creditLimit: number;
    paymentTermsDays?: number;
    contactPerson: string;
    contactEmail: string;
    contactPhone: string;
  }): CorporateAccount {
    const id = `corp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const account: CorporateAccount = {
      id,
      organization_id: params.organizationId,
      company_name: params.companyName,
      code: params.code.trim().toUpperCase(),
      tax_identifier: params.taxIdentifier,
      billing_address: params.billingAddress,
      authorized_domains: params.authorizedDomains.map(d => (d.startsWith('@') ? d.toLowerCase() : `@${d.toLowerCase()}`)),
      credit_limit: params.creditLimit,
      outstanding_balance: 0,
      payment_terms_days: params.paymentTermsDays ?? 30,
      contact_person: params.contactPerson,
      contact_email: params.contactEmail,
      contact_phone: params.contactPhone,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
    this.accounts.set(id, account);
    return account;
  }

  public static addContract(params: {
    corporateAccountId: string;
    propertyId?: string | null;
    roomCategoryId?: string | null;
    rateType: 'PERCENTAGE_DISCOUNT' | 'FIXED_CONTRACT_RATE';
    rateValue: number;
    startsAt: string;
    expiresAt: string;
    blackoutDates?: string[];
  }): CorporateContract {
    const id = `ccon_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const contract: CorporateContract = {
      id,
      corporate_account_id: params.corporateAccountId,
      property_id: params.propertyId || null,
      room_category_id: params.roomCategoryId || null,
      rate_type: params.rateType,
      rate_value: params.rateValue,
      blackout_dates: params.blackoutDates || [],
      starts_at: params.startsAt,
      expires_at: params.expiresAt,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    this.contracts.set(id, contract);
    return contract;
  }

  public static validateTravelerDomain(corporateCode: string, travelerEmail: string): boolean {
    const account = this.findByCode(corporateCode);
    if (!account || !account.is_active) return false;

    const emailDomain = travelerEmail.substring(travelerEmail.indexOf('@')).toLowerCase();
    return account.authorized_domains.some(domain => domain === emailDomain);
  }

  public static calculateCorporateRate(params: {
    corporateCode: string;
    travelerEmail: string;
    basePrice: number; // minor units
    checkInDate: string; // YYYY-MM-DD
    propertyId?: string;
    roomCategoryId?: string;
  }): { allowed: boolean; rate: number; contract?: CorporateContract; rejectionReason?: string } {
    const account = this.findByCode(params.corporateCode);
    if (!account || !account.is_active) {
      return { allowed: false, rate: params.basePrice, rejectionReason: 'Corporate account inactive or not found' };
    }

    if (!this.validateTravelerDomain(params.corporateCode, params.travelerEmail)) {
      return { allowed: false, rate: params.basePrice, rejectionReason: 'Traveler email domain is not authorized for corporate rate' };
    }

    // Find active contract
    const contract = Array.from(this.contracts.values()).find(c => {
      if (c.corporate_account_id !== account.id || !c.is_active) return false;
      if (c.property_id && params.propertyId && c.property_id !== params.propertyId) return false;
      if (c.room_category_id && params.roomCategoryId && c.room_category_id !== params.roomCategoryId) return false;

      const date = new Date(params.checkInDate);
      if (date < new Date(c.starts_at) || date > new Date(c.expires_at)) return false;
      if (c.blackout_dates.includes(params.checkInDate)) return false;

      return true;
    });

    if (!contract) {
      return { allowed: false, rate: params.basePrice, rejectionReason: 'No valid contract found for property/dates' };
    }

    let calculatedRate = params.basePrice;
    if (contract.rate_type === 'PERCENTAGE_DISCOUNT') {
      const discount = Math.round((params.basePrice * contract.rate_value) / 100);
      calculatedRate = Math.max(0, params.basePrice - discount);
    } else {
      calculatedRate = contract.rate_value;
    }

    return {
      allowed: true,
      rate: calculatedRate,
      contract,
    };
  }

  public static billToCorporateCredit(params: {
    corporateAccountId: string;
    reservationId: string;
    amount: number; // minor units
  }): { success: boolean; invoice?: CorporateInvoice; error?: string } {
    const account = this.accounts.get(params.corporateAccountId);
    if (!account) return { success: false, error: 'Corporate account not found' };

    if (account.outstanding_balance + params.amount > account.credit_limit) {
      return {
        success: false,
        error: `Credit limit exceeded. Available credit: ${(account.credit_limit - account.outstanding_balance) / 100}`,
      };
    }

    account.outstanding_balance += params.amount;
    account.updated_at = new Date().toISOString();

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + account.payment_terms_days);

    const invoiceId = `cinv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const invoice: CorporateInvoice = {
      id: invoiceId,
      corporate_account_id: account.id,
      reservation_id: params.reservationId,
      amount: params.amount,
      due_date: dueDate.toISOString().split('T')[0],
      status: 'PENDING',
      created_at: new Date().toISOString(),
    };

    this.invoices.set(invoiceId, invoice);
    return { success: true, invoice };
  }

  public static findByCode(code: string): CorporateAccount | undefined {
    const normalized = code.trim().toUpperCase();
    for (const a of this.accounts.values()) {
      if (a.code === normalized) return a;
    }
    return undefined;
  }

  public static getAccount(id: string): CorporateAccount | undefined {
    return this.accounts.get(id);
  }

  public static listAccounts(organizationId: string): CorporateAccount[] {
    return Array.from(this.accounts.values()).filter(a => a.organization_id === organizationId);
  }

  public static listContracts(corporateAccountId: string): CorporateContract[] {
    return Array.from(this.contracts.values()).filter(c => c.corporate_account_id === corporateAccountId);
  }

  public static clear(): void {
    this.accounts.clear();
    this.contracts.clear();
    this.invoices.clear();
  }
}
