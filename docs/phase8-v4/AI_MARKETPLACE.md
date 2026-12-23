# Phase 8 V4 — AI Agent Marketplace & Safety Framework
## Model Registry, Tool Whitelists, Execution Budgets & Human Approval Gates

### 1. AI Agent Extension Declaration Schema

Third-party AI extensions must declare:
- `appId`: Developer application reference.
- `llmProvider`: Foundation model provider (e.g. `GEMINI_PRO`, `CLAUDE_SONNET`).
- `dataProcessingRegion`: Sovereign boundary (`EU`, `US`, `APAC`).
- `allowedTools`: Strict list of callable platform tools.
- `sensitiveTools`: Actions requiring human approval (e.g. `update_room_rates`, `cancel_reservation`, `issue_refund`).
- `executionBudget`: Maximum step count (default: 5) and execution timeout (default: 15s).

### 2. Prompt Injection Defense

All natural language inputs (such as incoming guest chat messages or reviews) are passed through the Prompt Injection Firewall. Injections attempting to override system prompts or bypass tool permissions are neutralized and logged.
