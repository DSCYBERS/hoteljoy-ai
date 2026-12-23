# Phase 17: CPQ (Configure, Price, Quote) & Pricing Engine
## Deterministic Pricing Arithmetic, Multi-Property Rollups & Discount Control

### 1. Commercial Pricing Model
Pricing is calculated using integer minor units (e.g. cents in USD, paise in INR, eurocents in EUR) to eliminate floating-point rounding discrepancies:

```typescript
interface CPQLineItem {
  productId: string;
  name: string;
  category: 'RECURRING_PLATFORM' | 'PER_ROOM_SUBSCRIPTION' | 'ONE_TIME_IMPLEMENTATION' | 'PROFESSIONAL_SERVICES';
  unitPriceMinor: number;
  quantity: number;
  discountPercentage: number; // 0 to 100
  effectivePriceMinor: number;
}

interface CommercialQuote {
  id: string;
  opportunityId: string;
  version: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'INR';
  billingFrequency: 'MONTHLY' | 'ANNUAL_UPFRONT' | 'MULTI_YEAR_UPFRONT';
  contractTermMonths: number;
  lineItems: CPQLineItem[];
  subtotalRecurringMinor: number;
  subtotalOneTimeMinor: number;
  totalDiscountMinor: number;
  blendedDiscountPercentage: number;
  totalFirstYearContractValueMinor: number;
  status: 'DRAFT' | 'VALIDATING' | 'FINANCE_REVIEW' | 'COMMERCIAL_APPROVAL' | 'ACTIVE' | 'SUPERSEDED' | 'EXPIRED';
  validUntil: string;
}
```

### 2. Discount Approval Thresholds
Discounts are governed by strict commercial policy thresholds:
- **0% to 10% Discount:** Authorized by Sales Representative.
- **10.01% to 20% Discount:** Requires Sales Director Approval.
- **20.01% to 30% Discount:** Requires Head of RevOps / Finance Director Approval.
- **> 30% Discount:** Requires Chief Commercial Officer (CCO) or CEO Approval.

*Rule:* If line items or quantities are modified after approval, the quote status reverts to `DRAFT` and requires re-approval.
