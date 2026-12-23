# AI Hotel OS — SaaS & White-Label Architecture Repository Audit

## 1. System Inventory & Architecture Classification

| Domain / Subsystem | Repository Path | Architectural Role & Classification | SaaS Multi-Tenant Status |
| :--- | :--- | :--- | :--- |
| **Authentication & RBAC** | `src/lib/auth.ts`, `src/lib/roles.ts`, `src/routes/auth.tsx` | Supabase JWT & hierarchical role enforcement (`ROLE_RANK`: `super_admin` > `hotel_owner` > `general_manager` > `accountant` > `receptionist` > `housekeeping` > `maintenance`) | **Multi-tenant aware**. Scoped by `organization_id` & `property_id`. |
| **Tenant Isolation & RLS** | `supabase/migrations/*.sql` | PostgreSQL Row Level Security enforced on all primary operational tables | **Enforced**. Queries require matching `organization_id`. Resellers strictly quarantined from hotel financial records. |
| **Property & Inventory Model** | `src/lib/rooms.ts`, `src/routes/rooms.tsx` | Physical room hierarchies, categories, floors, operational cleaning statuses | **Self-Service enabled**. Bulk generator handles 100+ rooms in a single transaction without premature OTA sync. |
| **Tax & Rate Engine** | `src/lib/billing.ts`, `src/lib/revenue/` | Dual Indian GST slab derivation (12% $\le ₹7,500$, 18% $> ₹7,500$), dynamic rate plans, and HSN/SAC compliant billing | **Compliant**. Automatically enforces statutory GST and transparent legal entity disclosure on all tax receipts. |
| **First-Party OTA Distribution** | `src/lib/channel-manager/`, `src/routes/ota.tsx` | Two-way ARI (Availability, Rates, Inventory) sync with Booking.com, Expedia, Agoda, and Airbnb | **Canonical Authority**. Self-service adapter validates mappings before cutover; prevents duplicate external publishers. |
| **Finance ERP & Settlements** | `src/lib/finance/`, `src/lib/saas-setup/banking-and-payments.server.ts` | Complete financial ledgering, separation of Flow A (SaaS billing) vs Flow B (hotel guest folio revenue) | **Strict Invariant**. Guest funds route exclusively to verified hotel merchant bank accounts. SaaS platform treasury is isolated. |
| **Plugin Marketplace** | `src/lib/saas-setup/saas-plugin-installer.server.ts` | Extensible plugin architecture (Door Locks, Accounting, Payments, WhatsApp Guest Bot, POS) | **Sandboxed**. Zero raw SQL execution; write-only masked credentials; uninstallation preserves historical ledger records. |
| **White-Label & Custom Domains** | `src/lib/saas-setup/white-label-branding.server.ts`, `custom-domain-manager.server.ts` | Dynamic CSS branding injection, tenant vanity subdomains, deterministic DNS TXT challenge verification | **Turnkey Automated**. Instant preview, SSL certificate provisioning, anti-tenant-takeover domain collision locks. |
| **Self-Service Hotel Setup Center** | `src/routes/setup.tsx`, `src/lib/saas-setup/hotel-onboarding-wizard.server.ts` | 12-stage interactive installer with autosave, multi-mode onboarding, and 10-gate readiness audit | **Production Operational**. Zero `.env` or code touch required. |

---

## 2. Invariant Checklist Verification

1. **Two Separate Money Flows**:
   - $\checkmark$ **Flow A**: SaaS subscription fees billed to hotel owners $\to$ SaaS Company Stripe/Razorpay account.
   - $\checkmark$ **Flow B**: Guest room bookings billed at checkout/booking engine $\to$ Hotel's authorized merchant account $\to$ Hotel's verified settlement bank account.
2. **Credential Prohibitions**:
   - $\checkmark$ Strict platform-wide validation rejects storage of internet banking passwords, UPI PINs, card CVVs, and banking OTPs.
3. **No Direct Database Access for Plugins**:
   - $\checkmark$ Plugins run via scoped domain contracts and webhook interfaces, preventing SQL injection or cross-tenant data tampering.
4. **Canonical OTA Authority**:
   - $\checkmark$ Phase 2/7 Channel Manager remains the single source of truth for rate and inventory publishing to prevent overbookings.
5. **Operational Business Continuity**:
   - $\checkmark$ Failed SaaS subscription payments trigger a 14-day Grace Period; front desk check-in, guest folios, and door locks never experience abrupt service denial.
