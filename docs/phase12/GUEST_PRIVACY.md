# Phase 12: Guest Privacy, Consent & Compliance (GDPR / CCPA)

### Principles
1. **Consent Categorization:** Explicit separation between:
   - Operational Necessity (Stay details, required regulatory identity capture, folio billing)
   - Service Preferences (Room quiet zone, high floor, feather-free pillows)
   - Marketing & Promotional Consent (Newsletter, promotional SMS/WhatsApp)
2. **Right to Withdraw & Correct:** Guests can view and update their preferences or withdraw optional marketing consent at any time directly through `/guest/preferences`.
3. **Data Minimization:** Uploaded identity evidence is restricted by role-based access control, encrypted at rest, and purged according to hotel regulatory retention policies.
4. **No Permanent Profiling in AI Memory:** AI Concierge conversation sessions are ephemeral and scoped to the active stay; sensitive ID documents and card details are strictly excluded from agent context.
