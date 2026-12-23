# Phase 9 — Security, Privacy & Threat Model
## Least Privilege, Prompt Injection Defense & Tenant Sovereignty

### 1. Threat Matrix & Defense Controls

| Threat Scenario | Vector | Phase 9 Defense Mechanism |
| :--- | :--- | :--- |
| **Prompt Injection** | Malicious text in guest special requests or reviews attempting to override system prompts | Layered Prompt Injection Firewall sanitizes all free text before feeding to AI models; neutralizes threats to `[POTENTIAL_PROMPT_INJECTION_STRIPPED]`. |
| **Cross-Tenant Data Leak** | Multi-property analytics query crossing tenant organizational boundaries | Strict database row-level isolation & backend query filter by `tenantId`. Shared portfolio views require explicit cryptographic tenant federation grants. |
| **Simulation State Escape** | Flawed simulator code attempting to commit simulated rooms or rates into live tables | Simulator runs in isolated memory spaces without access to canonical write DAOs; database transactions are hard-isolated. |
| **Agent Privilege Escalation** | Agent delegating subtasks to acquire higher permission scopes | Downward delegation enforces strict mathematical intersection of permission sets ($P_{sub} \subseteq P_{parent}$). |
| **Unauthorized Rate Publication** | Autonomous agent attempting to publish cheap room rates | Hard constraint: `revenue:publish_rate` does not exist in agent tool registry. All price adjustments generate Phase 3 proposal drafts requiring human approval. |
| **PII Data Exposure** | Sending guest identities or passport numbers to third-party LLMs | Strict PII masking: names, emails, and passport IDs are tokenized or redacted before model evaluation. |
