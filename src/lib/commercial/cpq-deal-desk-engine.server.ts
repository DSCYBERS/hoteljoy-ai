/**
 * Phase 17: CPQ (Configure, Price, Quote) & Deal Desk Engine
 * Deterministic integer minor-unit arithmetic, multi-property rollups, and tiered discount approval workflows.
 */

export interface CPQLineItem {
  productId: string;
  name: string;
  category: 'RECURRING_PLATFORM' | 'PER_ROOM_SUBSCRIPTION' | 'ONE_TIME_IMPLEMENTATION' | 'PROFESSIONAL_SERVICES';
  unitPriceMinor: number;
  quantity: number;
  discountPercentage: number; // 0 to 100
  effectivePriceMinor: number;
}

export interface CommercialQuote {
  id: string;
  opportunityId: string;
  version: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'INR';
  billingFrequency: 'MONTHLY' | 'ANNUAL_UPFRONT' | 'MULTI_YEAR_UPFRONT';
  contractTermMonths: number;
  lineItems: CPQLineItem[];
  subtotalRecurringAnnualMinor: number;
  subtotalOneTimeMinor: number;
  totalDiscountMinor: number;
  blendedDiscountPercentage: number;
  totalFirstYearContractValueMinor: number;
  status: 'DRAFT' | 'VALIDATING' | 'FINANCE_REVIEW' | 'COMMERCIAL_APPROVAL' | 'ACTIVE' | 'SUPERSEDED' | 'EXPIRED';
  requiredApprovalLevel: 'SALES_REP' | 'SALES_DIRECTOR' | 'REVOPS_FINANCE' | 'EXECUTIVE_CCO';
  approvals: {
    approvedBy?: string;
    approvedAt?: string;
    role?: string;
  };
  validUntil: string;
  createdAt: string;
  updatedAt: string;
}

export interface DealDeskReviewRecord {
  reviewId: string;
  quoteId: string;
  opportunityId: string;
  requestedBy: string;
  justification: string;
  financeApproved: boolean;
  legalApproved: boolean;
  engineeringApproved: boolean;
  overallStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONDITIONAL';
  conditions: string[];
}

export class CPQDealDeskEngine {
  private quotes = new Map<string, CommercialQuote>();
  private dealDeskReviews = new Map<string, DealDeskReviewRecord>();

