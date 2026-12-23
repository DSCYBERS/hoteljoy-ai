# AI Hotel OS — White-Label Production 3.0: Hotel Setup & Onboarding Workflow

## 1. Twelve-Step Customer Onboarding Pipeline

```mermaid
flowchart LR
    S1["1. Welcome & Template"] --> S2["2. Business Identity"]
    S2 --> S3["3. Property Profile"]
    S3 --> S4["4. Room Inventory"]
    S4 --> S5["5. Rates & Taxes"]
    S5 --> S6["6. Staff Invitations"]
    S6 --> S7["7. Bank Settlement"]
    S7 --> S8["8. Merchant Gateway"]
    S8 --> S9["9. OTA Channels"]
    S9 --> S10["10. Plugins & Hardware"]
    S10 --> S11["11. Branding & Domain"]
    S11 --> S12["12. Demand Intelligence & Activation"]
```

## 2. Step Implementation Highlights
- **Step 4 (Room Inventory)**: Configures room categories (e.g., Deluxe King, Executive Suites) with sellable room inventory counts (e.g. 50 or 80 rooms).
- **Step 5 (Rates & Taxes)**: Configures standard rack rates, corporate preferred tiers, and local lodging tax rates (GST 12% / 18%).
- **Step 7 & 8 (Banking & Merchant)**: Verifies legal corporate identity, IFSC/routing details, and connects Razorpay/Stripe in isolated sandbox test mode.
- **Step 10 (Plugins)**: Installs approved integrations (e.g. Salto Smart Locks) with hardware commissioning simulation.
- **Step 12 (Demand Radar & Launch)**: Automatically syncs hotel geographic coordinates, calculates venue catchments, and produces initial 30-day booking forecasts and rate proposals.
