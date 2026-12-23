# Phase 22 — Project Cost Control, Variations & Payment Certification

**Document ID:** `PHASE22-DOC-07`  
**Standard Compliance:** RICS Guidance Note for Cost Control & Post-Contract Management, FIDIC Red/Silver Books

---

## 1. Financial States & Invariants

Phase 22 enforces strict distinction between financial states. The platform never treats committed costs as certified progress, nor certified progress as settled disbursements:

| Financial Dimension | Definition & Boundary | Authoritative Source |
| :--- | :--- | :--- |
| **Original Approved Budget** | Baseline capex allocation approved by Phase 21 Investment Committee. | Phase 21 Charter |
| **Approved Variations** | Formal change orders evaluated for scope, cost, and time impact with dual engineering/client signoff. | Phase 22 Contract Admin |
| **Current Control Budget** | Original budget + sum of approved variations + authorized contingency draws. | Phase 22 Cost Engine |
| **Contract Commitments** | Legally executed contractor and vendor purchase orders. | Phase 11 Procurement |
| **Certified Work Done** | Progress payment certificate issued by Independent Project Manager / Quantity Surveyor. | Phase 22 Payment Engine |
| **Retention Deductions** | Contractual defect retention (typically 5% or 10%) withheld until Practical Completion and Final DLP. | Phase 22 Contract Admin |
| **Actual Paid to Date** | Bank cash disbursement cleared through corporate Treasury. | Phase 11 Finance ERP |

---

## 2. Variation Order Lifecycle

```mermaid
sequenceDiagram
    participant Contractor
    participant ProjectControls as Project Controls / Engineer
    participant CostConsultant as Quantity Surveyor
    participant OwnerSponsor as Owner / Asset Manager

    Contractor->>ProjectControls: Submit Variation Request (Scope + Cost + Time Delta)
    ProjectControls->>CostConsultant: Technical Review & Merit Evaluation
    CostConsultant->>ProjectControls: Rate Verification & Bill of Quantities Check
    ProjectControls->>OwnerSponsor: Variation Recommendation (Cost & Schedule Impact)
    OwnerSponsor-->>ProjectControls: Dual Authorization Signoff (or Rejection)
    ProjectControls->>Contractor: Issue Formal Variation Order (VO)
    ProjectControls->>Phase11: Update Contract Commitment Reference
```

### Prohibitions:
- No automatic approval based solely on contractor submission.
- No AI agent may execute a variation order or authorize contingency usage.
- Duplicate variation submissions with identical scope items are rejected.
