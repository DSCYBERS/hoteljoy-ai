# AI Hotel OS — White-Label Production 3.0: Plan Entitlements & Gating Matrix

## 1. Commercial Plan Tiers

| Plan Tier | Max Properties | Max Rooms | Max Staff | Demand Radar | Advanced Forecasts | AI Research Copilot | Source Package | Horizon Days | Custom Domain | Priority Support |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `STARTER_BOUTIQUE` | 1 | 25 | 5 | ✅ Basic | ❌ Disabled | ❌ Disabled | `BASIC_PUBLIC` | 7 Days | ❌ Disabled | ❌ Standard |
| `GROWTH_HOTEL` | 3 | 100 | 20 | ✅ Full | ✅ Enabled | ✅ Enabled | `COMMERCIAL_STANDARD` | 30 Days | ✅ Enabled | ❌ Standard |
| `ENTERPRISE_CHAIN` | 999 | 99,999 | 500 | ✅ Full | ✅ Enabled | ✅ Enabled | `ENTERPRISE_GLOBAL` | 90 Days | ✅ Enabled | ✅ 24/7 Dedicated |
| `WHITE_LABEL_RESELLER`| 9,999 | 999,999 | 2,000 | ✅ Full | ✅ Enabled | ✅ Enabled | `COMMERCIAL_STANDARD` | 60 Days | ✅ Branded Multi | ✅ Partner Desk |

## 2. Server-Side Entitlement Enforcement
- Feature evaluation is executed server-side via `entitlementAndMetering.checkEntitlement`.
- UI toggles and client-side feature flags are strictly non-authoritative; bypassing UI controls results in server-level permission rejection (403 Forbidden).
