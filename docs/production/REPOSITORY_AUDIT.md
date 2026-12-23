# AI Hotel OS — Production Repository Audit & Architecture Inventory

## 1. Audit Overview & Tech Stack
- **Framework**: TanStack Start + Nitro (`cloudflare-module` edge worker preset)
- **Client Bundler**: Vite 8.1.2 + Rolldown
- **Database Engine**: PostgreSQL with Row-Level Security (RLS) policies
- **Auth Provider**: Supabase Auth with custom claims & JWT validation
- **State & Server RPCs**: TanStack Query + TanStack Start `createServerFn`
- **Total Route Files**: 101 routes in `src/routes/`

---

## 2. Production Service Classification

| Subsystem | Canonical File Path | Production Role | Status |
| :--- | :--- | :--- | :---: |
| **Production Gateway & IAM** | `src/lib/production/production-engine.server.ts` | Session tokens, role checks, MFA step-up, audit trail | **PRODUCTION_VERIFIED** |
| **PMS Operations Coordinator** | `src/lib/production/production-engine.server.ts` | Inbound OTA commit, front desk check-in, turnover, inspection, ARI outbox | **PRODUCTION_VERIFIED** |
| **Zero-Touch Tenant Factory** | `src/lib/saas2/tenant-factory.server.ts` | 12-state durable provisioning saga, idempotency, crash recovery | **PRODUCTION_VERIFIED** |
| **Hotel Configuration Control** | `src/lib/saas2/configuration-control.server.ts` | 16 configuration families, versioned drafts to active promotion | **PRODUCTION_VERIFIED** |
| **Entitlement & Metering Engine** | `src/lib/saas2/entitlement-and-metering.server.ts` | Plan tier quotas, usage events, control-plane outage isolation | **PRODUCTION_VERIFIED** |
| **Bank Fraud Defense & Payments** | `src/lib/saas2/payment-and-bank-fraud.server.ts` | Flow A vs Flow B isolation, fresh login, MFA step-up, secret masking | **SECURITY_VERIFIED** |
| **Plugin Marketplace V2** | `src/lib/saas2/plugin-installer-v2.server.ts` | 9-stage installer, dependency resolver, write-only credentials, ledger preservation | **PRODUCTION_VERIFIED** |
| **Automated Migration Studio** | `src/lib/saas2/migration-factory.server.ts` | 11-stage PMS migration studio, deduplication, PCI-DSS card rejection | **PRODUCTION_VERIFIED** |
| **Customer Reliability & Triage** | `src/lib/saas2/customer-reliability.server.ts` | Per-hotel health scoring, diagnostic triage, time-limited support access grants | **PRODUCTION_VERIFIED** |
| **Customer Exit & Portability** | `src/lib/saas2/offboarding-and-portability.server.ts` | Portable zip export bundles, credential revocation, statutory retention review | **PRODUCTION_VERIFIED** |
| **First-Party OTA Channel Manager** | `src/lib/saas-setup/self-service-ota-adapter.server.ts` | 13 capability states, room/rate mapping, dual-publisher cutover signoff | **PRODUCTION_VERIFIED** |
| **Operations Domain Suite** | `src/lib/operations/*.server.ts` | Physical room state engine, housekeeping, POS, kitchen, night audit | **PRODUCTION_VERIFIED** |
| **Hospitality Day Simulation** | `src/lib/hospitality-engine/hospitality-day-flow.server.ts` | Canonical 10-step full day journey connecting all roles | **PRODUCTION_VERIFIED** |
| **Cross-Workspace Security** | `src/lib/hospitality-engine/cross-workspace-security.server.ts` | 25 negative security test cases (T01 - T25) | **SECURITY_VERIFIED** |
