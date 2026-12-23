# Digital Access Trust Engine & Key Security — Phase 12 V2

### 1. Vendor-Neutral Lock Gateway Abstraction
Phase 12 V2 interacts with hardware locks via an abstract `LockHardwareGateway` protocol, providing unified support for:
- Dormakaba (Ambiance / Ilco)
- Assa Abloy (Visionline / Mobile Access)
- Salto KS / Space
- Onity / Direct BLE Gateways

### 2. Digital Key Lifecycle & Invariants
```
[ISSUE_REQUEST]
       |
       +---> Check Invariant: Stay must be IN_HOUSE
       +---> Check Invariant: Identity status must be VERIFIED
       +---> Check Invariant: Primary or authorized COMPANION role
       |
       v
[KEY_ISSUED] (BLE payload encrypted with ephemeral device public key)
       |
       +---> Trigger: Room Move event from PMS
       |            |
       |            v
       |     [REASSIGNMENT_RECONCILIATION]
       |     - Revoke old room key immediately
       |     - Issue new room key
       |
       +---> Trigger: Folio Settlement / Checkout / Revocation
                    |
                    v
             [REVOCATION_PUSH]
             - Invalidate local mobile wallet credential
             - Invalidate lock offline counter / cache
             - Edge lock sync push
```

### 3. Truthful Degradation & Physical Key Card Fallback
If the mobile key service experiences gateway errors, cloud timeout, or lock offline status:
- The Super App truthfully transitions to `DIGITAL_KEY_UNAVAILABLE`.
- Never displays a stale or non-functional unlock button.
- Generates a Front Desk priority QR code for instant physical RFID key card pickup at the reception kiosk.
