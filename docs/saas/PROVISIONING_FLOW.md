# AI Hotel OS — Self-Service Tenant Provisioning Flow

## 1. Overview & Operational Pipeline

Tenant provisioning in AI Hotel OS is entirely automated, eliminating manual database creation, `.env` file editing, or developer intervention.

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Hotel Owner / Reseller
    participant Cloudflare as Cloudflare Edge (WAF & Turnstile)
    participant SetupUI as Setup Center (/setup)
    participant ControlPlane as SaaS Control Plane
    participant DB as Multi-Tenant PostgreSQL
    participant Gateways as Payment & Bank Gateways

    Owner->>Cloudflare: Access /setup (Bot Challenge & TLS 1.3)
    Cloudflare->>SetupUI: Render 12-Stage Installer
    Owner->>SetupUI: Select Onboarding Mode & Input Entity Details
    SetupUI->>ControlPlane: Autosave Draft (hotel_onboarding_drafts)
    ControlPlane->>DB: Persist Draft State & Enforce Organization Isolation
    Owner->>SetupUI: Configure Bank Settlement & Merchant API Keys
    SetupUI->>ControlPlane: Verify Banking Details (Flow B Isolation)
    ControlPlane->>Gateways: Validate Merchant Account Credentials
    Owner->>SetupUI: Execute Readiness Audit
    SetupUI->>ControlPlane: Evaluate 10 Activation Gates
    ControlPlane-->>SetupUI: Return Activation Verdict (FULL / RESTRICTED)
    SetupUI->>Owner: Present Workspace Access & Active Booking Engine URL
```

---

## 2. Onboarding Modes

| Mode | Target Customer | Workflow Specialization |
| :--- | :--- | :--- |
| `GUIDED_SELF_SERVICE` | Independent Boutique Hotels & Bed & Breakfasts | Linear wizard with inline help, default tax presets, and sample room inventories. |
| `ASSISTED_ONBOARDING` | Mid-Scale Hotels & Franchise Operators | Enables collaborative draft editing between General Manager and Account Implementation Specialist. |
| `ENTERPRISE_GROUP` | Multi-Property Hotel Chains & Management Companies | Portfolio setup supporting shared rate plans, centralized corporate accounting, and multi-property staff rosters. |

---

## 3. Real-Time Draft State Machine

All setup progress is stored in `saas_onboarding_drafts`:
- **Autosave Reliability**: Every step submission saves state immediately; owners can resume from any browser or device without losing input.
- **Dynamic Requirement Derivation**: System calculates missing prerequisite items dynamically, clearly signaling incomplete steps with amber indicator badges.
