# Phase 21: Global Hospitality Investment Intelligence — Portfolio Capital Allocation

### 1. Constrained Capital Optimization
When a hotel group has multiple competing investment opportunities (acquisitions, developments, major renovations) under a fixed capital expenditure envelope, the **Portfolio Capital Optimizer** evaluates the optimal capital deployment:

$$\max \sum_{i=1}^{N} x_i \cdot \text{NPV}_i$$
subject to:
- $\sum_{i=1}^{N} x_i \cdot \text{RequiredEquity}_i \le \text{AvailableUnrestrictedEquity}$
- Portfolio-wide weighted LTV $\le \text{MaxTargetLTV}$ (e.g. 60%)
- Minimum liquidity reserve retained $\ge \text{TargetLiquidityReserve}$
- Binary choice $x_i \in \{0, 1\}$ or fractional investment tranches.

### 2. Capital Availability Verification
In strict integration with Phase 11 Financial ERP:
- **Restricted Cash is Excluded**: Escrow reserves, debt service reserve accounts (DSRA), and advance guest deposits cannot be allocated to new equity investments.
- **Uncommitted Debt is Excluded**: Only signed credit facilities or verified cash balances count as available funding.
