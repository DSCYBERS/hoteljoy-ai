# Phase 16: Zero-Trust Just-In-Time (JIT) Support Access

## Principles of Ephemeral Support Access
1. **No Standing Access**: Platform operators, developers, and support engineers do not have blanket production credentials to tenant hotel data.
2. **Explicit Justification**: Every JIT grant requires an active, verified support case ID and a specific technical reason.
3. **Dual Authorization (Two-Person Rule)**: High-privilege access grants require sign-off from an authorized customer security officer or internal SRE supervisor.
4. **Time-Bounding**: Grants automatically expire (default: 60 minutes, max: 240 minutes).
5. **Strict Audit Trail**: Every database query, API invocation, or screen inspection conducted under a JIT grant is recorded with timestamp, operator ID, and IP address in `fleet_support_access_audits`.

## Prohibited Support Actions
- Support engineers are strictly prohibited from issuing financial refunds, modifying room pricing, unlocking guest rooms, or deleting customer databases.
