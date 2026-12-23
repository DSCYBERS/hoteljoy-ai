# Phase 19: System Architecture & Topology
## Global Hospitality AI Agent Marketplace & Enterprise Automation Studio

### 1. High-Level System Architecture

Phase 19 introduces a governed execution and authoring fabric that interfaces between hotel operators, external developers, language models, and canonical Hotel OS domain services:

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   HOTEL & DEVELOPER INTERFACES                              │
│  Agent Creator Studio  ·  Visual Workflow Builder  ·  Agent Marketplace  ·  Approval Center │
└──────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                               │
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                               PHASE 19 AGENT CONTROL PLANE                                  │
│  ┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────────────────┐  │
│  │   Agent Studio &      │   │  Workflow DSL Graph   │   │     Adversarial Eval Lab      │  │
│  │   Manifest Registry   │   │  Validation & Compile │   │   Security & Risk Profiling   │  │
│  └───────────────────────┘   └───────────────────────┘   └───────────────────────────────┘  │
│  ┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────────────────┐  │
│  │ Model Gateway & Cost  │   │  Durable Execution &  │   │   Approval Snapshot Binding   │  │
│  │ Provider Routing      │   │  Checkpoint Engine    │   │   Resource Re-validation      │  │
│  └───────────────────────┘   └───────────────────────┘   └───────────────────────────────┘  │
└──────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                               │
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                            SERVER-SIDE TOOL AUTHORIZATION GATEWAY                           │
│  Tenant Isolation (BOLA) · Property Scope (BOPLA) · Role RBAC · Data Classes · Risk Tier     │
└──────────────────────────────────────────────┬──────────────────────────────────────────────┘
                                               │
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                           CANONICAL HOTEL OS DOMAIN SERVICES                                │
│   Phase 1 PMS  ·  Phase 4 Ops  ·  Phase 11 Finance  ·  Phase 12 Guest  ·  Phase 13 Workforce│
│   ---------------------------------------------------------------------------------------   │
│   RESTRICTED / ISOLATED: Phase 2 First-Party Channel Manager (NO THIRD-PARTY AGENT WRITES)  │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 2. Major Architecture Subsystems (19.1–19.18)

1. **19.1 Agent Creator Studio**: Configures agent identity, purpose, instructions, model parameters, and property constraints.
2. **19.2 Visual Workflow Builder**: Graph canvas specifying triggers, canonical reads, conditions, AI reasoning nodes, and approval gates.
3. **19.3 Agent Template Library**: Pre-vetted, safe starting templates for Housekeeping, Maintenance, Front Desk, and Management Briefings.
4. **19.4 AI Agent Marketplace**: Enterprise catalog of verified, versioned first-party and third-party agents with permissions breakdowns.
5. **19.5 Secure Tool Registry**: Typed domain capabilities with explicit input/output schemas, rate limits, and risk tiers.
6. **19.6 Multi-Agent Orchestration**: Supervised delegation between specialist agents with strict depth bounds and privilege reduction.
7. **19.7 Durable Workflow Runtime**: Checkpointed step execution with deterministic state recovery and reconciliation of unknown outcomes.
8. **19.8 Human Approval Center**: Action proposal inbox with cryptographic payload digests, resource versions, and expiry windows.
9. **19.9 Agent Memory & Knowledge**: Scoped vector retrieval (RAG) of SOPs, menus, and manuals with strict PII boundaries.
10. **19.10 AI Model Gateway**: Multi-provider LLM routing based on risk tier, regional data sovereignty, latency, and budget ceilings.
11. **19.11 Agent Evaluation Lab**: Automated task accuracy, schema compliance, and authorization conformance test harness.
12. **19.12 Agent Security Command**: Defense against prompt injection, privilege escalation, data exfiltration, and tool abuse.
13. **19.13 Agent Operations Dashboard**: Real-time run latency, token expenditure, tool failures, and active kill switches.
14. **19.14 Hotel Automation Scheduler**: Cron and canonical domain event triggers with hotel-local timezone and DST handling.
15. **19.15 Agent Version Management**: Semantic version immutability, canary rollouts, and property-level version rollbacks.
16. **19.16 Enterprise AI Policies**: Hotel-specific rule definitions overriding model behavior and mandating human sign-offs.
17. **19.17 Developer Agent SDK**: External publishing flow integrated with Phase 18 publisher identity, MFA, and review gates.
18. **19.18 Agent Commerce & Usage**: Consumption metering, minor-unit billing reconciliation, and 80/20 partner splits.
