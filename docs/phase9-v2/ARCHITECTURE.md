# Phase 9 V2 — Architecture Overview
## Enterprise Cognitive Hotel Intelligence, Digital Twin 2.0 & Autonomous Operations

### 1. Executive Mission
Phase 9 V2 expands AI HOTEL OS into an enterprise-grade Cognitive Hotel Intelligence platform. It provides a versioned, continuously reconciled Digital Twin 2.0, branching counterfactual simulations, CP-SAT-style constraint optimization for staff and resource scheduling, an 11-agent multi-agent coordinator with typed tools, an operational risk radar, and an autonomous control plane enforcing risk-tiered human approvals and emergency isolation.

```mermaid
flowchart TD
    subgraph Canonical Hotel OS (Phases 1-8)
        PMS["PMS Core & Reservations (Phase 1)"]
        OTA["Channel Manager & Distribution (Phase 2)"]
        REV["Revenue Command Center (Phase 3)"]
        OPS["Operations: Front Desk, Housekeeping & POS (Phase 4)"]
        COMM["Commerce & Multi-Property SaaS (Phase 5)"]
        FABRIC["Integration Fabric & Hardware Gateway (Phase 8)"]
    end

    subgraph Phase 9 V2 Cognitive Control Plane
        PROJ["Verified Event Projection Engine (Version Sequencing)"]
        TWIN2["Digital Twin 2.0 (Derived & Reconciled Operational State)"]
        SIMLAB["Simulation Lab V2 (Branching Counterfactuals A/B/C)"]
        FORECAST["Predictive Intelligence Engine (Multi-Horizon 1d/7d/30d)"]
        CP_OPT["Constraint Optimization Engine (Hard/Soft Rules)"]
        RADAR["Operational Risk Radar (Anomaly & SLA Detection)"]
        AGENTS["Hotel Multi-Agent Coordinator (11 Specialized Agents)"]
        MEMORY["Operational Decision Memory (Audited Evidence)"]
        POLICY2["Autonomy Control Plane V2 (Risk Tiers & Approvals)"]
        APPROVAL["Human Approval Workspace (Two-Person Rule & Revalidation)"]
        EVAL["Model Evaluation Lab (NIST AI RMF & OWASP LLM Guard)"]
        PORTFOLIO["Portfolio Intelligence (Multi-Property Isolation)"]
    end

    PMS & OTA & REV & OPS & COMM & FABRIC -->|Domain Events| PROJ
    PROJ --> TWIN2
    TWIN2 --> SIMLAB
    TWIN2 --> FORECAST
    TWIN2 --> RADAR
    FORECAST & TWIN2 --> CP_OPT
    CP_OPT & RADAR --> AGENTS
    AGENTS --> MEMORY
    AGENTS --> POLICY2
    POLICY2 -->|Limited Policy Execution| OPS
    POLICY2 -->|High/Critical Risk| APPROVAL
    APPROVAL -->|Validated Execution| OPS & PMS
    AGENTS & EVAL --> EVAL
    TWIN2 --> PORTFOLIO
```

### 2. Foundational Invariants
1. **Never a Competing Source of Truth:** The Digital Twin 2.0 is strictly a derived, reproducible representation. Canonical databases in Phases 1–8 remain the sole authorities for reservations, inventory, guest folios, and physical room assignments.
2. **Deterministic Precedence:** Mathematical constraint satisfaction (OR-Tools / CP-SAT patterns) always precedes generative AI models for staff scheduling, task allocation, and capacity planning.
3. **Branching Simulation Isolation:** Simulations run on immutable snapshot branches without write access to production database connections.
4. **Separation of Autonomy & Risk:** Autonomy modes (`OBSERVE_ONLY`, `RECOMMEND_ONLY`, `DRAFT_ONLY`, `APPROVAL_REQUIRED`, `LIMITED_POLICY_EXECUTION`, `DISABLED`) and action risk classifications (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) are evaluated independently.
5. **Two-Person Rule & Self-Approval Prohibition:** An agent or user proposing an operational change cannot approve their own proposal.
6. **Graceful Degradation:** When AI models, network connectors, or background workers fail, core hotel operations continue uninterrupted through canonical manual workflows.
