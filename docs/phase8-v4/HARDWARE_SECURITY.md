# Phase 8 V4 — Hardware Gateway & Physical Security Controls
## Door Lock Encoders, Thermal Printers, Local Bridges & Physical Safety Invariants

### 1. Physical Door Lock Authorization Invariant

A door keycard or digital mobile key command can ONLY be issued if the following fourfold validation succeeds:

1. **Active Stay Verified**: A reservation in status `IN_HOUSE` or `CHECKED_IN` exists for the specified room.
2. **Authorized Guest/Staff Identity**: The requesting entity matches the registered guest name or authorized maintenance staff badge.
3. **Valid Time Window**: The requested key validity window falls strictly within `[checkInDate, checkOutDate]`.
4. **Physical Device State**: The target encoder or lock is in state `READY` with verified heartbeat within the last 120 seconds.

### 2. Local Bridge Tunneling

- On-premises devices connect to the cloud control plane via an outbound mutual-TLS (mTLS) WebSocket tunnel initiated by the local hardware bridge.
- Inbound router ports (such as opening port 80/443 on the hotel firewall) are prohibited, preventing direct internet scanning of local IoT hardware.
