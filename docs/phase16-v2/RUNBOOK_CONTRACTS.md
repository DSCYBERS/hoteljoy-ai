# Phase 16 V2: Typed Recovery Runbook Contracts & Risk Taxonomy

## Risk Taxonomy (R0 to R4)

| Risk Class | Label | Authorization | Blast Radius Limit | Examples |
|---|---|---|---|---|
| **R0** | READ_ONLY | Autonomous | Read-only | Health probe, log inspection, cert expiration check |
| **R1** | LOW_RISK_PREAPPROVED | Autonomous with Rate Limits | Single Pod / Cache Key | Restart isolated worker pod, flush stale Redis nonce cache |
| **R2** | HUMAN_APPROVAL | Single SRE Supervisor | Single Property / Connector | Reset tripped circuit breaker, re-poll quarantined queue |
| **R3** | MULTI_APPROVAL | Two-Person Rule (SRE + Customer) | Regional / Tenant Wide | Regional edge failover, reprocess historical settlement batch |
| **R4** | STRICTLY_PROHIBITED | Unconditionally Banned | N/A | Autonomous guest refunds, live rate overwrites, lock unlock |

## Runbook Contract Schema
Every registered runbook implements:
- `runbookId`, `version`, `riskClass`, `allowedServices`, `parametersSchema`.
- `preconditions()`: Evaluates dependencies before invocation.
- `execute()`: Deterministic, bounded remediation logic.
- `postconditions()`: Verifies system health and business invariants after execution.
- `rollback()`: Idempotent reversal logic.
