# Phase 5: Central Guest CRM & Privacy Governance

## 1. CRM Architecture & Identity Resolution

The Central Guest CRM unifies guest profiles across stays while respecting jurisdictional privacy mandates (DPDP 2025, GDPR, CCPA).

```mermaid
graph TD
    Booking[Guest Reservation] --> Resolve{Identity Resolver}
    Resolve -->|Match Phone/Email + ID| Existing[Unified Guest Profile]
    Resolve -->|No Prior Match| New[New Verified Guest Record]

    Existing --> Stays[Stay & Folio History]
    Existing --> Prefs[Room & Dining Preferences]
    Existing --> Consent[(DPDP Consent Receipts & Opt-Ins)]
    Existing --> Privacy[Privacy Controls: Export / Erasure]
```

---

## 2. Privacy & Data Governance Rules (DPDP 2025)

1. **Separation of Operational vs. Marketing Data**:
   - Operational data (contact details required for reservation confirmation, digital check-in keycards, and invoices) is lawful processing under contract performance.
   - Marketing communications (email newsletters, promotional offers, SMS deals) strictly require explicit, affirmative opt-in consent receipts.

2. **OTA Guest Contact Isolation**:
   - Contact details transmitted by OTAs (Booking.com, Expedia, Agoda) must **never** be automatically enrolled into marketing campaigns without independent, direct guest consent given to the hotel.

3. **Data Subject Rights**:
   - **Right to Access & Data Export**: Guests can request a machine-readable JSON/PDF export of all stored personal data.
   - **Right to Erasure / Deletion Review**: Guests can request profile deletion. Operational financial records (invoices, GST logs) are retained under statutory financial compliance laws, while marketing profiles and preference histories are redacted.
