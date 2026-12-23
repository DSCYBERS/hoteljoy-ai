# Phase 19: Agent Manifest Specification
## Versioned Contract, Execution Boundaries & Security Declarations

### 1. Agent Manifest Schema (v1.0)

Every agent version must serialize to an immutable manifest contract. Arbitrary code is strictly rejected:

```json
{
  "$schema": "https://schemas.hoteljoy.ai/v1/agent-manifest.json",
  "manifestVersion": "1.0",
  "agentId": "housekeeping-ops-assistant",
  "agentVersion": "1.0.0",
  "publisherId": "pub_hoteljoy_official",
  "displayName": "Housekeeping Operations Assistant",
  "description": "Reviews housekeeping backlog, flags delays, and drafts morning staffing briefings.",
  "businessPurpose": "Operational efficiency and room turnover visibility.",
  "supportedRegions": ["US", "EU", "APAC"],
  "supportedModules": ["pms", "housekeeping", "workforce"],
  "modelProfile": {
    "defaultModelId": "google/gemini-2.5-flash",
    "fallbackModelId": "anthropic/claude-3-5-sonnet",
    "temperature": 0.2,
    "maxTokensPerRun": 4096
  },
  "instructions": {
    "systemPrompt": "You are the Housekeeping Operations Assistant. Analyze room statuses, summarize turnaround times, and identify priority bottlenecks. Propose task prioritizations but never execute changes directly.",
    "instructionsVersion": "1.0.0"
  },
  "workflowDefinitionId": "wf_hk_briefing_v1",
  "triggerDefinitions": [
    {
      "triggerId": "trg_morning_0800",
      "type": "CRON_SCHEDULE",
      "cronExpression": "0 8 * * *",
      "timezone": "HOTEL_LOCAL"
    },
    {
      "triggerId": "trg_manual_run",
      "type": "MANUAL_INVOCATION"
    }
  ],
  "requestedTools": [
    "housekeeping.tasks.summary.read",
    "workforce.coverage.summary.read",
    "housekeeping.task_priority.propose"
  ],
  "requestedDataClasses": ["OPERATIONAL"],
  "prohibitedCapabilities": [
    "OTA_ARI_PUBLISH",
    "PAYMENT_EXECUTE",
    "FINANCE_JOURNAL_POST",
    "EMPLOYEE_WAGE_CHANGE",
    "PHYSICAL_DOOR_UNLOCK",
    "ARBITRARY_DATABASE_WRITE",
    "ARBITRARY_SHELL_EXECUTION"
  ],
  "riskTier": "R1_PROPOSAL_ONLY",
  "limits": {
    "maxToolCalls": 10,
    "maxDelegationDepth": 1,
    "maxRunDurationSeconds": 120,
    "maxMonthlySpendMinorUnits": 2500
  },
  "humanApproval": {
    "requiredForBusinessWrites": true,
    "approvalExpirationMinutes": 60,
    "authorizedRoles": ["HOTEL_GENERAL_MANAGER", "HOUSEKEEPING_SUPERVISOR"]
  },
  "audit": {
    "recordToolCalls": true,
    "recordSourceReferences": true,
    "recordPolicyEvaluations": true,
    "retentionDays": 90
  }
}
```

---

### 2. Immutability Invariant
Once an agent version (e.g., `housekeeping-ops-assistant:1.0.0`) is validated and approved, its manifest cannot be altered in-place.
Any modification to:
- System instructions
- Requested tools
- Model parameters
- Workflow definition
requires minting a new semantic version (e.g., `1.1.0`), re-running evaluation lab tests, and completing security review sign-off.
