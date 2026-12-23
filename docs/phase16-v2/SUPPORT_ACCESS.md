# Phase 16 V2: Zero-Trust Support Sessions 2.0 & Break-Glass Governance

## Session Authorization Requirements
Every privileged support session requires:
1. `PURPOSE_BOUND`: Specific, documented technical reason.
2. `CASE_BOUND`: Valid, active enterprise support case number.
3. `TENANT_SCOPED` & `PROPERTY_SCOPED`: Strict containment to requesting customer.
4. `TIME_LIMITED`: Max 240 minutes with hard server-side expiration.
5. `CUSTOMER_APPROVED`: Sensitive operations require explicit customer administrator signature.
6. `AUDITED`: Every single HTTP request and database read is immutably logged.

## Break-Glass Emergency Mode
- Restricted to Severity 1 critical incidents where customer admin is unreachable.
- Triggers immediate executive security notification and 24-hour mandatory post-mortem audit.
- Session automatically expires in 30 minutes.
- Prohibited roles remain strictly enforced even under break-glass.
