# AI Hotel OS — Production Integration & Plugin Marketplace Security

## 1. Sandboxed Integration Architecture
Third-party plugins (Smart Locks, Accounting ERPs, WhatsApp Concierge, POS) operate under strict capability boundaries:

- **Scoped Permissions**: Each plugin requests explicit permissions (e.g. `locks:write`, `invoices:read`). Unrequested capabilities are blocked.
- **Write-Only Secrets**: API secrets provided by the hotel are stored write-only with tokenized references (`sec_ref_SALTO_SMART_LOCKS_9912`) and masked display in admin panels.
- **Zero Raw Database Access**: Plugins communicate strictly through signed webhook payloads and scoped domain APIs. Direct PostgreSQL access is prohibited.

---

## 2. Safe Uninstallation & Data Preservation
- **Immediate Credential Revocation**: Upon uninstallation, API keys and webhook tokens are invalidated immediately (`maskedSecretRef: "REVOKED"`).
- **Statutory Audit Preservation**: Historical door lock access records, guest messaging histories, and accounting vouchers remain intact in the hotel database to satisfy legal and tax compliance obligations.
