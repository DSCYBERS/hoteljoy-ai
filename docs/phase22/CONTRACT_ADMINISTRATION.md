# AI Hotel OS — Phase 22: Contract Administration & Payment Certification

## 1. Overview
The **Contract Administration & Commercial Control Engine** standardizes the contractual relationships between hotel ownership, project management, general contractors (e.g. FIDIC Silver Book / NEC4), specialty subcontractors, and equipment vendors.

### Core Principles
1. **Separation of Certification and Payment**:
   - The issuance of an Interim Payment Certificate (IPC) certifies that physical or procurement milestones meet contractual specifications.
   - It **does not** disburse cash or execute treasury transfers.
   - Proof of disbursement belongs exclusively to Phase 11 Enterprise Finance / ERP ledger (`FINANCE_PAYMENT_DISBURSED`).
2. **Mandatory Retention Withholding**:
   - Standard 5% or 10% retention is algorithmically deducted from gross certified valuation to secure defect liability warranty periods.
   - Retention release requires physical handover certificate and zero unresolved critical NCR defects.
3. **Formal Variation Control**:
   - Zero verbal or undocumented site variations.
   - Every Variation Order (VO) requires:
     - Justification code (CLIENT_CHANGE, SITE_CONDITION, REGULATORY, VALUE_ENG)
     - Schedule impact in calendar days
     - Cost impact in project currency
     - Authorized dual signatory (Project Director + Cost Consultant)

## 2. Invariants
- An unapproved variation cannot be billed in an IPC.
- Cumulative certified amounts cannot exceed `Original Budget + Approved Variations`.
- Contractor banking details must match anti-money laundering (AML) verified corporate profiles.
