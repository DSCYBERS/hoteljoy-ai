# Guest Identity Trust Graph Specification — Phase 12 V2

### 1. Identity Graph Topology
The Guest Identity Graph unifies fragmented hospitality personas across stays, portals, loyalty programs, and enterprise corporate travel accounts.

#### Node Types
- `GUEST_PORTAL_ACCOUNT`: User account registered on the guest portal (email/phone verified, WebAuthn/Passkey enabled).
- `CRM_GUEST_PROFILE`: Hotel-wide historical profile containing stay records, preferences, VIP markers, lifetime spend.
- `PRIMARY_BOOKER`: The verified party holding the legal contract for the reservation.
- `ACCOMPANYING_GUEST`: Guests sharing the room/suite who hold authorized digital keys or service ordering rights.
- `CORPORATE_TRAVELER`: Business guest traveling under corporate negotiate rate with billing routed to company credit line.
- `GROUP_ORGANIZER`: Coordinator of wedding/event blocks with authority to distribute room shares and manage invites.
- `AUTHORIZED_PAYER`: Third-party payer (company, patron) authorizing charges to a specified card/folio allowance without room occupancy.

### 2. Edge Permissions & Scope Model
Delegation relationships are modeled as directed edges with time-bounded, revocable permission scopes:
- `VIEW_RESERVATION`: View stay dates, hotel amenities, itinerary.
- `REQUEST_KEY`: Request and download mobile digital keys for assigned rooms.
- `ORDER_SERVICES`: Place dining, spa, and amenity orders billed to personal card or pre-authorized room folio.
- `VIEW_FOLIO`: Inspect pending line items on the stay folio.
- `SETTLE_FOLIO`: Authorize payment or checkout settlement.
- `INVITE_COMPANION`: Distribute accompanying guest invitations up to the room capacity limit.

### 3. Verification States
- `UNVERIFIED`: Anonymous claimant; no PII or folio access allowed.
- `CHALLENGE_PENDING`: OTP or document link dispatched; pending user response.
- `VERIFIED`: Identity verified via cryptographic token, authenticated session, or confirmed government ID.
- `SUSPENDED`: Fraud alert, chargeback dispute, or security block triggered.
