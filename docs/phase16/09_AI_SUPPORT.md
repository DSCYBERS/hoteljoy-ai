# Phase 16: AI Support Copilot Architecture & Bounded Diagnosis

## Bounded Assistant Design
The AI Support Copilot assists support engineers by performing rapid log correlation, anomaly identification, and runbook matching without autonomous write authority.

```mermaid
sequenceDiagram
    participant Case as Support Case
    participant Copilot as AI Support Copilot
    participant Tools as Read-Only Diagnostic Tools
    participant Runbooks as Runbook Catalog
    participant SRE as Human Support Engineer

    Case->>Copilot: Case Created / Updated
    Copilot->>Tools: Query Latency, Error Logs, DLQ State (Read-Only)
    Tools-->>Copilot: Diagnostic Evidence Payload
    Copilot->>Runbooks: Match Root Cause against Runbooks
    Runbooks-->>Copilot: Candidate Runbook (Risk Level L1/L2)
    Copilot->>SRE: Present Diagnosis Summary & Draft Proposed Remediation
    Note over SRE: SRE reviews & approves before execution
```

## Strictly Prohibited AI Capabilities
- No direct execution of database mutations.
- No direct dispatch of payment commands.
- No automated publishing of public status pages without human review.
- All AI responses must cite cryptographic hashes or log traces from diagnostic tool runs.
