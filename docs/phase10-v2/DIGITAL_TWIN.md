# SMART BUILDING DIGITAL TWIN 3.0 SPECIFICATION

### 1. Multi-Dimensional Digital Twin Overview
Digital Twin 3.0 provides an in-memory, continuously reconciled representation of the hotel's physical infrastructure:
- **Spatial Topology**: Floor plans, rooms, thermal zones, solar aspect (North/South/East/West exposure).
- **Thermodynamic Model**: Heat transfer coefficients (U-values), thermal capacitance of building envelope, solar heat gain coefficients (SHGC), and internal thermal load (occupancy + equipment).
- **Mechanical State**: Operating status of chillers, boilers, pumps, AHUs, fan coil units, and economizer dampers.
- **Electrical & Resource Flow**: Real-time electrical power, thermal BTU flow, domestic water consumption, and natural gas volume.
- **PMS Operational Context**: Room occupancy status (OCCUPIED, VACANT_CLEAN, VACANT_DIRTY, RESERVED_ARRIVING_TODAY), guest VIP status, and guest temperature preferences.

### 2. Digital Twin State Engine
The state engine updates synchronously upon receiving valid telemetry batches:
- Computes estimated room cooling load: $Q_{load} = Q_{envelope} + Q_{solar} + Q_{internal}$.
- Evaluates Thermal Inertia Time Constant $\tau$ for each zone to predict temperature drift during setback periods.
- Propagates equipment faults: If an AHU reports a supply fan trip, all downstream VAV zones immediately flag `SERVICE_DEGRADED` status in the twin.

### 3. Forward Simulation Capability
The Digital Twin exposes an isolated forward-simulation method `simulateFutureTrajectory(zoneId, horizonHours, controlStrategy)`:
- Computes projected zone temperatures, energy consumption, and peak kW demand under varying weather forecasts.
- Evaluates cost-optimal pre-cooling schedules to shift load away from peak utility tariff windows ($0.38/kWh on-peak vs $0.09/kWh off-peak).
