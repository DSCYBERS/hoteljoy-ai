# Phase 10 — Edge Gateway Security & NISTIR 8259A Compliance

## 1. NISTIR 8259A Baseline Capabilities
The Hotel Edge Gateway OS conforms to the NISTIR 8259A IoT Device Cybersecurity Core Baseline:
1. **Device Identification:** Every edge gateway and connected smart device possesses a globally unique cryptographic identifier (UUIDv4 + X.509 device certificate).
2. **Device Configuration:** Local configuration is cryptographically signed and stored in tamper-evident encrypted key-value stores.
3. **Data Protection:** Telemetry at rest is encrypted with AES-256-GCM. Telemetry in transit uses TLS 1.3 with mutual certificate verification (mTLS).
4. **Logical Interface Access:** All local network interfaces (BACnet, Modbus, MQTT) are authenticated; zero unauthenticated administrative ports.
5. **Software Update:** Firmware and container updates must be signed by the cloud key and verified via SHA-256 hash before deployment.
6. **Cybersecurity Event Logging:** Every connection, command dispatch, and security failure is written to an append-only audit ledger.

## 2. Command Signing Protocol
Actuation commands (e.g. thermostat adjustment, fan speed, lighting scene) must follow the signed envelope format:
```json
{
  "commandId": "cmd_act_78912",
  "gatewayId": "gw_grand_horizon_01",
  "deviceId": "dev_thermo_304",
  "action": "SET_TEMPERATURE",
  "parameters": { "targetCelsius": 22.5 },
  "nonce": 10452,
  "timestamp": "2026-11-18T19:30:00Z",
  "expiresAt": "2026-11-18T19:35:00Z",
  "authorizedBy": "user_chief_engineer",
  "approvalProposalId": "prop_act_temp_304",
  "signature": "ed25519_base64_signature_here"
}
```

## 3. Strict Life-Safety Equipment Block
The Gateway OS kernel maintains a hardcoded immutable block on the following device categories:
- `LIFE_SAFETY_FIRE_ALARM`: Write blocked permanently.
- `LIFE_SAFETY_SMOKE_EVACUATION`: Write blocked permanently.
- `LIFE_SAFETY_EGRESS_DOOR`: Write blocked permanently.
- `ELEVATOR_CONTROL_SYSTEM`: Write blocked permanently.

Any actuation attempt dispatched to these categories immediately triggers an internal tamper alert (`SECURITY_ALERT_LIFE_SAFETY_MUTATION_REJECTED`) and is dropped.
