# DEVICE ONBOARDING & CERTIFICATION HARNESS SPECIFICATION

### 1. Device Certification Sandbox
Before any physical IoT or BMS hardware is enrolled into the production hotel network, it must pass automated compliance verification inside the **Device Certification Sandbox**.

### 2. Certification Test Suite
1. **Network Hygiene**:
   - Zero open default Telnet, unencrypted HTTP, or hardcoded passwords.
   - Support for TLS 1.3 or secure BACnet/SC.
2. **Telemetry Schema Compliance**:
   - Payload matches canonical schema format.
   - Slew rate and precision within rated hardware datasheet specifications.
3. **Safety Clamp Conformance**:
   - Device respects clamp limits (rejects or clips values outside 18.0°C - 28.0°C).
   - Graceful recovery under power interruption (resumes safe default state).
4. **Command Nonce & TTL Verification**:
   - Discards expired commands (> 300s TTL).
   - Rejects replayed nonces.

### 3. Certification Levels
- **Tier 1 (Certified Edge Appliance)**: Full native protocol support, TPM 2.0 attestation, local autonomous safety loop.
- **Tier 2 (Compatible Field Endpoint)**: Standard Modbus/BACnet slave passing safety clamp and telemetry schema tests.
- **Tier 3 (Legacy Read-Only Monitored)**: Read-only telemetry permitted; actuation permanently locked out.
