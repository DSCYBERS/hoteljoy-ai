# Phase 12: Unified Omnichannel Messaging Hub

### Scope
Enables seamless two-way communication between guests and hotel staff across:
- In-App Guest Portal Messaging
- Official WhatsApp Business API
- Transactional SMS (via verified provider)
- Email notifications

### Security & Operational Rules
1. **Webhook Signature Verification:** All incoming webhook messages from messaging providers (WhatsApp, Twilio, SendGrid) MUST validate HMAC-SHA256 signatures before processing.
2. **Staff Notes vs Guest Messages:** Internal staff notes are strictly segregated from guest-visible conversations.
3. **Departmental Routing & SLA Escalation:** Messages are routed to Front Desk, Concierge, Housekeeping, or F&B based on intent, with automated SLA escalation if unanswered within 10 minutes.
4. **Consent & Quiet Hours:** Transactional status updates are sent based on active reservation status; marketing communications strictly adhere to explicit opt-in and quiet hour restrictions (22:00 to 08:00 local hotel time).
