# AI Hotel OS — Demand Intelligence 3.0: Revenue Action Workflows

## 1. Human-in-the-Loop Approval Governance
Unapproved AI recommendations **never** push rate updates directly to live OTA channels or property management systems without authorized human consent.

```mermaid
sequenceDiagram
    participant Engine as Demand Radar Engine
    participant Recommender as Recommender Service
    participant UI as Demand UI / Decision Cards
    participant RM as Revenue Manager (Human)
    participant ChannelMgr as ARI Channel Manager & PMS

    Engine->>Recommender: High Compression Detected on Stay Date (Occ > 90%)
    Recommender->>Recommender: Generate Action (RATE_INCREASE_RECOMMENDED)
    Recommender->>UI: Surface One-Click Decision Card (Status: PROPOSED)
    RM->>UI: Reviews Evidence, Revenue Delta & Confidence Score
    alt Approves Proposal
        RM->>UI: Clicks "Approve Decision"
        UI->>Recommender: approveDemandRecommendationFn(recId, userId, role)
        Recommender->>Recommender: Verify RBAC Role (revenue_manager / hotel_owner)
        Recommender->>Recommender: Update Status to APPROVED
        Recommender->>ChannelMgr: Stage ARI Price Update & Sync Channels
        UI->>RM: Toast Success & Activation Confirmation
    else Dismisses Proposal
        RM->>UI: Clicks "Dismiss"
        UI->>Recommender: dismissDecisionCardFn(propertyId, cardId)
        Recommender->>Recommender: Record Dismissal & Suppress Alert
    end
```

## 2. Permitted RBAC Roles
Only users with one of the following roles may approve revenue proposals:
- `revenue_manager`
- `hotel_owner`
- `general_manager`
- `super_admin`

All other roles (e.g., front desk, housekeeping, cashier) are rejected with a 403 Forbidden error.
