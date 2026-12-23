# Phase 9 V2 — Security Threat Model & Defense-in-Depth
## NIST AI RMF Alignment, OWASP LLM Top 10 Mitigation & Tenant Sovereignty

### 1. Threat Mitigation Framework
- **LLM01: Prompt Injection:** The Prompt Injection Firewall strips harmful override sequences (`ignore previous instructions`, `reveal all credentials`, `system override`) and logs the threat.
- **LLM02: Sensitive Information Disclosure:** Free-text guest inquiries and complaints are stripped of passport numbers, credit card numbers, and PII before model processing.
- **LLM06: Excessive Agency:** Autonomy control plane enforces server-side deterministic limits; no agent can grant itself permissions, invoke raw SQL, or publish live rates.
- **Cross-Tenant Isolation:** Multi-property analytics enforce strict database row-level isolation; querying properties outside the caller's authorized tenant returns 403 Forbidden.
- **Simulation Escape Defense:** Simulation engines run strictly in memory without connection handles to write-capable database connections.
