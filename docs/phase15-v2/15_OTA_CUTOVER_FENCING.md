# Phase 15 V2: OTA Cutover Fencing & Authority Transition
## AI Hotel OS Production Assurance & Launch Authority

### 1. Dual-Publishing Defense Mandate
When a hotel cuts over from an incumbent channel manager (e.g. SiteMinder, RateGain) to our self-owned OTA Channel Manager, simultaneous transmission of rate/inventory deltas produces massive overbooking and rate dumping liabilities.

---

### 2. The 5-Phase Cutover State Machine

```
[PLAN_DRAFT] ──► [AUDIT_MAPPINGS] ──► [REQUEST_DISCONNECTION]
                                                │
                                                ▼
[COMPLETED] ◄── [WEBHOOK_CUTOVER] ◄── [FULL_SYNC_PUSH] ◄── [FENCING_PROBE]
      ▲
      │ (If probe fails)
[ROLLED_BACK]
```

#### Fencing Probe Verification:
1. **Passive Telemetry**: Listen for foreign ARI updates on partner extranets.
2. **Active Probe**: Query partner extranet change logs. If foreign publisher activity is detected within the last 15 minutes, the cutover enters `DUAL_PUBLISHING_ALERT` and halts immediately.
3. **Sole-Publisher Lease**: Once confirmed clean, a distributed fencing lease locks the channel to AI Hotel OS before any full-sync push is executed.
