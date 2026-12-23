# AI Hotel OS — Phase 12 V2 Architecture Specification
## Global Guest Super App, AI Concierge Network & Intelligent Hospitality Experience

### 1. Executive Overview & Core Mission
Phase 12 V2 elevates AI Hotel OS from a digital check-in web application into an institutional-grade, zero-trust **Guest Experience Operating System (Guest OS)**. It bridges hotel guests directly with property operations—without compromising staff authority, bypassing front desk regulatory requirements, or creating duplicate ledger/PMS records.

```
+---------------------------------------------------------------------------------------------------+
|                                 GUEST SUPER APP / PWA INTERFACE                                    |
|   - Identity Trust Graph & Authentication (Magic Link / WebAuthn / Passkey / Scoped Session)      |
|   - Live Guest Journey Timeline & Event Stream                                                    |
|   - Digital Access Center (NFC / Bluetooth / Offline Fallback / Room Reassignment Trust)          |
|   - Multi-Department Service Commerce & Expiring Quotes                                          |
|   - Multi-Agent AI Concierge Network (Arrival, Dining, Support, Recovery, Checkout Assistants)     |
|   - Omnichannel Messaging Hub (In-App, WhatsApp 24h Template Gateway, SMS)                        |
|   - Express Settlement & Zero-Discrepancy Folio Checkout                                          |
|   - Guest Privacy Command Center (GDPR / CCPA / Erasure Evaluation & Consent Ledger)              |
+---------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+---------------------------------------------------------------------------------------------------+
|                             GUEST EXPERIENCE V2 DOMAIN CONTROLLERS                                |
|   +------------------------------------+    +-------------------------------------------------+   |
|   | IdentityTrustGraphServer           |    | JourneyStateEngineServer                        |   |
|   | - Primary / Companion / Corporate  |    | - Stage derivation from business events         |   |
|   | - Delegation & Independent Revoke  |    | - Blocker identification & gate evaluation      |   |
|   +------------------------------------+    +-------------------------------------------------+   |
|   +------------------------------------+    +-------------------------------------------------+   |
|   | PredictiveArrivalReadinessServer   |    | ServiceCommerceQuoteEngineServer                |   |
|   | - Phase 9 & 10 telemetry feed      |    | - Minor-unit quotes with expiration & hold      |   |
|   | - Housekeeping & queue risk models |    | - Multi-department sequential/parallel handoff  |   |
|   +------------------------------------+    +-------------------------------------------------+   |
|   +------------------------------------+    +-------------------------------------------------+   |
|   | AIConciergeSupervisorNetwork       |    | OmnichannelRouterV2Server                       |   |
|   | - Advisory specialist sub-agents   |    | - Delivery state machine (9 distinct states)    |   |
|   | - Confirmation engine for charges  |    | - WhatsApp 24h window + approved templates      |   |
|   +------------------------------------+    +-------------------------------------------------+   |
|   +------------------------------------+    +-------------------------------------------------+   |
|   | ExpressCheckoutV2Server            |    | GuestPrivacyVaultServer                         |   |
|   | - Canonical PMS checkout sync      |    | - Retention policies & erasure verification     |   |
|   | - Immediate lock revocation        |    | - Marketing / Analytics / Essential consents    |   |
|   +------------------------------------+    +-------------------------------------------------+   |
+---------------------------------------------------------------------------------------------------+
                                                  |
                                                  v
+---------------------------------------------------------------------------------------------------+
|                               CANONICAL PLATFORM BACKING SYSTEMS                                  |
|   - PMS Core (Reservations, Rooms, Stays, Housekeeping)                                           |
|   - POS & Kitchen Engine (Orders, KOT, Menus, Modifiers)                                          |
|   - Financial ERP (General Ledger, Folios, Double-Entry Subledgers, Tax Invoices)                 |
|   - Hardware IoT & Lock Gateway (Keycards, Mobile Keys, Physical Access Encoders)                |
|   - Loyalty Ledger (Tier points, Redemption rewards, Balance reconciliation)                      |
+---------------------------------------------------------------------------------------------------+
```

### 2. Architectural Principles & Non-Negotiable Invariants
1. **Canonical System of Record:** PMS remains the single authority for stays, room status, and occupancy; Financial ERP remains the single authority for billing and money; Lock Gateway remains the single authority for physical credentials.
2. **Zero-Trust Access Control:** A confirmation code alone **never** grants access to folios, room keys, or PII. Verification requires risk-scored claim challenges, multi-factor matching, or cryptographic invitation tokens.
3. **No Advisory AI Mutation:** AI Concierge agents are strictly informational/advisory. Any financial charge, booking alteration, or room access modification requires explicit human/guest review through the Confirmation Engine.
4. **Immediate Key Revocation:** Any checkout, room move, or companion delegation revoke immediately revokes mobile digital key credentials and pushes revocation events to edge lock gateways.
5. **Exact Minor-Unit Arithmetic:** All service quotes, taxes, deposits, tips, and folio debits are calculated in integer minor currency units (cents/pence) to prevent rounding drift.
