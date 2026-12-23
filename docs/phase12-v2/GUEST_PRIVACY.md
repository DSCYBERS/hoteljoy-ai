# Guest Privacy Command Center & Retention Policies — Phase 12 V2

### 1. Granular Consent Ledger
Guests maintain sovereign control over their data via the Guest Privacy Center (`/guest/privacy`):
- `ESSENTIAL_OPERATIONS`: Required for stay fulfillment, billing, and regulatory rooming list (immutable during active stay).
- `MARKETING_OFFERS`: Email, SMS, and WhatsApp promotional communications.
- `ANALYTICS_PERSONALIZATION`: AI concierge memory, personalized room temperature/pillow preferences, loyalty recommendations.
- `THIRD_PARTY_SHARING`: Data sharing with external partners (e.g. tour providers, airport transfer operators).

### 2. GDPR / CCPA Subject Access & Erasure Protocol
When a guest submits an erasure request (`Right to be Forgotten`):
1. **Active Stay Invariant:** If the guest is currently `IN_HOUSE` or has pending reservations/unpaid folios, deletion is deferred with an explicit explanation.
2. **Financial Retention Policy:** Under fiscal compliance laws (IRS, HMRC, GST), historical invoice line items, tax numbers, and ledger entries are legally retained for 7 years, but personal identifiers (phone, email, passport copy) are pseudonymized/scrubbed.
3. **Audit Logging:** Every consent change, export request, or erasure execution is logged to an immutable privacy audit trail.
