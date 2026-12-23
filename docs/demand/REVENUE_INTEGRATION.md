# AI HOTEL OS — Demand Radar Revenue & Operations Integration

**Engine Component:** `RevenueRecommenderService` (`src/lib/demand/revenue-recommender.server.ts`)

---

## 1. Actionable Recommendation Types

1. **`RATE_INCREASE_RECOMMENDED`:**
   - Triggered when forecasted occupancy exceeds 85% with positive unmet demand.
   - Proposes dynamic price lift (e.g. +15% to +25%) based on delegate willingness to pay and local market compression.
2. **`RATE_PROTECTION_MINIMUM_STAY`:**
   - Triggered for high-turnover events (e.g. IPL cricket finals, stadium concerts).
   - Enforces a 2-night minimum stay (event night + preceding night) to prevent unfillable single-night gaps.
3. **`STAFFING_HOUSEKEEPING_SURGE`:**
   - Triggered for festival and holiday turnovers (e.g. Uttarayan Kite Festival, New Year's Eve).
   - Advises scheduling additional housekeeping shifts and terrace/rooftop banquet staff.
4. **`GROUP_SALES_OUTREACH`:**
   - Triggered 90–180 days in advance when major trade exhibitions are announced.

---

## 2. Strict Human-In-The-Loop Approval Boundary

```mermaid
sequenceDiagram
  autonumber
  participant Radar as AI Demand Radar
  participant Rec as RevenueRecommenderService
  participant RM as Revenue Manager (UI)
  participant Ari as Channel Manager (AriEngine)

  Radar->>Rec: Detect Compression on Event Date
  Rec->>Rec: Create Proposal (Status: PROPOSED)
  RM->>Rec: Inspect Rationale, Evidence & Gain
  alt Rejected
    RM->>Rec: Reject Proposal
    Rec->>Rec: Status: REJECTED (No Price Change)
  else Approved
    RM->>Rec: Click "Approve Proposal" (Role: revenue_manager)
    Rec->>Rec: Status: APPROVED
    Rec->>Ari: Update Rate Plan with 12% GST
  end
```

- **Invariant:** Unapproved AI recommendations will **never** automatically push prices or close availability to external OTA channels.
- **Permitted Approver Roles:** `revenue_manager`, `hotel_owner`, `general_manager`, `super_admin`.
