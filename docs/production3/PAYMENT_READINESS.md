# AI Hotel OS — White-Label Production 3.0: Payment & Merchant Settlement Readiness

## 1. Dual Payment Plane Architecture
```mermaid
flowchart TD
    subgraph SAAS_BILLING["A. SaaS Subscription Billing"]
        SUB_CUST["Hotel / Reseller Account"]
        SUB_GW["Stripe / Merchant Master Gateway"]
        SUB_CUST -->|"Monthly Plan Fee"| SUB_GW
        SUB_GW -->|"Settles to"| PLATFORM["Platform Bank Account"]
    end

    subgraph HOTEL_PAYMENTS["B. Hotel Guest Payments & Folios"]
        GUEST["Hotel Booking Guest"]
        HOTEL_GW["Connected Gateway (Razorpay / Stripe)"]
        GUEST -->|"Room Deposit / Folio Balance"| HOTEL_GW
        HOTEL_GW -->|"Direct Settlement"| HOTEL_BANK["Hotel Legal Entity Settlement Account"]
    end
```

## 2. Security & Compliance Mandates
- **No Card PII / CVV Storage**: We never store, inspect, or process raw credit card numbers or CVV codes. All payments use hosted tokenization or secure payment links.
- **Strict Separation**: Guest room charges settle directly into the hotel's verified merchant bank account (`SBIN0001824`). The SaaS platform control plane never acts as an unapproved middleman for guest folios.
- **Reseller Redaction**: White-label resellers cannot view settlement bank account numbers or initiate refunds on hotel merchant gateways.
