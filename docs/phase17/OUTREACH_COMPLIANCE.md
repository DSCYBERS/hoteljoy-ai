# Phase 17: Outreach Compliance & Global Suppression
## Multi-Jurisdictional Marketing Regulations & Suppression Registry

### 1. Jurisdictional Policy Engine
The CRM evaluates recipient jurisdiction, channel, and subscriber type before permitting any commercial communication:

| Jurisdiction | Channel | Regulation | Requirement | Permitted Decision |
| :--- | :--- | :--- | :--- | :--- |
| **United States (`US`)** | Email | FTC CAN-SPAM Act | Valid physical postal address, clear sender ID, functional 30-day opt-out mechanism. | `PERMITTED_WITH_CONDITIONS` |
| **United Kingdom (`GB`)** | Email | UK ICO PECR (2003) | Corporate subscribers (Ltd, PLC, LLP): permitted with opt-out. Sole traders & partnerships: prior explicit consent required. | `PERMITTED` (Corp) / `CONSENT_REQUIRED` (Sole Trader) |
| **India (`IN`)** | Voice / SMS | TRAI UCC Regulations (2018) | Registered telemarketer header, scrubbed against National Do Not Call (NDNC/DND) registry, registered transactional/promotional template. | `PERMITTED_WITH_CONDITIONS` (if DND clear) / `BLOCKED` (if DND active) |
| **European Union (`EU`)** | Email | ePrivacy / GDPR | Business-to-business electronic mail requires explicit consent or narrow legitimate interest depending on national transposition. | `CONSENT_REQUIRED` or `LEGAL_REVIEW_REQUIRED` |
| **Unknown (`UNKNOWN`)** | Any | Default Safe Policy | Outreach blocked until jurisdiction and subscriber type are verified. | `BLOCKED` |

### 2. Global Suppression Registry
The engine maintains a centralized SHA-256 hashed suppression list:
```typescript
interface SuppressionRecord {
  hashedIdentifier: string; // SHA-256 of lowercase trimmed email or phone
  channel: 'EMAIL' | 'SMS' | 'PHONE' | 'ALL';
  reason: 'UNSUBSCRIBED' | 'DND_ACTIVE' | 'MARKETING_OBJECTION' | 'BOUNCE_HARD' | 'LEGAL_DELETION';
  suppressedAt: string;
}
```

### 3. Execution Guardrails
1. **Pre-flight Check:** Every message dispatch checks the suppression registry immediately before transmission. If an opt-out arrived while a campaign was queued, the send is cancelled with status `SUPPRESSED_AT_RUNTIME`.
2. **Bulk Outreach Prohibition:** Unsolicited mass emailing via arbitrary personal accounts is strictly prohibited by software guardrails.
