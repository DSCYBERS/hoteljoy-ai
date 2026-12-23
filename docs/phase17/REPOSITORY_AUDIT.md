# Phase 17: Commercial Architecture & Repository Audit
## Baseline Inspection & Existing Capability Audit

### 1. Executive Summary
Phase 17 builds the enterprise B2B commercial operating system for selling AI Hotel OS to hotel owners, management groups, boutique chains, and independent properties worldwide.
Unlike generic CRM software, Phase 17 is a domain-specific hospitality growth platform with strict legal outreach governance (CAN-SPAM, UK ICO, India TRAI), capability truth enforcement tied to Phase 15 production assurance, exact CPQ pricing calculations, e-signature verification, and an idempotent handoff bridge into Phase 16 SAGA tenant provisioning.

### 2. Repository Capability Classification
| Domain / Module | Existing Repository State | Classification | Phase 17 Architecture Role |
| :--- | :--- | :--- | :--- |
| **Guest CRM (`src/lib/crm.functions.ts`)** | Hotel-level guest segmentation & marketing | `FUNCTIONAL_UNVERIFIED` | Separate: Phase 17 is B2B Sales CRM; does NOT mix B2C guest data. |
| **SaaS Billing & Subscriptions (Phase 5/16)** | Stripe billing, tier entitlements | `PRODUCTION_VERIFIED` | Reused: Phase 17 CPQ feeds subscription terms into billing catalog. |
| **Partner Integration Registry (Phase 8)** | Tech integration ecosystem | `PRODUCTION_VERIFIED` | Reused: Distinguishes commercial partners from tech adapters. |
| **Phase 15 Production Assurance** | Test suites, gate tokens, release authority | `PRODUCTION_VERIFIED` | Reused: Truth registry directly references Phase 15 release gate tokens. |
| **Phase 16 Tenant Provisioning SAGA** | 13-state distributed provisioning orchestrator | `PRODUCTION_VERIFIED` | Reused: Target of Phase 17 closed-won sales activation handoff. |
| **Phase 16 Property Capability Readiness** | 13 capabilities across 11 readiness states | `PRODUCTION_VERIFIED` | Reused: Governs property go-live readiness post-handoff. |
| **Commercial Account & Market Registry** | Absent prior to Phase 17 | `ABSENT` | **Implemented in Phase 17 (P0)**. |
| **CPQ & Deal Desk Engine** | Absent prior to Phase 17 | `ABSENT` | **Implemented in Phase 17 (P0)**. |
| **Contract Lifecycle & Signatures** | Absent prior to Phase 17 | `ABSENT` | **Implemented in Phase 17 (P0)**. |
| **Commercial Partner & Reseller Network** | Absent prior to Phase 17 | `ABSENT` | **Implemented in Phase 17 (P1)**. |
| **Outreach Compliance (CAN-SPAM, ICO, TRAI)**| Absent prior to Phase 17 | `ABSENT` | **Implemented in Phase 17 (P0)**. |

### 3. Clear System Boundaries & Invariants
1. **Never Invent Data:** Market intelligence, room counts, websites, and contacts must be backed by verifiable sources or marked `UNVERIFIED`.
2. **Never Sell Unverified Capabilities:** Product capability claims must reflect Phase 15 release truth (`PRODUCTION_VERIFIED`, `PILOT_AVAILABLE`, `REQUIRES_DEVELOPMENT`, `PROVIDER_APPROVAL_REQUIRED`).
3. **No Direct Production Activation:** Sales reps and AI agents cannot provision live hotel databases or publish live OTA inventory. Production enablement is strictly gated by Phase 15/16.
4. **Lawful Outreach Only:** Finding a public email does NOT establish legal marketing consent. All outreach evaluates jurisdiction and channel policies before delivery.
5. **Separation of Financial Metrics:** Contracted ARR, Pipeline Value, Billed Revenue, and Cash Collected are tracked independently and never conflated.
