# DETERMINISTIC DEVICE COMMAND SAFETY KERNEL (S0 TO S4) SPECIFICATION

### 1. Safety Kernel Philosophy
Every physical actuation command targeted at physical building hardware must pass through the **Deterministic Device Command Safety Kernel**.
The Safety Kernel is an invariant, non-overridable gate that evaluates both Cloud proposals and Edge executions.

### 2. Risk Classification Matrix
| Class | Name | Scope / Devices | Approval Requirement | Execution Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **S0** | **Read-Only** | Sensor telemetry, meter registers, state queries | Autonomous AI (None) | Direct non-intrusive read |
| **S1** | **Low-Impact Non-Critical** | Hallway lighting presets, vacant room eco-setback (+/- 1.5°C), guest room shading | Autonomous AI (Pre-authorized) | Automated dispatch within safe envelope |
| **S2** | **Supervised Room/Zone Control** | Occupied room thermostat adjustments, VAV minimum airflow adjustments | AI Proposal with Human Audit Trail | Logged dispatch, 5-min cancellation window |
| **S3** | **High-Impact Central Plant** | Chiller supply temp reset, boiler staging, main AHU VFD speed, pump speed | **Two-Person Rule** (Chief Engineer + General Manager approval) | Mandatory dual digital signature |
| **S4** | **Prohibited Life Safety** | Fire alarm panels, smoke exhaust dampers, stairwell pressurization, emergency egress doors, elevator motor controllers | **STRICTLY PROHIBITED** | **Permanent Hardware/Software Lockout**. Rejection code: `SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED` |

### 3. Hard Clamps & Rate-of-Change Limiters
- **Thermostat Absolute Bounds**: Clamped strictly between **18.0°C (64.4°F)** and **28.0°C (82.4°F)**. Any setpoint command proposing $<18.0^\circ\text{C}$ is clamped to $18.0^\circ\text{C}$; proposing $>28.0^\circ\text{C}$ is clamped to $28.0^\circ\text{C}$.
- **Rate-of-Change Limiter**: Maximum allowable rate of temperature change is **1.5°C per hour**. A jump from 21.0°C to 26.0°C is automatically stepped over 3.33 hours.
- **Minimum Dwell Time**: A minimum dwell time of 15 minutes between opposing heating and cooling commands to prevent compressor short-cycling.

### 4. Cryptographic Nonces, Time-to-Live (TTL) & Emergency Pause
- **Monotonic Nonces**: Every command proposal contains a monotonically increasing sequence counter per device. Replayed nonces are rejected.
- **Time-to-Live (TTL)**: All commands carry a 5-minute TTL (`300 seconds`). If an Edge Gateway experiences WAN reconnection, any queued command older than 5 minutes is purged.
- **Cloud Emergency Pause**: A global or property-level `EMERGENCY_ACTUATION_HALT` switch stops all automated actuations instantly. Existing devices remain at their current local setpoints.
- **Readback Verification**: Within 60 seconds of dispatching a setpoint command, the safety kernel reads back telemetry from the actuator. If the physical reading has not changed, an `ACTUATION_MISMATCH_ALARM` is triggered.
