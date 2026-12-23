# TAX INTEGRATIONS & INDIA GST SPECIFICATION

### 1. Jurisdiction Tax Engine
- Multi-jurisdiction configurable tax rules with effective date ranges.
- Evaluates supply classification: Inter-state vs Intra-state, GST, VAT, Occupancy / City Bed Tax.

### 2. India GST Support (Hospitality Context)
- **Room Tariff Slab Determination**:
  - Declared tariff rates (e.g. 12% for rooms $\le ₹7,500$, 18% for rooms $> ₹7,500$).
  - Food & Beverage in restaurant: 5% (without ITC) or 18% (if inside luxury hotel with room tariff $> ₹7,500$).
- **HSN / SAC Code Mapping**:
  - SAC 996311 (Room accommodation services).
  - SAC 996331 (Restaurant and food supply services).
  - SAC 996337 (Banquet and event catering).
- **Tax Liability Ledgers**:
  - Separate subledger accounts for CGST, SGST, IGST.
- **E-Invoicing Readiness**:
  - Configurable schema matching Invoice Registration Portal (IRP) JSON specifications.
  - Zero unverified auto-submissions: live transmission requires explicit tax accountant authorization.
