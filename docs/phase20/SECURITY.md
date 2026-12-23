# Phase 20: Global Hospitality Network Intelligence — Security Threat Model & Defense Strategy

### 1. Threat Taxonomy & Mitigations

| Threat ID | Threat Vector | Impact | Deterministic Server Defense |
| :--- | :--- | :--- | :--- |
| **THREAT-01** | Unauthorized Group Membership | Attacker queries properties across independent hotels | Server checks active cryptographic network participation contract |
| **THREAT-02** | Cross-Tenant Data Access | Malicious tenant crafts request for foreign property data | Trust Gateway enforces BOLA/BOPLA and tenant isolation boundaries |
| **THREAT-03** | Purpose Scope Escalation | Caller uses `PORTFOLIO_REPORTING` token to access PII | Purpose engine binds query fields strictly to authorized classification |
| **THREAT-04** | Small-Cohort Inference | Attacker isolates single guest/employee via fine filtering | Federated engine enforces k-anonymity ($k \ge 5$) and noise infusion |
| **THREAT-05** | Algorithmic Price Collusion | Agents share future pricing intentions between competitors | Competition compliance firewall halts and logs antitrust risk |
| **THREAT-06** | Proposal Payload Tampering | Attacker changes destination room or payment terms after sign-off | Decision engine validates `SHA256(canonicalJson(payload))` digest |
| **THREAT-07** | Resource State Drift | Property inventory sells out between approval and execution | Gateway compares `expectedVersion` against canonical live version |
| **THREAT-08** | Multi-Agent Scope Amplification | Parent agent delegates elevated scopes to sub-agent | Orchestrator restricts child scopes to `child ∩ parentApproved` |
| **THREAT-09** | Prompt Injection via Notes | Malicious text in guest/incident notes attempts jailbreak | Knowledge engine sanitizes all incoming text vectors |
| **THREAT-10** | Autonomous Financial Extraction | Network agent tries to execute GL transfer or wire refund | Tool gateway strictly designates raw cash movement as `R4_PROHIBITED` |
