# Phase 5: Corporate Travel & B2B Agency Portals

## 1. Corporate Accounts & Negotiated Rates

Corporate enterprises (e.g., technology companies, consulting firms, airlines) frequently negotiate annual lodging contracts with agreed fixed or dynamic discounted rates, customized payment terms, and employee travel policies.

```mermaid
graph TD
    Corp[Corporate Account e.g. Acme Tech Global]
    Contract[Contracted Agreement]
    Rate[Negotiated Rate Plan e.g. CORP_ACME_LODGING]
    Travelers[Approved Corporate Travelers]
    Billing[Billing Rules: Direct Bill / Employee Pay]

    Corp --> Contract
    Contract --> Rate
    Contract --> Billing
    Corp --> Travelers

    Travelers --> Portal[Corporate Booking Portal /corporate]
    Portal --> Quote[Quoted Negotiated Rate]
    Quote --> Book[Book Corporate Stay]
    Book --> Invoice[Corporate Master Invoice]
```

---

## 2. Invariants & Governance

1. **Resolution via Canonical Rate Service**:
   - Corporate rates are modeled directly in the Phase 1/Phase 3 Canonical Rate Service as restricted rate plans linked to `corporate_company_id`.
   - Inventory consumption draws from the hotel's single canonical availability pool.

2. **Traveler Authorization**:
   - Only travelers verified by corporate email domain or approved by a designated Company Travel Manager can access contracted corporate rates.
   - Cross-company access is strictly denied.

3. **Credit Limits & Direct Billing**:
   - If direct billing is authorized, reservations post charges to the company's master receivable account up to an approved credit limit.
   - If the company's outstanding credit balance exceeds the authorized limit, the corporate booking portal automatically prompts for immediate credit card payment or manager authorization.
