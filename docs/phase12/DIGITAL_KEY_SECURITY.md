# Phase 12: Digital Room Key Security & Approved Vendor Integration

### Architecture & Non-Negotiable Invariants
1. **Approved Vendor Integration Only:** Digital keys are provisioned exclusively through authorized lock adapters (Assa Abloy Visionline/Vostio, Salto KS, Dormakaba Mobile Access).
2. **Never Expose Plaintext Credentials:** Digital key payloads (NFC tokens, BLE ephemeral credentials) must NEVER be logged to browser storage, console logs, or analytics payloads.
3. **No Arbitrary Remote Door Unlock:** The system NEVER provides a raw "remote unlock door" internet API endpoint that bypasses proximity validation. Lock operations require NFC or BLE proximity authentication.
4. **Unsupported Hardware Truthful State:** If a property or room lock is not equipped with an authorized mobile lock integration, the system truthfully displays `UNAVAILABLE_RECEPTION_KEY_REQUIRED` rather than fabricating digital access.
5. **Immediate Multi-Scenario Revocation:** Digital keys are revoked immediately upon:
   - Stay checkout in PMS
   - Room move / reassignment (old room key revoked, new room key provisioned)
   - Guest security incident / access suspension
   - Stay cancellation
