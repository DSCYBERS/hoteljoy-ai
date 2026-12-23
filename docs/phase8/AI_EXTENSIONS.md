# Phase 8 — AI Agent Marketplace & Safety Framework
## Model Disclosures, Tool Permissions, Prompt Injection Defense & Human-in-the-Loop Gates

### 1. AI Extension Declaration Model

Each third-party AI agent extension submitted to the marketplace must declare:
- **Base Model Provider**: e.g., Google Gemini 1.5 Pro, Claude 3.5 Sonnet, OpenAI GPT-4o.
- **Processing Jurisdiction**: Explicit cloud region for LLM inference (e.g., `EU_DATA_BOUNDARY`, `US_REGION`).
- **Tool Whitelist**: Only approved platform tools can be invoked.
- **Human Approval Requirements**: Sensitive actions (publishing rate changes, cancelling active bookings, issuing refunds) require authorized human operator approval before execution.

### 2. Guardrails & Safety Invariants

- **Prompt Injection Defense**: All external inputs (guest reviews, incoming WhatsApp messages) are sanitized through a prompt injection firewall prior to LLM processing.
- **Tenant Scope Enforcement**: Tool invocations are hard-scoped to the calling tenant's property ID. Any attempt to pass or infer a foreign property ID is rejected by the API Gateway.
- **Deterministic Action Logging**: All tool invocations and AI reasoning traces are logged in the append-only audit stream.
