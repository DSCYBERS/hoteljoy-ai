# Phase 15 V2: ARI Four-State Reconciliation & Dual-Publisher Fencing
## AI Hotel OS Production Assurance & Launch Authority

### 1. The Four Distinct ARI States
In enterprise channel management, confusing an acknowledged network request with actual live extranet inventory causes silent distribution drift. The system continuously compares four distinct states:

```
[1. CANONICAL_DESIRED] (The exact PMS physical inventory and rate matrix)
          │
          ▼
[2. QUEUED_UPDATE]    (The serialized delta payload in outbox worker queue)
          │
          ▼
[3. PROVIDER_ACKNOWLEDGED] (HTTP 200 OK ACK returned by OTA partner endpoint)
          │
          ▼
[4. PROVIDER_OBSERVED] (Actual rates and room availability queried from OTA partner extranet)
```

---

### 2. Extranet Drift Detection Engine
- A periodic reconciliation worker issues read-back queries against OTA partner partner APIs (e.g. Booking.com Content & Rates query).
- Any discrepancy between `CANONICAL_DESIRED` and `PROVIDER_OBSERVED` ($Inventory \ne Actual$ or $Price \ne Actual$) raises an immediate `ARI_DISTRIBUTION_DRIFT` alert and queues an authoritative full-sync push.

---

### 3. Dual-Publisher Fencing Leases
To prevent the catastrophic scenario where both a legacy channel manager (e.g., SiteMinder) and our self-owned OTA Channel Manager simultaneously transmit updates:
1. **Fencing Lease Token**: Every outgoing ARI worker must acquire a distributed database fencing lease (`assurance_ari_fencing_leases`).
2. **External Publisher Probe**: The system performs active telemetry polling to ensure no foreign ARI payloads have updated the partner extranet within the last 15 minutes.
3. **Emergency Disconnect Guard**: If foreign updates are detected, the local channel adapter immediately revokes its transmission credentials and alerts the Revenue Manager.
