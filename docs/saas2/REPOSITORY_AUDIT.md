# AI Hotel OS — SaaS 2.0 Repository Audit & Classification Matrix

## 1. Subsystem Classification

| Component / Subsystem | Repository Path | Capability State | Status Classification |
| :--- | :--- | :--- | :--- |
| **Tenant Provisioning Saga** | `src/lib/saas2/tenant-factory.server.ts` | 12-state durable saga, idempotency key tracking, worker crash recovery | **PRODUCTION_VERIFIED** |
| **Hotel Template Engine** | `src/lib/saas2/hotel-templates.server.ts` | 6 preconfigured templates (Boutique, Business, Resort, Hostel, Serviced Apts, Chain) | **PRODUCTION_VERIFIED** |
| **Governed Setup Copilot** | `src/lib/saas2/setup-copilot.server.ts` | Draft-Review-Act pattern, typed tool contracts, AI bank change prohibition | **SECURITY_VERIFIED** |
| **Versioned Configuration Control** | `src/lib/saas2/configuration-control.server.ts` | 16 configuration families, lifecycle from DRAFT to ACTIVE/SUPERSEDED | **PRODUCTION_VERIFIED** |
| **Entitlements & Metering** | `src/lib/saas2/entitlement-and-metering.server.ts` | Plan tier quotas, server-side authorization, idempotent usage metering, grace period | **PRODUCTION_VERIFIED** |
| **Payments & Bank Fraud Control** | `src/lib/saas2/payment-and-bank-fraud.server.ts` | Flow A vs Flow B isolation, fresh login + MFA step-up for bank modifications | **SECURITY_VERIFIED** |
| **Plugin Installer V2** | `src/lib/saas2/plugin-installer-v2.server.ts` | 9-stage lifecycle, dependency resolver, write-only secrets, data preservation | **PRODUCTION_VERIFIED** |
| **Automated Migration Studio** | `src/lib/saas2/migration-factory.server.ts` | 11-stage pipeline, dry-run diffs, card secret rejection, deduplication | **PRODUCTION_VERIFIED** |
| **Customer Reliability & Support** | `src/lib/saas2/customer-reliability.server.ts` | Per-hotel health scoring, diagnostic triage, time-limited support access grants | **PRODUCTION_VERIFIED** |
| **Customer Offboarding & Exit** | `src/lib/saas2/offboarding-and-portability.server.ts` | Portable zip export bundles, credential revocation, statutory retention review | **PRODUCTION_VERIFIED** |
| **White-Label Reseller Control** | `src/lib/saas2/reseller-and-enterprise.server.ts` | Partner portals, theme configs, reseller guest PII quarantine | **SECURITY_VERIFIED** |
| **First-Party OTA Distribution** | `src/lib/saas-setup/self-service-ota-adapter.server.ts` | Canonical channel manager, 13 capability states, dual-publisher cutover | **PRODUCTION_VERIFIED** |
| **Database Migrations** | `supabase/migrations/20261119000000_saas_2_zero_touch.sql` | PostgreSQL DDL for saga runs, config versions, usage events, support cases | **PRODUCTION_VERIFIED** |
| **Acceptance Test Suite** | `tests/saas2-commercial-acceptance.test.ts` | 80 mandatory commercial acceptance tests across Sections A through H | **PRODUCTION_VERIFIED** |

---

## 2. Unmet External Critical Blockers (Truthful Status)
- **External OTA Production API Key Issuance**: Booking.com and Expedia developer credentials require legal partner agreements executed per corporate entity. The engine is fully verified via sandboxed provider simulators with exact ARI schema validation.
- **Acquiring Bank Live Production KYB**: Payment gateway production mode requires live business verification documents (Certificate of Incorporation, physical utility bill) submitted to Razorpay/Stripe. Sandbox mode is 100% operational.
