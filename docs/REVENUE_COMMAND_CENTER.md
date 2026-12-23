# AI Hotel OS — Revenue Command Center Architecture
**Phase 3 — Enterprise Revenue Management System (RMS) & Dynamic Pricing Engine**

---

## 1. Executive Summary
The Revenue Command Center is the operational intelligence core of AI Hotel OS. It unifies:
1. **Real-Time Revenue Analytics**: Authoritative ADR, RevPAR, Occupancy on the books, realized occupancy, and booking pace.
2. **Transparent Forecasting Engine**: Time-series demand and occupancy projections (7, 14, 30, 60, 90-day horizons) with statistical uncertainty bands and rolling backtested error rates.
3. **Dynamic Pricing Recommendations**: Algorithmic price suggestions driven by pace momentum, occupancy gap to target, competitor market intel, and OTA commission leakage.
4. **Interactive Pricing Simulator**: What-if scenario modeling calculating gross revenue, commission impact, net contribution, and elasticity sensitivity.
5. **Audited Pricing Proposal & Approval Workflow**: Multi-tier governance enforcing dual approval for high-financial-impact changes, self-approval prevention, and rate-version conflict locking.
6. **Transaction-Safe Rate Execution**: Atomic PMS application, outbox queue insertion, and Phase 2 OTA distribution with acknowledgment tracking.
7. **AI Revenue Assistant**: Tool-calling analytical agent operating strictly through permission-scoped, read-only queries and validated proposal drafting.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    REVENUE COMMAND CENTER ARCHITECTURE                      │
├─────────────────────────────────────────────────────────────────────────────┤
│  FRONTEND (Next.js / TanStack Start + React 19 + Tailwind CSS + shadcn/ui)  │
│  ├── /dashboard/revenue             Main Revenue Overview & KPIs            │
│  ├── /dashboard/revenue/forecasting Demand & Occupancy Forecasts (7-90d)    │
│  ├── /dashboard/revenue/calendar    Intelligent Pricing & Bulk Grid         │
│  ├── /dashboard/revenue/recommend   AI Pricing Recommendations              │
│  ├── /dashboard/revenue/simulator   What-If Revenue & Margin Simulation     │
│  ├── /dashboard/revenue/proposals   Proposal Authoring & Version Freezing   │
│  ├── /dashboard/revenue/approvals   Approval Control Center & Dual Approval │
│  ├── /dashboard/revenue/distribution OTA Delivery Status & Health Tracking  │
│  └── /dashboard/revenue/ai-agent    Permission-Scoped AI Analytical Advisor │
├─────────────────────────────────────────────────────────────────────────────┤
│  DOMAIN SERVICES (Node.js / TypeScript Core)                                │
│  ├── ForecastingService             Time-series projection & backtest error │
│  ├── SimulationEngine               Gross, net yield, commission, and pace  │
│  ├── ProposalService                Line validation, freeze, & conflict det │
│  ├── ApprovalEngine                 RBAC, self-approval check, expiration   │
│  ├── SafeRateExecutor               Atomic DB transaction + Outbox event    │
│  └── DistributionMonitor            Phase 2 connector acknowledgment tracker│
├─────────────────────────────────────────────────────────────────────────────┤
│  PERSISTENCE & OUTBOX (PostgreSQL / Supabase + Row-Level Security)          │
│  ├── pricing_proposals              Header records, approval status, locks  │
│  ├── pricing_proposal_lines         Individual room/date/rate modifications  │
│  ├── pricing_executions             Execution logs, outbox event pointers   │
│  ├── revenue_forecasts              Saved predictions, models, & accuracy   │
│  ├── revenue_settings               Floor, ceiling, and target occupancies  │
│  └── audit_logs                     Immutable compliance trail              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Alignment
- **Routing & Framework**: TanStack Start with Vite + React 19 + Nitro SSR.
- **State Management**: TanStack Query (`@tanstack/react-query`) with real-time invalidation.
- **Design System**: Tailwind CSS v4, Radix UI primitives, Lucide icons, Recharts for financial visualization.
- **Authentication & RBAC**: Supabase Auth + `requireSupabaseAuth` middleware + property-level role ranks (`revenue_manager`, `general_manager`, `hotel_owner`, `super_admin`).
- **Database & Transactions**: PostgreSQL with row-level locks (`SELECT ... FOR UPDATE`), transaction-safe outbox insertion, and optimistic version checks.
- **Distribution Connection**: Directly integrated with the Phase 2 Canonical ARI Engine and 8 official partner plugins (`booking-com`, `expedia`, `agoda`, `airbnb`, `makemytrip`, `trip-com`, `google-hotel`, `sandbox`).
