# AI Hotel OS — White-Label Production 3.0: Role & Permission Matrix

## 1. Role Capabilities Matrix

| Workspace Role | Property Setup | PMS Folios & Check-in | Demand Overview | AI Demand Copilot | Rate Proposal Review | Rate Proposal Approval | Reseller Portal | Guest PII Access |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `super_admin` | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Admin Audited |
| `hotel_owner` | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ❌ Scoped | ✅ Full |
| `general_manager` | ✅ Edit | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ❌ Scoped | ✅ Full |
| `revenue_manager` | ❌ View Only| ❌ View Only | ✅ Full | ✅ Full | ✅ Full | ✅ Full | ❌ Scoped | ❌ Redacted |
| `receptionist` | ❌ None | ✅ Full | ❌ None | ❌ None | ❌ None | ❌ **DENIED** | ❌ None | ✅ Checked-in only |
| `housekeeping` | ❌ None | ❌ Rooms only | ❌ None | ❌ None | ❌ None | ❌ **DENIED** | ❌ None | ❌ None |
| `reseller_owner` | ❌ Managed only| ❌ **BLOCKED** | ✅ Summary | ❌ Scoped | ❌ None | ❌ **BLOCKED** | ✅ Full | ❌ **QUARANTINED** |

## 2. Invariants
- **Rate Approval Gate**: Only `revenue_manager`, `hotel_owner`, `general_manager`, and `super_admin` are permitted to execute `approveDemandRecommendationFn`.
- **Reseller Quarantine**: `reseller_owner` cannot read hotel guest PII, folios, or bank accounts under any circumstances.
