# Phase 5: Consent-Aware Hotel Marketing Automation

## 1. Marketing Automation Engine

Hotel marketing automation enables properties and hotel brands to send relevant, lifecycle-triggered communications to verified guests who have granted active consent.

```mermaid
graph TD
    Trigger[Trigger Event: e.g. Pre-Arrival 48h, Post-Checkout 24h, Birthday]
    Audience[Audience Segmentation Engine]
    ConsentCheck{Consent Verified & Unsubscribe Checked?}
    Suppression[(Suppression List)]
    Approval{Campaign Approved by Hotel Manager?}
    Dispatch[Send Communication Job]

    Trigger --> Audience
    Audience --> ConsentCheck
    ConsentCheck -->|No Consent / Suppressed| Skip[Discard Notification]
    ConsentCheck -->|Active Consent| Approval
    Approval -->|Approved| Dispatch
    Approval -->|Pending Approval| Review[Manager Review Queue]
```

---

## 2. Invariants & Guardrails

1. **Mandatory Unsubscribe Support**:
   - Every marketing message contains a one-click unsubscribe mechanism.
   - Opting out immediately updates the guest's consent registry and places their contact on the organization suppression list.

2. **Manager Approval Gate**:
   - AI-drafted promotional campaigns require human manager approval before dispatching. No autonomous broadcast messages.

3. **Rate Limiting & Frequency Capping**:
   - Guests will receive at most one promotional marketing email per 7-day period to prevent communication fatigue.
