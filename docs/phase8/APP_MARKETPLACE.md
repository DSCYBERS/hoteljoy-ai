# Phase 8 — Hospitality App Marketplace
## Directory, Consent-Driven Installation, Entitlements & Revocation

### 1. App Directory Categories

The marketplace exposes verified applications grouped by domain:
- **Accounting & ERP**: SAP, QuickBooks, Oracle NetSuite, Xero integration connectors.
- **Payments & Terminals**: Stripe, Adyen, Worldline, regional payment gateway drivers.
- **Guest Messaging**: WhatsApp Business, Twilio SMS, WeChat Concierge.
- **Revenue Intelligence**: RMS sync, pricing advisory, corporate RFP tools.
- **Restaurant & POS Operations**: Kitchen display links, delivery aggregator adapters.
- **Door Locks & Access Control**: Assa Abloy, Salto, Dormakaba mobile keys.
- **Housekeeping & Maintenance**: Turn-down optimization, preventive facility alerts.
- **Hotel AI Extensions**: Natural language concierges, revenue agents, automated shift summaries.

### 2. Tenant Installation Workflow

```mermaid
sequenceDiagram
    autonumber
    actor HotelAdmin as Hotel Administrator
    participant Portal as Marketplace UI
    participant GW as Integration Gateway
    participant Consent as Consent Registry
    participant TokenSvr as OAuth Auth Server
    participant Partner as Partner App

    HotelAdmin->>Portal: Browse & Select "OmniChannel Revenue Insights"
    Portal->>HotelAdmin: Display Capabilities, Developer, Pricing & Scopes
    HotelAdmin->>Portal: Confirm Properties & Grant Scopes
    Portal->>Consent: Check Organization Entitlements & Regional Policy
    Consent->>TokenSvr: Register AppInstallation (Scoped to Selected Properties)
    TokenSvr->>Partner: Issue Initial Authorization Code / Scoped Credentials
    Partner->>GW: Request Data with Bearer Token
    GW->>Consent: Validate Token Audience & Scopes
    GW-->>Partner: Return Sanitized Property & Aggregated Reservation Data
```

### 3. Permission Expansion Safeguards

- If an application releases an updated version requesting **additional scopes** (e.g. adding `guest:profile:read`), the platform flags the update as `CONSENT_REQUIRED`.
- Existing installations continue operating on approved scopes; new scopes remain ungranted until a hotel administrator explicitly provides fresh consent.
- Silent permission escalation is prohibited.

### 4. Immediate Revocation Mechanics

When a hotel uninstalls or revokes an application:
1. All access and refresh tokens linked to that `AppInstallation` are revoked immediately.
2. Webhook subscriptions are deactivated.
3. Inbound API requests using the app's tokens receive `HTTP 401 Unauthorized`.
4. Immutable audit trail logs the revocation event with timestamp, user ID, and reason.
