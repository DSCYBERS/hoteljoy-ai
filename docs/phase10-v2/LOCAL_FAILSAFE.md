# LOCAL FAILSAFE & AUTONOMOUS SURVIVABILITY SPECIFICATION

### 1. Survivability Requirements
When an edge gateway loses external connectivity (WAN fiber cut, ISP outage, cloud service interruption):
- The hotel must continue operating with zero disruption to guest comfort or equipment safety.
- The edge gateway must never reboot or hang waiting for network sockets.
- The system must seamlessly transition between Online and Offline modes.

### 2. Autonomous Offline State Machine
```
[ONLINE MODE] --(3 Consecutive Missed Heartbeats)--> [DEGRADED AUTONOMOUS MODE]
      ^                                                            |
      |                                              (Local Comfort Preservation)
(WAN Reconnected & Restored)                                       |
      |                                                            v
[RECONNECTING / FLUSHING] <--(WAN Ping Success)---- [ISOLATED LOCAL SURVIVAL]
- Purge commands older than 5 min TTL
- Rate-limited telemetry backpressure flush
- Re-verify cryptographic clock synchronization
```

### 3. Failsafe Rules
1. **Preserve Current State**: Under WAN failure, HVAC units continue running at their last valid local setpoints.
2. **Local Occupancy Sensor Logic**: If a guest physically enters a room (detected via local door reed switch or PIR), the local edge runtime immediately switches that room from eco-setback to default comfort setpoint (22.0°C) without consulting the cloud.
3. **Emergency Sensor Bypass**: If a temperature sensor fails (returns `STALE` or `OUT_OF_RANGE`), the local controller reverts to timed cycling (e.g., 10 minutes run / 20 minutes rest) rather than continuous heating or cooling.
