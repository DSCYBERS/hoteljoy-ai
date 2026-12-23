# API Contracts & Type Definitions — Phase 12 V2

### 1. Core Endpoints
- `POST /api/v2/guest/claim`: Claim reservation via confirmation code and verification factors or one-time invite token.
- `GET /api/v2/guest/journey`: Retrieve live journey projection and event timeline for authenticated guest.
- `POST /api/v2/guest/delegation/invite`: Issue companion or family member room access invitation.
- `POST /api/v2/guest/delegation/revoke`: Revoke companion access grant (instant key cancellation).
- `GET /api/v2/guest/arrival/readiness`: Real-time room readiness and risk score for pending arrivals.
- `POST /api/v2/guest/services/quote`: Generate itemized, expiring service quote with exact minor-unit price and tax.
- `POST /api/v2/guest/services/confirm`: Confirm service quote; post order to POS/KDS and room folio.
- `POST /api/v2/guest/concierge/message`: Send prompt to AI Concierge Network; receives conversational response or action confirmation card.
- `POST /api/v2/guest/concierge/confirm-action`: Confirm pending AI-proposed order or request.
- `POST /api/v2/guest/checkout/precheck`: Validate room folio, pending orders, and check readiness for express checkout.
- `POST /api/v2/guest/checkout/settle`: Settle remaining balance, execute canonical PMS checkout, and revoke keys.
- `POST /api/v2/guest/privacy/consent`: Update marketing, analytics, and third-party data sharing consents.
- `POST /api/v2/guest/privacy/erasure`: Submit GDPR/CCPA right to erasure request.
