# Hotel Launch Readiness Control Plane & 12-State Gate Specification
## AI Hotel OS Production Assurance & Governance

### 1. Launch Gate Philosophy
Hotels operate 24/7/365. You cannot "reboot" a hotel or ask 300 guests in the lobby to wait while a deployment bug is patched. The platform establishes a formal, stateful launch governance machine that prevents premature property activations.

---

### 2. The 12-State Launch Readiness State Machine

```
   [NOT_STARTED]
         │
         ▼
    [ASSESSING] ◄──────────────────────┐
         │                             │
         ├────────► [BLOCKED] ──► [REMEDIATION]
         │
         ▼
   [PILOT_READY]
         │
         ▼
 [PILOT_IN_PROGRESS]
         │
         ▼
  [PILOT_VERIFIED]
         │
         ▼
 [PRODUCTION_READY]
         │
         ▼
      [LIVE] ◄──────────────┐
         │                  │
         ├─────► [DEGRADED] ┘
         │
         ▼
    [SUSPENDED]
```

#### State Definitions:
1. `NOT_STARTED`: Property onboarded in system; no data ingested or hardware mapped.
2. `ASSESSING`: Initial readiness audit running (rooms, rates, taxes, staff roles).
3. `BLOCKED`: One or more critical blocking criteria failed (e.g. unmapped OTA rates, missing fiscal tax certificate).
4. `REMEDIATION`: Operational team actively resolving identified blockers.
5. `PILOT_READY`: All core configuration verified; property eligible for dry-run simulation or soft-launch test.
6. `PILOT_IN_PROGRESS`: Staging simulation or limited room block pilot actively running.
7. `PILOT_VERIFIED`: Pilot completed with zero critical invariant violations and 100% financial balancing.
8. `PRODUCTION_READY`: Ready for live cutover window; awaiting executive sign-off.
9. `LIVE`: Single system of record; accepting live guest bookings, payments, and channel distribution.
10. `DEGRADED`: Transient operational impairment (e.g. one OTA channel disconnected); incident team engaged.
11. `SUSPENDED`: Property operations halted (e.g., severe audit failure, commercial non-payment, major disaster).
12. `ARCHIVED`: Property decommissioned or offboarded from management group.

---

### 3. Mandatory Go-Live Sign-Off Gates
Advancement to `PRODUCTION_READY` and `LIVE` requires cryptographically verified digital signatures from four distinct stakeholders:
- **General Manager (GM)**: Operations, room inventory, and guest service readiness sign-off.
- **Financial Controller (CFO/FC)**: Chart of accounts, tax rates, payment merchant KYC, and ledger balancing sign-off.
- **Revenue Manager**: Rate plans, OTA channel mapping, and pricing rule envelope sign-off.
- **VP of Engineering / Assurance Lead**: System reliability, DR rehearsal verification, and zero critical vulnerabilities sign-off.
