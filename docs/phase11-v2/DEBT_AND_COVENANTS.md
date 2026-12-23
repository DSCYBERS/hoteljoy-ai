# Phase 11 V2: Debt Register & Covenant Monitoring

### Scope
Tracks hotel mortgages, mezzanine financing, working capital revolvers, and equipment debt facilities.

### Covenant Formulas & Thresholds

1. **Debt Service Coverage Ratio (DSCR):**
   $$DSCR = \frac{\text{Net Operating Income (NOI)}}{\text{Annual Debt Service (Principal + Interest)}}$$
   - Typical Covenant: Minimum 1.25x or 1.35x.
   - Status:
     * `HEALTHY`: $> \text{Covenant} + 0.15$
     * `WARNING`: Between Covenant and Covenant + 0.15
     * `BREACH`: $< \text{Covenant}$

2. **Debt Yield:**
   $$\text{Debt Yield} = \frac{\text{Net Operating Income}}{\text{Total Outstanding Loan Balance}} \times 100\%$$
   - Typical Covenant: Minimum 9.0% - 10.5%.

3. **Loan-to-Value (LTV):**
   $$LTV = \frac{\text{Total Debt}}{\text{Appraised Property Value}} \times 100\%$$
   - Typical Covenant: Maximum 65.0% - 70.0%.

4. **Interest Coverage Ratio (ICR):**
   $$ICR = \frac{EBITDA}{\text{Interest Expense}}$$
