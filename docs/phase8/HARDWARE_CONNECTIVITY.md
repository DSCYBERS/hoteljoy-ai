# Phase 8 — Hotel Hardware Hub
## Local Bridge Gateway, Door Locks, Keycard Encoders, Printers & IoT Peripherals

### 1. Hardware Integration Architecture

```mermaid
flowchart TD
    CloudSaaS["AI Hotel OS Cloud Control Plane"] --> SecureTunnel["Authenticated Mutual-TLS WebSocket Tunnel"]
    SecureTunnel --> LocalBridge["On-Premises Local Hardware Bridge"]

    subgraph OnPremisesPeripherals ["Hotel Local Network (Isolated VLAN)"]
        LocalBridge --> DoorLocks["RFID / Bluetooth Door Lock Encoder (Assa Abloy / Salto)"]
        LocalBridge --> EscPosPrinters["ESC/POS Thermal Receipt & Kitchen Printers"]
        LocalBridge --> PaymentTerminals["EMV / NFC Payment Terminals"]
        LocalBridge --> CashDrawers["RJ11 Driven Cash Drawers"]
    end
```

### 2. Device Security & Local Bridge Invariants

1. **No Inbound Public Ports**:
   - The local bridge initiates outbound mTLS WebSocket connections to the cloud. No incoming public ports are opened on the hotel's local router.
2. **Device State Machine**:
   - `NOT_CONFIGURED` → `AWAITING_CREDENTIALS` → `TESTING` → `READY` → `DEGRADED` → `DISCONNECTED`.
3. **Hardware Sandbox Isolation**:
   - Simulated device adapters permit testing in non-production environments without physical hardware connectivity.