  public calculateQuote(params: {
    id: string;
    opportunityId: string;
    roomCount: number;
    propertyCount?: number;
    selectedModules: string[];
    currency?: 'USD' | 'EUR' | 'GBP' | 'INR';
    billingFrequency?: 'MONTHLY' | 'ANNUAL_UPFRONT' | 'MULTI_YEAR_UPFRONT';
    contractTermMonths?: number;
    appliedDiscountPercentage?: number; // e.g. 15 for 15%
    implementationDays?: number;
  }): CommercialQuote {
    const currency = params.currency ?? 'USD';
    const frequency = params.billingFrequency ?? 'ANNUAL_UPFRONT';
    const term = params.contractTermMonths ?? 12;
    const rooms = Math.max(1, params.roomCount);
    const properties = Math.max(1, params.propertyCount ?? 1);
    const discount = Math.max(0, Math.min(100, params.appliedDiscountPercentage ?? 0));

    const lineItems: CPQLineItem[] = [];
    let monthlyRecurringMinor = 0;

    // Standard Module Pricing in USD Cents (monthly per room)
    const moduleRates: Record<string, { name: string; rateMinor: number }> = {
      CORE_PMS: { name: 'Core PMS & Reservations', rateMinor: 400 },
      DIRECT_BOOKING: { name: 'Direct Guest Booking Engine', rateMinor: 200 },
      OTA_CHANNEL_MANAGER: { name: 'First-Party OTA Channel Manager', rateMinor: 300 },
      HOTEL_OPERATIONS: { name: 'Housekeeping & POS Operations', rateMinor: 200 },
      FINANCE_ERP: { name: 'Hotel Financial Ledger & Billing', rateMinor: 200 },
      GUEST_EXPERIENCE: { name: 'Guest Super App & AI Concierge', rateMinor: 200 },
      WORKFORCE_HCM: { name: 'Staff Scheduling & Workforce OS', rateMinor: 200 },
    };

    for (const mod of params.selectedModules) {
      const def = moduleRates[mod] ?? { name: mod, rateMinor: 200 };
      const rawMonthly = def.rateMinor * rooms;
      const discountedMonthly = Math.round(rawMonthly * (1 - discount / 100));
      monthlyRecurringMinor += discountedMonthly;

      lineItems.push({
        productId: mod,
        name: def.name,
        category: 'PER_ROOM_SUBSCRIPTION',
        unitPriceMinor: def.rateMinor,
        quantity: rooms,
        discountPercentage: discount,
        effectivePriceMinor: discountedMonthly,
      });
    }

    // Frequency Incentive: Annual upfront gets 10% standard billing reduction
    let annualRecurringSubtotal = monthlyRecurringMinor * 12;
    if (frequency === 'ANNUAL_UPFRONT') {
      annualRecurringSubtotal = Math.round(annualRecurringSubtotal * 0.90);
    } else if (frequency === 'MULTI_YEAR_UPFRONT') {
      annualRecurringSubtotal = Math.round(annualRecurringSubtotal * 0.85);
    }

    // One-time Implementation Fee ($1,500 per property base + $250/day setup)
    const implementationDays = params.implementationDays ?? 4;
    const implementationMinor = (150000 * properties) + (25000 * implementationDays);

    lineItems.push({
      productId: 'ONBOARDING_SETUP',
      name: `Hotel Onboarding & Data Migration (${properties} prop)`,
      category: 'ONE_TIME_IMPLEMENTATION',
      unitPriceMinor: implementationMinor,
      quantity: 1,
      discountPercentage: 0,
      effectivePriceMinor: implementationMinor,
    });

    // Discount Authority Determination
    let requiredApprovalLevel: CommercialQuote['requiredApprovalLevel'] = 'SALES_REP';
    if (discount > 30) {
      requiredApprovalLevel = 'EXECUTIVE_CCO';
    } else if (discount > 20) {
      requiredApprovalLevel = 'REVOPS_FINANCE';
    } else if (discount > 10) {
      requiredApprovalLevel = 'SALES_DIRECTOR';
    }

    const now = new Date();
    const validUntil = new Date(now.getTime() + 30 * 24 * 3600 * 1000).toISOString(); // 30 days validity

    const quote: CommercialQuote = {
      id: params.id,
      opportunityId: params.opportunityId,
      version: 1,
      currency,
      billingFrequency: frequency,
      contractTermMonths: term,
      lineItems,
      subtotalRecurringAnnualMinor: annualRecurringSubtotal,
      subtotalOneTimeMinor: implementationMinor,
      totalDiscountMinor: Math.round(annualRecurringSubtotal * (discount / 100)),
      blendedDiscountPercentage: discount,
      totalFirstYearContractValueMinor: annualRecurringSubtotal + implementationMinor,
      status: discount > 10 ? 'FINANCE_REVIEW' : 'DRAFT',
      requiredApprovalLevel,
      approvals: {},
      validUntil,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    this.quotes.set(quote.id, quote);
    return quote;
  }

  public getQuote(id: string): CommercialQuote | undefined {
    return this.quotes.get(id);
  }

  public approveQuote(params: {
    quoteId: string;
    approverId: string;
    approverRole: 'SALES_REP' | 'SALES_DIRECTOR' | 'REVOPS_FINANCE' | 'EXECUTIVE_CCO';
  }): CommercialQuote {
    const quote = this.quotes.get(params.quoteId);
    if (!quote) throw new Error(`Quote ${params.quoteId} not found`);

    // Level check
    const hierarchy = ['SALES_REP', 'SALES_DIRECTOR', 'REVOPS_FINANCE', 'EXECUTIVE_CCO'];
    const requiredIdx = hierarchy.indexOf(quote.requiredApprovalLevel);
    const approverIdx = hierarchy.indexOf(params.approverRole);

    if (approverIdx < requiredIdx) {
      throw new Error(`Unauthorized Discount Approval: Quote requires ${quote.requiredApprovalLevel} approval; actor only has ${params.approverRole}`);
    }

    quote.status = 'ACTIVE';
    quote.approvals = {
      approvedBy: params.approverId,
      approvedAt: new Date().toISOString(),
      role: params.approverRole,
    };
    quote.updatedAt = new Date().toISOString();
    return quote;
  }

  public submitDealDeskReview(params: {
    reviewId: string;
    quoteId: string;
    opportunityId: string;
    requestedBy: string;
    justification: string;
  }): DealDeskReviewRecord {
    const quote = this.quotes.get(params.quoteId);
    if (!quote) throw new Error(`Quote ${params.quoteId} not found`);

    const review: DealDeskReviewRecord = {
      reviewId: params.reviewId,
      quoteId: params.quoteId,
      opportunityId: params.opportunityId,
      requestedBy: params.requestedBy,
      justification: params.justification,
      financeApproved: false,
      legalApproved: false,
      engineeringApproved: false,
      overallStatus: 'PENDING',
      conditions: [],
    };

    this.dealDeskReviews.set(review.reviewId, review);
    return review;
  }

  public voteDealDesk(params: {
    reviewId: string;
    reviewerRole: 'FINANCE' | 'LEGAL' | 'ENGINEERING';
    reviewerId: string;
    approved: boolean;
    condition?: string;
  }): DealDeskReviewRecord {
    const review = this.dealDeskReviews.get(params.reviewId);
    if (!review) throw new Error(`Deal Desk review ${params.reviewId} not found`);

    if (params.reviewerRole === 'FINANCE') review.financeApproved = params.approved;
    if (params.reviewerRole === 'LEGAL') review.legalApproved = params.approved;
    if (params.reviewerRole === 'ENGINEERING') review.engineeringApproved = params.approved;

    if (params.condition) review.conditions.push(params.condition);

    if (review.financeApproved && review.legalApproved && review.engineeringApproved) {
      review.overallStatus = review.conditions.length > 0 ? 'CONDITIONAL' : 'APPROVED';
    } else if (!params.approved) {
      review.overallStatus = 'REJECTED';
    }

    return review;
  }

  public clear(): void {
    this.quotes.clear();
    this.dealDeskReviews.clear();
  }
}

export const cpqDealDeskEngine = new CPQDealDeskEngine();
