# AI Hotel OS — SaaS 2.0 Plugin Installer V2 & Dependency Resolver

## 1. 9-Stage Installation Lifecycle

```mermaid
flowchart LR
    A["1. Eligibility Check"] --> B["2. Permissions Review"]
    B --> C["3. Terms Acceptance"]
    C --> D["4. Provider Auth"]
    D --> E["5. Configuration"]
    E --> F["6. Connection Test"]
    F --> G["7. Approval"]
    G --> H["8. Activation"]
    H --> I["9. Health Monitoring"]
```

---

## 2. Dependency Resolver Examples

### Case 1: Salto Smart Door Locks
- **Prerequisites**: Supported lock vendor, physical smart lock commissioning flag, hardware inspection.
- **Blocker Action**: If hardware is not yet commissioned on-site, the installer pauses at Stage 1, preventing dead credential registration.

### Case 2: WhatsApp Automated Concierge
- **Prerequisites**: Verified sender ID, pre-approved WhatsApp message templates, funded message credit balance.
- **Blocker Action**: Blocks activation until sender ID is verified and budget is allocated.

---

## 3. Data Preservation Upon Uninstallation
- **Credential Revocation**: API secrets and webhook endpoints are revoked immediately upon uninstallation (`maskedSecretRef: "REVOKED"`).
- **Statutory Audit Invariant**: Historical door lock access logs, guest messaging records, and Tally Prime journal entries **are strictly preserved in the hotel database** to meet statutory tax and legal audit requirements.
