# Phase 16 V2: Operations Security, Threat Modeling & NIST SP 800-207

## Zero-Trust Architecture (NIST SP 800-207)
- **Zero Standing Privilege**: No engineer possesses static admin database or cluster access.
- **Micro-Segmentation**: Tenant database schemas are strictly partitioned with Row-Level Security (RLS).
- **Ephemeral Credentials**: JIT access tokens expire automatically (max 240 minutes).
- **Continuous Evaluation**: Access tokens are re-validated upon every sensitive resource inspection.

## Threat Model & Mitigations
- **Cross-Tenant Fleet Exfiltration**: Mitigated via mandatory tenant ID context checking in all domain services and SQL queries.
- **AI Prompt Injection in Support Tickets**: Mitigated via deterministic sanitization and extraction of structured diagnostic parameters.
- **Forged Remediation Risk Class**: Mitigated via server-side runbook catalog verification.
