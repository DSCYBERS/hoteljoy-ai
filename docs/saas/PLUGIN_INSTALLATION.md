# AI Hotel OS — Plugin Marketplace & Extensibility Architecture

## 1. Sandboxed Plugin Architecture

The AI Hotel OS Plugin Marketplace enables hotels to connect specialized third-party hardware, messaging networks, and enterprise ERP systems without compromising database integrity or cross-tenant privacy.

### Certified Hospitality Plugins:
| Plugin Identifier | Category | Integration Role | Scoped Permissions |
| :--- | :--- | :--- | :--- |
| `salto-smart-locks` | Hardware / IoT | Generates mobile guest keys and audit trails for door access | `locks:read`, `locks:write`, `access_logs:write` |
| `whatsapp-guest-concierge` | Messaging | Automated booking confirmations, room service menus, and guest AI chat | `messages:read`, `messages:send`, `guest_profile:read` |
| `tally-prime-bridge` | Accounting ERP | Real-time journal entry posting for daily sales and GST ledgers | `invoices:read`, `ledgers:read`, `tax:read` |
| `razorpay-pos-terminal` | Hardware / Payments | Countertop payment terminal integration for physical credit/debit card taps | `payments:create`, `payments:refund` |
| `assur-channel-optimizer` | AI / Distribution | Real-time rate parity scanning and competitor intelligence | `rates:read`, `analytics:read` |

---

## 2. Invariants & Security Guardrails

1. **Zero Direct Database Access**: Plugins never receive direct PostgreSQL connection strings, raw SQL query capabilities, or file system access.
2. **Write-Only Secret Storage**: Plugin API secrets are stored write-only with deterministic tokenized references (e.g., `sec_ref_KEY_SECRET_8921`) and masked display in the administrative UI.
3. **Data Preservation on Uninstall**: Uninstalling a plugin revokes its operational credentials and API tokens immediately, but **strictly preserves historical ledger records, door access logs, and financial vouchers** to satisfy statutory audit mandates.
