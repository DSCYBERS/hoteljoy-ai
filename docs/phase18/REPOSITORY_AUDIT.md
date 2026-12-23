# Phase 18: Repository Audit & Technical Baseline
## Platform Extensibility, Integration Foundations & Boundaries

### 1. Executive Summary
Phase 18 expands AI Hotel OS into an enterprise hospitality technology marketplace and developer platform. It empowers hotel operators to discover, evaluate, install, configure, and safely uninstall third-party and first-party applications without requiring custom engineering deployments for each hotel.

### 2. Reuse Matrix of Existing Repository Capabilities
| Subsystem / Phase | Existing Location | Baseline State | Phase 18 Relationship & Responsibility |
| :--- | :--- | :--- | :--- |
| **First-Party OTA Channel Manager (Phase 2)** | `src/lib/ota/` | `PRODUCTION_VERIFIED` | **Strict Non-Negotiable Boundary:** Marketplace apps are legally and technically prohibited from acting as competing OTA inventory publishers. Phase 2 retains absolute authority over Booking.com, Expedia, Agoda, Airbnb, etc. |
| **API Gateway & OAuth Foundations (Phase 8)** | `src/lib/marketplace/` | `PRODUCTION_VERIFIED` | **Reused Authoritative Engine:** Phase 8 OAuth token issuing, public API endpoints, and webhook signing remain authoritative. Phase 18 orchestrates catalog discovery, app lifecycle, developer orgs, and installation consent around them. |
| **Production Assurance & Release Gates (Phase 15)**| `src/lib/assurance-v2/` | `PRODUCTION_VERIFIED` | **Reused Gate Authority:** App compatibility and capability claims reference Phase 15 release tokens before allowing production installation. |
| **Tenant Lifecycle & SAGA Provisioning (Phase 16)**| `src/lib/fleet-v2/` | `PRODUCTION_VERIFIED` | **Reused Tenant Boundary:** Installs are bound to verified tenant organizations and property scopes provisioned by Phase 16. |
| **Commercial Billing & Subscriptions (Phase 16/17)**| `src/lib/commercial/` | `PRODUCTION_VERIFIED` | **Reused Billing Catalog:** Marketplace paid subscriptions tie into platform billing; customer charges are separated from developer payout subledgers. |
| **App Marketplace Catalog & Review Studio** | `docs/phase18/` | `ABSENT` | **Implemented in Phase 18 (P0).** |
| **App Installation 17-State SAGA** | `src/lib/ecosystem/` | `ABSENT` | **Implemented in Phase 18 (P0).** |
| **Secure Extension UI Runtime (Restricted Iframes)**| `src/lib/ecosystem/` | `ABSENT` | **Implemented in Phase 18 (P1).** |
| **Partner Revenue Share & Settlement Subledger** | `src/lib/ecosystem/` | `ABSENT` | **Implemented in Phase 18 (P1).** |

### 3. Absolute Prohibitions for Marketplace Applications
1. **No Direct Database Writes:** Apps cannot access canonical PostgreSQL schemas directly.
2. **No Arbitrary Third-Party JavaScript Execution:** Apps cannot run scripts inside privileged hotel admin pages. All UI extensions run in sandboxed iframes on isolated origins with strict CSP and schema-validated postMessage bridges.
3. **No Unrestricted Generic Admin Scopes:** No `full_admin` or wildcard scopes. Grants are tenant-, property-, resource-, and action-scoped.
4. **No Inventory Hijacking:** Third-party apps cannot publish ARI to external OTA distribution networks.
