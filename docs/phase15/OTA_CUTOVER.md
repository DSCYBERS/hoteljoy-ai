# OTA Cutover, Authority Transition & Dual-Publishing Defense
## AI Hotel OS Production Assurance & Governance

### 1. The Dual-Publishing Catastrophe
When a hotel transitions from an existing channel manager (e.g., SiteMinder, RateGain, D-EDGE) to our self-owned OTA Channel Manager, the single most dangerous failure mode is **dual publishing**: both systems simultaneously pushing conflicting rates and inventory to Booking.com or Expedia.

Dual publishing causes inventory flapping, accidental rate dumping, phantom availability, and massive overbooking liabilities.

---

### 2. Cutover Protocol & Fencing Mechanism

```
[Phase 1: Pre-Cutover Audit]
- Retrieve current active extranet mappings from OTA partner APIs.
- Compare rate plan and room type inventory parity.
         │
         ▼
[Phase 2: Legacy Channel Disconnection Request]
- Transmit official deactivation request to legacy provider.
- Confirm channel switch window with OTA account managers.
         │
         ▼
[Phase 3: Fencing & Dual-Publishing Probe]
- Execute active telemetry probes to detect external ARI pushes.
- If foreign pushes detected: ABORT cutover, alert Revenue Manager.
         │
         ▼
[Phase 4: Single Authoritative Push]
- Register AI Hotel OS as the sole certified publisher for the hotel property ID.
- Execute a 100% full-sync ARI push across the 365-day booking horizon.
         │
         ▼
[Phase 5: Booking Webhook Redirection & Verification]
- Redirect inbound reservation push webhooks to AI Hotel OS endpoints.
- Execute synthetic booking probe to verify sub-3000ms acknowledgment.
```

---

### 3. Fencing Invariants
- **Hardware Fencing**: If an uncertified publisher signature is detected on the incoming channel payload, the adapter quarantines the payload and sends a high-priority alert to the launch command center.
- **Fail-Safe Stop-Sell**: If communication between the core PMS and an OTA channel is interrupted for $> 15\text{ minutes}$, the channel manager enters an automated `SAFETY_CONTAINMENT` mode, optionally freezing inventory deltas or publishing stop-sells on last available rooms to prevent overselling.
