# Phase 21: Global Hospitality Investment Intelligence — Financial Model Contracts

### 1. Deterministic Calculation Schema
```typescript
export interface InvestmentFinancialModel {
  modelId: string;
  modelVersion: string;
  modelType: 'HOTEL_ACQUISITION' | 'NEW_DEVELOPMENT' | 'RENOVATION' | 'REPOSITIONING';
  environment: 'SYNTHETIC_SANDBOX' | 'PRODUCTION';
  status: 'DRAFT' | 'REVIEWED' | 'FROZEN_FOR_COMMITTEE' | 'APPROVED' | 'ARCHIVED';
  currency: string;
  reportingBasis: 'USALI_12TH_EDITION';
  hotel: {
    propertyId: string;
    roomCount: number;
    openingDate: string;
  };
  holdingPeriodYears: number;
  discountRatePct: number;
  exitCapRatePct: number;
  costOfCapitalPct: number;
  calculationPolicy: {
    method: 'DETERMINISTIC';
    cashFlowConvention: 'END_OF_PERIOD';
    multipleIrrRoots: 'FLAG_AND_REJECT';
  };
  cashFlows: DatedCashFlow[];
  results: FinancialModelResults;
}
```

### 2. Return Formulas
- **Net Present Value (NPV)**:
  $$\text{NPV} = \sum_{t=0}^{T} \frac{CF_t}{(1 + r)^t}$$
- **Internal Rate of Return (IRR)**:
  Find $r^*$ such that $\sum_{t=0}^{T} \frac{CF_t}{(1 + r^*)^t} = 0$ using robust Brent's method / Newton-Raphson with bracket checks.
  - If no positive return exists or multiple roots occur (Descartes' rule of signs), flag `NOT_CALCULABLE` or `MULTIPLE_ROOTS_DETECTED`. Never hallucinate returns.
- **Equity Multiple**:
  $$\text{Equity Multiple} = \frac{\sum \text{Distributions to Equity}}{\sum \text{Contributions from Equity}}$$
- **Cash-on-Cash Return (Year 1)**:
  $$\text{Cash-on-Cash} = \frac{\text{Pre-Tax Cash Flow to Equity (Year 1)}}{\text{Initial Equity Invested}}$$
- **Debt Service Coverage Ratio (DSCR)**:
  $$\text{DSCR}_t = \frac{\text{NOI}_t}{\text{Annual Debt Service}_t}$$
