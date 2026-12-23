# Phase 21: Global Hospitality Investment Intelligence — Repository Truth Audit
## Architectural Baseline & Existing Subsystem Integration

### 1. Executive Context & Scope
Phase 21 introduces enterprise investment intelligence, acquisition underwriting, development feasibility, capital allocation optimization, and post-investment asset tracking into AI Hotel OS. It operates strictly above Phases 1–20, adhering to the principle:
> **"The platform connects documented investment assumptions, verified hotel performance, financial models, due diligence, risk assessments, approvals, and actual post-investment results. The goal is not to let AI buy hotels, but to build an evidence-driven investment decision platform where authorized people retain control over every financial and legal commitment."**

### 2. Subsystem Reuse & Integration Map

| Existing Phase | Source Service / Path | Status | Reuse for Phase 21 |
| :--- | :--- | :--- | :--- |
| **Phase 1: PMS & CRS** | `src/lib/pms.functions.ts` | PRODUCTION_VERIFIED | Source for verified room counts, actual historical occupancy, and RevPAR records for acquired hotels. |
| **Phase 2: First-Party Channel Manager** | `src/lib/ota.functions.ts` | PRODUCTION_VERIFIED | SOLE OTA ARI authority. Phase 21 investment deals cannot publish or alter live OTA ARI. |
| **Phase 3: Revenue Management** | `src/lib/revenue-command.functions.ts` | PRODUCTION_VERIFIED | Historical ADR and market segment pacing inputs for underwriting models. |
| **Phase 5: Multi-Tenant SaaS** | `src/lib/saas-commerce.functions.ts` | PRODUCTION_VERIFIED | Tenant isolation, organizational scoping, and entity hierarchy. |
| **Phase 11: Enterprise Financial ERP** | `src/lib/financial/` | PRODUCTION_VERIFIED | Canonical General Ledger, treasury balances, and cash availability verification. Phase 21 NEVER creates an alternative GL or executes direct bank transfers. |
| **Phase 12: Guest Experience Cloud** | `src/lib/guest/` | PRODUCTION_VERIFIED | Guest satisfaction baselines and Net Promoter Score tracking for underwritten assets. |
| **Phase 13: Enterprise Workforce OS** | `src/lib/workforce/` | PRODUCTION_VERIFIED | Labor cost ratios and staffing requirement benchmarks for underwriting operating expenses. |
| **Phase 14: Executive Intelligence** | `src/lib/intelligence-v2.functions.ts` | PRODUCTION_VERIFIED | Certified semantic definitions for Occupancy, ADR, RevPAR, GOP, and NOI (USALI 12th Revised Edition alignment). |
| **Phase 15: Production Assurance** | `tests/phase15-v2-mission-critical-assurance.test.ts` | PRODUCTION_VERIFIED | Release gates and pre-activation assurance tokens. Acquired hotels cannot activate without Phase 15 clearance. |
| **Phase 16: Fleet Operations & Onboarding** | `tests/phase16-v2-fleet-operations-support.test.ts` | PRODUCTION_VERIFIED | Hotel customer and property onboarding engine. Receives verified handoff after transaction closing. |
| **Phase 19: AI Agent Studio** | `src/lib/agents/` | PRODUCTION_VERIFIED | Governed agent runtime, tool gating, R0–R4 risk classification, and anti-jailbreak sanitization for AI Investment Council. |
| **Phase 20: Network Intelligence** | `src/lib/network/` | PRODUCTION_VERIFIED | Multi-property legal relationship graph, data trust gateway, and cross-property synergy modeling. |

### 3. Gap Analysis for Phase 21

To satisfy the Phase 21 requirements without creating duplicate models or bypassing financial controls:
1. **Investment Opportunity Registry**: Track verified hotel acquisitions, developments, and capex leads with source provenance and NDA gating.
2. **Confidential Deal Room**: Secure data room with document classification, versioning, access logging, and download restrictions.
3. **Deterministic Underwriting Engine**: Exact numerical calculations for DCF, NPV, IRR (with non-convergence and multiple root detection), Equity Multiple, Cash-on-Cash, DSCR, LTV, and exit capitalization.
4. **Hotel Development & Renovation Studio**: Phased construction budgets (land, hard/soft costs, FF&E, contingency), draw schedules, ramp-up curves, and delay sensitivity.
5. **Portfolio Capital Allocation Optimizer**: Constrained optimization allocating available capital across candidate projects while respecting debt covenants, leverage limits, and excluding restricted cash.
6. **Due Diligence & Risk Register**: Configurable multi-disciplinary checklist (Corporate, Financial, Legal, Environmental, Property Condition, Cyber) with blocker status.
7. **Investment Committee Workflow**: Formal decision memoranda cryptographically bound to frozen financial models, multi-party approvals, and conditions precedent.
8. **Transaction Milestone Tracker & Handover**: Formal closing verification that gates submission to Phase 16 Onboarding and Phase 15 Production Assurance.
9. **Asset Management & Actual vs Underwritten**: Post-closing performance tracking comparing forecast vs budget vs actual.

### 4. Implementation Invariants
- **Decision Support Only**: Phase 21 provides decision support; it never executes bank transfers, signs purchase agreements, or issues securities.
- **Valuation Disclosure**: Valuations are strictly labeled `INTERNAL_INDICATIVE_VALUATION` and must never claim RICS Red Book or IFRS 13 certified appraisal status without qualified third-party sign-off.
- **Fail Closed**: Incomplete due diligence, unverified ownership, or drifted financial models block Investment Committee submission.
