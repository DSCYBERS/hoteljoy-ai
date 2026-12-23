# AI Hotel OS — SaaS 2.0 Entitlement Model, Plans & Metering

## 1. Commercial Plan Tiers & Entitlements

| Plan Identifier | Target Tier | Max Properties | Max Rooms | Staff Seats | Plugins | AI Credits | OTA Allowed | Custom Domain | Priority Support |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `STARTER_BOUTIQUE` | Bed & Breakfasts & Small Inns | 1 | 25 | 5 | 2 | 500 | $\times$ | $\times$ | $\times$ |
| `GROWTH_HOTEL` | Boutique Hotels & Resorts | 3 | 100 | 20 | 10 | 2,500 | $\checkmark$ | $\checkmark$ | $\times$ |
| `ENTERPRISE_CHAIN` | Hotel Groups & Multi-Property Chains | 999 | 99,999 | 500 | 99 | 20,000 | $\checkmark$ | $\checkmark$ | $\checkmark$ |
| `WHITE_LABEL_RESELLER` | Agency & Reseller Partners | 9,999 | 999,999 | 2,000 | 99 | 50,000 | $\checkmark$ | $\checkmark$ | $\checkmark$ |

---

## 2. Server-Side Entitlement Checks
- **Enforcement Boundary**: Entitlements are validated server-side on every mutative request (e.g. adding rooms, adding staff, connecting OTA channels, provisioning custom domains).
- **Client Flags are UI Hints Only**: Client-side feature toggles never replace server authorization checks.

---

## 3. Idempotent Usage Metering
- **Meter Schema**: `eventId`, `idempotencyKey`, `organizationId`, `meterCode`, `unit`, `quantity`, `source`, `billingPeriod`, `isTestTraffic`, `timestamp`.
- **Duplicate Protection**: Multiple deliveries of the same usage event (same `idempotencyKey`) do not inflate billable quantities.
- **Test Traffic Filtering**: Events flagged with `isTestTraffic: true` are recorded in audit logs but excluded from billable usage sums.
