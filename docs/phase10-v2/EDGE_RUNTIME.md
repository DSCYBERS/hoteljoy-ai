# PROPERTY EDGE GATEWAY OS 2.0 RUNTIME SPECIFICATION

### 1. Edge Runtime Architecture
Property Edge Gateway OS 2.0 is an enterprise containerized appliance runtime running on local property hardware (e.g., DIN-rail industrial edge PCs, Intel NUCs, or high-availability virtual appliances).
- **Core Process Engine**: Hardened Linux micro-OS with read-only root filesystem and dm-verity verification.
- **Isolation Boundaries**: Each fieldbus protocol adapter executes inside a restricted Linux namespace with seccomp-bpf filters, non-root user credentials, and constrained memory/CPU quotas.
- **Offline Message Broker**: High-performance local store-and-forward queue with append-only write-ahead log (WAL).

### 2. Autonomous Local Failsafe & Heartbeat
- **Local Heartbeat Monitor**: Emits heartbeats every 15 seconds to Cloud Fleet Control. If 3 consecutive heartbeats (45s) fail, the Edge Gateway enters `DEGRADED_AUTONOMOUS_MODE`.
- **Command Expiry Enforcement**: Upon reconnecting to WAN, any queued command with an elapsed creation age exceeding `TTL = 300 seconds (5 minutes)` is discarded and audited as `STATUS_EXPIRED_DROPPED`.
- **Physical Safety Watchdog**: An isolated software/hardware watchdog checks local device parameters every 500ms. If temperature drifts beyond `[16.0°C, 30.0°C]` (emergency bounds) or rate of change exceeds 2.0°C/hr, the watchdog trips local hardware relays into manufacturer default bypass.

### 3. Local In-Memory Shadow & Caching
- Maintains a local SQLite/in-memory cache of room setpoints, equipment status, and active schedules.
- Buffers up to 72 hours of telemetry during network partitions.
- Upon reconnection, streams buffered telemetry in compressed chunks with rate-limiting to prevent cloud network congestion.
