# Phase 9 — Typed Tool Contracts
## Secure Tool Gateway Interface & Parameter Schemas

### 1. Tool Declaration Protocol
Every callable agent tool must specify:
- `toolName`: Unique identifier (e.g. `housekeeping.assign_task`).
- `requiredPermission`: Bound RBAC/scope permission.
- `autonomyTier`: Minimum autonomy level required (Level 1, 2, 3, or 4).
- `inputSchema`: Zod / JSON Schema validation object.
- `outputSchema`: Structured return payload.
- `isIdempotent`: Whether re-invocation with the same parameters produces the same side-effect.

### 2. Standard Tool Inventory
1. **`digital_twin.get_snapshot`**: Returns live operational state of a property.
2. **`simulation.run_scenario`**: Runs an isolated counterfactual simulation and returns projected impacts.
3. **`housekeeping.suggest_schedule`**: Generates a workload-balanced cleaning assignment plan.
4. **`housekeeping.assign_task`**: (Level 3 or 4) Assigns a room cleaning task to a specific on-duty staff member.
5. **`maintenance.flag_equipment`**: Creates an inspection alert or work order proposal for recurring equipment defects.
6. **`frontdesk.suggest_room_assignment`**: Recommends optimal physical room based on guest preferences and clean status.
7. **`revenue.propose_rate_adjustment`**: (Level 4) Creates a pricing proposal draft in the Phase 3 Revenue Command Center. Never publishes live.
8. **`emergency.halt_automation`**: Immediate circuit breaker tripping for operational safety.
