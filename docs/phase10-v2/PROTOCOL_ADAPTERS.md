# PROTOCOL ADAPTERS & OT MEDIATION SPECIFICATION

### 1. Protocol Architecture
The Edge Gateway communicates with heterogeneous industrial building automation protocols through isolated adapters:
- **BACnet/IP & BACnet/SC (Secure Connect)**: Communicates with building controllers (Tridium Niagara, Johnson Controls Metasys, Siemens Desigo). Supports BACnet/SC with mutual TLS certificates and Hub-Spoke topology.
- **Modbus TCP & Modbus RTU (RS-485)**: Communicates with power submeters, chiller controllers, and VFD inverters. Enforces byte-level CRC16 verification, configurable register endianness, and polling backoff.
- **KNX/IP**: Interoperates with architectural lighting, motorized shading, and hotel guest room management systems (GRMS).
- **Zigbee 3.0 / Matter / Thread**: Wireless low-power sensors (door contacts, battery PIR sensors, wireless leakage detectors).
- **MQTT / Sparkplug B**: High-frequency telemetry streams from modern IoT gateways and inverters.
- **OPC-UA**: Industrial telemetry exchange with central utility plants, co-generation systems, and SCADA servers.

### 2. Protocol Security & Sandbox Mediation
- **No Direct WAN Routing**: Fieldbus interfaces operate on dedicated physical network interface cards (NICs) without IP forwarding or gateway routing to the external WAN.
- **Strict Read/Write Whitelist**: Each protocol adapter loads a hardware schema defining permitted register addresses and access modes. Attempting to write to an unlisted register or a read-only coil immediately generates an access violation alarm.
- **Sanitized Translation**: Raw binary frames (e.g., Modbus holding registers 40001-40010) are normalized into strongly-typed telemetry envelopes before leaving the adapter process.
