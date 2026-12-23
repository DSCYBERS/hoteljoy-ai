# Phase 9 — Release Readiness & Rollout Modes
## Operational Staging, Rollback Plans & Disaster Recovery

### 1. Property Rollout Modes
Properties transition through progressive operational stages:
1. **`DISABLED`**: Intelligence features disabled; zero background projections.
2. **`READ_ONLY`**: Digital Twin observes and projects state; recommendations disabled.
3. **`SIMULATION`**: What-If Simulator accessible to authorized operators for training and planning.
4. **`SHADOW`**: Predictive engines and agents generate proposals internally; compared against human decisions with zero live execution.
5. **`APPROVAL_REQUIRED`**: Full predictive alerts active; all proposals require explicit human supervisor sign-off before canonical execution.
6. **`POLICY_AUTOMATED`**: Whitelisted low-risk Level 3 operations execute automatically within strictly configured volume and budget limits.

### 2. Degraded State & Recovery Runbook
- **Projection Desynchronization:** If twin event lag exceeds 120 seconds, status switches to `STALE`. Autonomous execution halts. Operators trigger `rebuildFromCanonical()` via dashboard.
- **AI Model Outage:** If external LLM API fails, rule-based deterministic heuristics take over; core PMS check-ins, room cleaning, and billing continue without interruption.
- **Rollback Procedure:** Immediate invocation of `globalOperationsCenter.triggerEmergencyStop()` resets all autonomous loops back to `READ_ONLY` mode within 100 milliseconds.
