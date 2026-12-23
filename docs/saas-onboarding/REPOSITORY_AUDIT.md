# AI Hotel OS — SaaS Production & One-Click Setup Truth Audit

**Audit Timestamp:** 2026-11-19T03:46:00Z  
**Platform Version:** 22.0.0-PROD  
**Objective:** Inspect and classify existing capabilities to enable 100% self-service onboarding, multi-tenant hierarchy, white-label branding, payments, and OTA connectivity without code edits.

---

## 1. Subsystem Classification Matrix

| Subsystem | Existing Phase Foundation | Current Status | Reuse Strategy |
|---|---|---|---|
| **Auth & Identity** | Supabase Auth + Phase 13 HCM | `PRODUCTION_VERIFIED` | Reuse JWT, Supabase Session & RBAC; extend for multi-tenant organizations & resellers. |
| **Tenant Isolation** | PostgreSQL RLS + Phase 5 SaaS | `PRODUCTION_VERIFIED` | Extend `organizations` with `parent_reseller_id`, `white_label_config`, and tier entitlements. |
| **Hotel Property Model** | Phase 1 PMS + Phase 16 Fleet | `PRODUCTION_VERIFIED` | Reuse canonical `properties` table; add setup draft state machine. |
| **Room Inventory & Bulk Creator** | Phase 1 PMS + Phase 22 Handover | `PRODUCTION_VERIFIED` | Leverage bulk room allocation engine; enforce zero premature OTA publication. |
| **Rates & India GST** | Phase 2 Rates + Phase 11 Finance | `PRODUCTION_VERIFIED` | Reuse GST rate matrices (5%, 12%, 18%) with accountant review workflow. |
| **First-Party OTA Channel Manager**| Phase 2 & Phase 7 OTA Engine | `PRODUCTION_VERIFIED` | Wrap canonical Channel Manager in self-service mapping wizard with explicit provider states. |
| **Finance & Ledger** | Phase 11 & Phase 11 V2 ERP | `PRODUCTION_VERIFIED` | Strict separation: Flow A (SaaS Revenue) vs Flow B (Hotel Guest Revenue). |
| **Plugin Marketplace** | Phase 18 App Marketplace | `PRODUCTION_VERIFIED` | Reuse plugin manifest schema; implement guided OAuth & write-only secret references. |
| **Edge Compute & Cloudflare** | Cloudflare Workers & Nitro | `PRODUCTION_VERIFIED` | Leverage active Cloudflare KV, D1, Turnstile, and edge headers for zero-trust perimeter. |
| **Custom Domains & SSL** | Phase 16 Fleet Infrastructure | `SCAFFOLDED` | Build DNS CNAME/TXT verification engine and Cloudflare Custom Hostnames binding. |
| **Self-Service Setup Wizard** | Phase 16 Onboarding Factory | `SCAFFOLDED` | Implement 12-stage autosaving `/setup` wizard supporting Self-Service, Assisted, and Enterprise modes. |
| **White-Label Reseller Engine** | Phase 17 Commercial Growth | `SCAFFOLDED` | Implement reseller tenant hierarchy, custom CSS theme injection, and branded booking domains. |

---

## 2. Invariant Rules for Production SaaS
1. **Zero Customer Code / .env Editing**: No hotel operator shall ever edit `.env` or run database migrations. Everything is managed via `/setup`.
2. **Two Separate Money Flows**:
   - Flow A: Hotel $\to$ SaaS Company (subscription billing).
   - Flow B: Guest $\to$ Hotel (room charges, settled directly to hotel's approved merchant account).
   - Guest payments never touch the SaaS platform's bank account.
3. **No Fabricated External Approvals**: Bank KYC, statutory permits, and OTA provider certifications reflect real verification status and cannot be bypassed by an AI or client flag.
4. **Canonical Channel Manager Authority**: Third-party plugins or setup wizards cannot publish ARI directly; only the first-party Channel Manager holds publishing authority.
