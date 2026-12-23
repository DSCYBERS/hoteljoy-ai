# AI Hotel OS — Payments & Banking Architecture

## 1. Flow A vs Flow B Financial Invariant

A fundamental architectural invariant of AI Hotel OS is the strict separation between SaaS subscription billing and guest room folio revenue:

```mermaid
flowchart TD
    subgraph FlowA["Flow A: SaaS Platform Revenue"]
        TenantOwner["Hotel Organization Owner"] -->|Subscription Fee| SaaSGtwy["SaaS Platform Stripe/Razorpay"]
        SaaSGtwy -->|Payout| SaaSTreasury["AI Hotel OS Corporate Treasury"]
    end

    subgraph FlowB["Flow B: Hotel Guest Folio Revenue"]
        HotelGuest["Hotel Guest"] -->|Room Booking / F&B Bill| HotelGtwy["Hotel Authorized Merchant Gateway (Razorpay/Stripe)"]
        HotelGtwy -->|Direct Settlement| HotelBank["Hotel Verified Bank Account (Flow B Bank Profile)"]
    end
```

### Architectural Guarantees:
1. **Zero Co-mingling of Funds**: Guest payments never flow through the SaaS company's bank accounts or merchant IDs.
2. **Direct Payout Settlement**: The hotel connects its own merchant gateway credentials (`key_id`, masked `key_secret`). Settlements flow directly from the acquiring bank to the hotel's registered business bank account.
3. **Transparent Tax Invoicing**: Invoices issued to guests for room stays, dining, and spa services carry the hotel's legal entity GSTIN and registered trade address, not AI Hotel OS's details.

---

## 2. Prohibited Sensitive Financial Credentials

To eliminate security liabilities and comply with PCI-DSS & RBI guidelines, AI Hotel OS strictly prohibits the collection or storage of:
- Internet banking passwords
- Mobile banking MPINs / UPI PINs
- Card CVV / CVC numbers
- Raw SMS or Email OTPs (One-Time Passwords)

Any attempt to submit sensitive banking secrets via the API or onboarding wizard triggers an immediate validation failure and audit log alert.
