# FINANCIAL SECURITY, PRIVACY & SEGREGATION OF DUTIES

### 1. Segregation of Duties (SoD)
The system enforces strict separation of conflicting responsibilities:
- **Purchasing vs AP**: Requisition creator cannot approve purchase order $> \$1,000$.
- **Invoice Entry vs Payment Release**: AP clerk entering an invoice cannot approve the disbursement payment proposal.
- **Vendor Maintenance vs Payments**: Adding or editing vendor bank details requires independent review by Controller.
- **Journal Entry vs Approval**: Junior accountant posting draft journals cannot self-approve; requires Controller approval.
- **Period Reopen**: Requires dual sign-off from Financial Controller and General Manager.

### 2. Multi-Tenant Financial Isolation
- Every database query for ledgers, journals, vendors, invoices, bank accounts, and reports must be strictly scoped to `legal_entity_id` and `property_id`.
- Cross-tenant queries are blocked at the ORM and RLS layer.
