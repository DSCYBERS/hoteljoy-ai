# AI HOTEL OS — Demand Radar Repository Audit & Integration Blueprint

**Audit Timestamp:** 2026-11-19T05:25:00Z  
**Module Name:** AI Demand Radar (`src/lib/demand`)  
**Route Integration:** `/dashboard/demand` (TanStack Router `src/routes/_authenticated/dashboard.demand.tsx`)

---

## 1. Existing Reusable Architecture Discovered

During repository inspection, the following native models and services were discovered and reused:

| Domain Layer | Reusable Existing Component | File Location | Demand Radar Integration |
| :--- | :--- | :--- | :--- |
| **PMS Operations** | `FrontDeskReservation` & `RoomStateEngine` | `src/lib/operations/` | Provides on-the-books (OTB) reservations, room inventory counts, and stay dates. |
| **Revenue Management** | `generateRevenueForecast` & `pricingProposalService` | `src/lib/revenue/` | Integrated with pricing proposal approval engines and booking pace models. |
| **Channel Manager** | `AriEngine` & `calculateChannelRate` | `src/lib/ota/` | Receives approved rate plan updates for onward distribution after human sign-off. |
| **Security & Auth** | `MultiTenantProductionGateway` | `src/lib/production/` | Enforces tenant scoping and RBAC authorization for revenue recommendations. |
| **Audit Ledger** | `ProductionAuditEntry` & `AssuranceEvidenceLedger` | `src/lib/assurance-v2/` | Logs all AI research queries and recommendation approvals with tamper-evident hashes. |

---

## 2. Invariant: Separation of Private PMS Data vs Public Market Intelligence

The Demand Radar strictly enforces separation across 4 distinct data tiers:
1. **Private Own Hotel Data (`ACTUAL_OWN_HOTEL_BOOKINGS`):** Real reservations and ADR recorded in the hotel's private PMS instance. Strictly isolated by tenant.
2. **Official Regional Tourism Statistics (`OFFICIAL_TOURISM_STATISTIC`):** Retrospective annual/monthly statistics published by Ministry of Tourism (Data.gov.in / OGDL).
3. **Search Trend Indices (`SEARCH_TREND_INDEX`):** Relative index (0–100) indicating search momentum over time via official Google Trends API terms.
4. **Modeled Demand Forecasts (`MODEL_FORECAST`):** Statistical and ML projections ($D_{\text{total}} = D_{\text{baseline}} + \Delta D_{\text{events}}$) with explicit confidence intervals.
