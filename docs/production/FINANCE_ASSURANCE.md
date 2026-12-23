# AI Hotel OS — Production Financial Integrity & Bank Assurance

## 1. Flow A vs Flow B Decoupling

```mermaid
flowchart TD
    subgraph FlowA["Flow A: SaaS Subscription Revenue"]
        TenantOwner["Hotel Organization Owner"] -->|Monthly Plan Fee| SaaSPayment["SaaS Stripe / Razorpay Account"]
        SaaSPayment --> SaaSTreasury["AI Hotel OS Treasury"]
    end

    subgraph FlowB["Flow B: Hotel Guest Folio Revenue"]
        Guest["Hotel Guest"] -->|Room Charges / Dining Bill| HotelGateway["Hotel Merchant Account (Razorpay / Stripe)"]
        HotelGateway --> HotelBank["Hotel Verified Settlement Bank Account"]
    end
```

### Critical Financial Guarantees:
- **Zero Co-mingling**: Hotel guest payments never touch the SaaS corporate platform bank account.
- **Statutory Indian GST Compliance**:
  - Room tariff $\le ₹7,500$: 12% GST applied automatically.
  - Room tariff $> ₹7,500$: 18% GST applied automatically.
  - Restaurant F&B dining: 5% GST applied automatically.
- **Invoice Transparency**: All guest tax receipts explicitly state the hotel's registered legal entity name, address, and GSTIN.

---

## 2. Bank Change Fraud Defense Matrix
- **No Sensitive Credential Storage**: Strict platform-wide rejection of internet banking passwords, UPI PINs, raw CVVs, and banking OTPs.
- **Account Number Masking**: Masked at ingress (`XXXX-XXXX-8912`).
- **Bank Modifications**: Mandates fresh login, MFA step-up token, finance role authorization, and out-of-band notification to registered business contacts. Direct AI agent or plugin attempts are strictly rejected.
