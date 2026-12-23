# CONTINUOUS COMMISSIONING ENGINE (CX) SPECIFICATION

### 1. The Continuous Commissioning Imperative
Traditional building commissioning occurs once during construction or every 3–5 years, resulting in severe performance degradation over time (typically 10–20% energy drift).
The Continuous Commissioning Engine analyzes telemetry in real-time to detect operational faults.

### 2. Automated Fault Detection & Diagnostic (AFDD) Rules

#### Rule Cx-01: Simultaneous Heating and Cooling
- **Condition**: Heating hot water valve $> 15\%$ OPEN while Chilled water cooling valve $> 15\%$ OPEN simultaneously in the same air handling unit or fan coil unit for $> 10$ continuous minutes.
- **Severity**: HIGH.
- **Estimated Waste**: $\Delta Q = \dot{m} \cdot C_p \cdot |T_{heat} - T_{cool}|$. Triggers immediate work order.

#### Rule Cx-02: Stuck Economizer Outdoor Air Damper
- **Condition**: Commanded damper position is 0% (closed), but measured mixed air temperature tracks ambient air temperature instead of return air temperature during extreme weather ($T_{outdoor} > 32^\circ\text{C}$).
- **Severity**: CRITICAL. Indicates mechanical linkage disconnect or frozen actuator.

#### Rule Cx-03: Sensor Calibration Drift
- **Condition**: Two co-located temperature sensors in the same zone diverge by $> 2.0^\circ\text{C}$ over a 48-hour moving average.
- **Severity**: MEDIUM. Flags sensor for field recalibration.

#### Rule Cx-04: Unauthorized Manual Override Lockout
- **Condition**: A thermostat or BMS point is manually locked in continuous MAX COOL or continuous 100% FAN for $> 24$ hours without an active engineering override ticket.
- **Severity**: MEDIUM. Alerts operations team to reset to scheduled auto-mode.

#### Rule Cx-05: Chiller Short-Cycling
- **Condition**: Chiller compressor starts more than 6 times per hour.
- **Severity**: CRITICAL. Prevents severe compressor motor burnout and starter stress.
