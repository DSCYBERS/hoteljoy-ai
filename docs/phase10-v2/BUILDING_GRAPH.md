# BUILDING KNOWLEDGE GRAPH SPECIFICATION

### 1. Semantic Building Ontology
The Building Knowledge Graph models physical, spatial, thermal, and electrical connections within hotel properties.
Unlike flat device tables, the graph answers complex topological queries such as:
- "Which guest rooms lose cooling if Air Handling Unit AHU-02 fails?"
- "What is the total submetered electrical load feeding Chiller Plant CP-01?"
- "Which fire dampers isolate Floor 4 West Wing?"

### 2. Node Classes
- `PROPERTY`: Top-level hotel campus / real estate asset.
- `BUILDING`: Physical structure (e.g., Main Tower, Beach Villas, Conference Center).
- `FLOOR`: Vertical spatial partition (e.g., Level 01, Level 02, Penthouse).
- `HVAC_ZONE`: Thermal boundary served by shared ducting or piping.
- `ROOM`: Physical guest room, suite, public area, kitchen, or back-of-house space.
- `EQUIPMENT`: Active mechanical/electrical machinery (AHU, Chiller, Boiler, Cooling Tower, VAV, Fan Coil Unit, Heat Pump).
- `METER`: Energy, water, gas, or thermal BTU submeter.
- `SENSOR`: Environmental sensor (Room Temp, Humidity, CO2, VOC, Occupancy PIR, Static Pressure).
- `ACTUATOR`: Controlled output point (Damper Actuator, Modulating Chilled Water Valve, Relay, Thermostat Setpoint Register).

### 3. Edge Relationships
- `LOCATED_IN`: Node is spatially situated within another node (e.g., Room 402 `LOCATED_IN` Floor 4).
- `SERVES`: Equipment or system provides thermal/air service to a space (e.g., AHU-04 `SERVES` Zone 4B).
- `FEEDS`: Electrical or fluid flow upstream-to-downstream (e.g., Main Electric Switchboard `FEEDS` Distribution Panel L4; Chiller 01 `FEEDS` Secondary Chilled Water Loop).
- `CONTROLS`: Actuator adjusts physical operation of equipment/zone (e.g., VAV-402-Actuator `CONTROLS` VAV-402 Airflow).
- `MONITORS`: Sensor or Meter measures state of an entity (e.g., PowerMeter-03 `MONITORS` AHU-04 Electrical Power).
- `DEPENDS_ON`: Functional dependency (e.g., Cooling Tower CT-01 `DEPENDS_ON` Condenser Water Pump CWP-01).

### 4. Graph Operations
- `getImpactedArea(equipmentId)`: Traverses downstream `SERVES` and `FEEDS` relationships to calculate all affected rooms and zones during maintenance or failures.
- `calculateUpstreamEnergyLoad(spaceId)`: Aggregates active power readings of all equipment feeding the specified space.
- `verifyZoneIsolation(zoneId)`: Validates that dampers and fire partitions form a complete barrier.
