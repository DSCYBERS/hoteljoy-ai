# Phase 19: Agent Observability & Emergency Control Tower
## Telemetry, Audit Evidence & Multi-Tier Kill Switches

### 1. Operations Telemetry

The Agent Operations Center captures full-fidelity metrics across all active hotel agents:
- Run latency (p50, p95, p99).
- Total input/output token expenditure.
- Tool invocation success vs error rates.
- Security rejection counters (unauthorized scopes, BOLA attempts).
- Pending human approval queue age.
- Model provider availability and error spikes.

---

### 2. Multi-Level Kill Switch Hierarchy

To prevent runaway agent execution or damage from compromised publisher updates, administrators can trigger immediate circuit breakers across six granular scopes:

| Kill Switch Scope | Impact | Reversible? |
| :--- | :--- | :--- |
| **GLOBAL_RUNTIME** | Halts all agent executions platform-wide. | Yes (Super-Admin only) |
| **TENANT** | Suspends all agents operating within a specific hotel group. | Yes (Hotel Admin / Super-Admin) |
| **PROPERTY** | Suspends all agents on a single hotel property. | Yes (General Manager) |
| **AGENT_TYPE** | Suspends all versions of a specific agent across all properties. | Yes (Publisher / Admin) |
| **AGENT_VERSION** | Halts a specific buggy or unverified version. | Yes |
| **TOOL** | Disables a single compromised or failing tool endpoint globally. | Yes |

When a kill switch fires:
- In-flight steps are safely persisted.
- New tool calls and scheduled triggers are rejected with `AGENT_SUSPENDED`.
- PMS, Front Desk, and core hotel services remain 100% operational.
