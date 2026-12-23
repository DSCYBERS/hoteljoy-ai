# Phase 19: Privacy Engineering & Memory Governance
## Data Minimization, Ephemeral Contexts & Compliance Guardrails

### 1. Memory Tier Separation

To prevent cross-conversation data leakage and comply with global privacy regulations (GDPR, CCPA), memory is partitioned into four distinct tiers:

1. **RUN_STATE (Ephemeral)**:
   - Holds the intermediate variables for a single execution run.
   - Discarded or sealed upon run completion.
2. **SHORT_LIVED_CONTEXT (Session)**:
   - Maintains chat history within an active user session in Agent Studio.
   - Cleared automatically after 24 hours of inactivity.
3. **APPROVED_HOTEL_KNOWLEDGE (Persistent)**:
   - Indexed SOPs and manuals. Accessible to all authorized agents for that property.
4. **AUDIT_EVIDENCE (Immutable Long-Term)**:
   - Execution hashes, tool call parameters, and human approval timestamps.
   - Retained for regulatory audits (e.g. 90 days to 7 years) with guest PII masked.

---

### 2. Privacy Invariants

- **No Cross-Tenant Memory**: Agents never share context or learned weights between different hotel organizations.
- **Guest PII Scrubbing**: Guest phone numbers, email addresses, and passport numbers are redacted prior to logging.
- **Right to Erasure (GDPR Art. 17)**: When a guest requests data erasure, historical agent execution logs replace guest references with anonymous pseudonyms.
